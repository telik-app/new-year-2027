'use strict';
/* One background soundtrack, shared by manual, audience and automatic modes.
   The default is a separate original instrumental; disco keeps its own mix. */
(()=>{
 const normal=.10,quiet=.02,defaultSource='party-background.mp3',preference='ny2027-background-music';
 const defaultList=()=>window.NY_BACKGROUND_TRACKS?.length?window.NY_BACKGROUND_TRACKS:[defaultSource];let playlist=defaultList().slice(),trackIndex=0,failures=0;let audio=null,source=playlist[0],custom=[],gain=null,context=null,fade=null,button=null,chooseButton=null,ducked=false,allowed=false,pending=false,blocked=false,serial=0,enabled=true,failedDefault=false;
 try{enabled=localStorage.getItem(preference)!=='off'}catch{}
 function refresh(){if(button?.isConnected){button.textContent=enabled?'♫ Фон: вкл.':'♫ Фон: выкл.';button.setAttribute('aria-pressed',String(enabled))}}
 function create(){if(audio)return audio;audio=new Audio();audio.loop=false;audio.preload='none';audio.volume=normal;audio.src=source;
  audio.addEventListener('ended',()=>{failures=0;advance()});
  audio.addEventListener('error',()=>{if(++failures>=playlist.length){if(!failedDefault){failedDefault=true;playlist=[defaultSource];trackIndex=-1;failures=0;advance()}else {pending=false;blocked=true}}else advance()});
  return audio}
 function advance(){pause();trackIndex=(trackIndex+1)%playlist.length;source=playlist[trackIndex];create().src=source;blocked=false;if(allowed&&enabled)play(true)}
 function setupGain(){if(context||!window.AudioContext&&!window.webkitAudioContext)return;try{const C=window.AudioContext||window.webkitAudioContext;context=new C();gain=context.createGain();const node=context.createMediaElementSource(create());gain.gain.value=ducked?quiet:normal;node.connect(gain);gain.connect(context.destination);audio.volume=1}catch{gain=null;context=null}}
 function level(){const target=ducked?quiet:normal;if(!audio)return;clearInterval(fade);
  if(gain&&context){const t=context.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(target,t,.07);return}
  fade=setInterval(()=>{let d=target-audio.volume;if(Math.abs(d)<.001){audio.volume=target;clearInterval(fade);fade=null;return}audio.volume=Math.max(0,Math.min(1,audio.volume+d*.30))},25)
 }
 function pause(){serial++;pending=false;if(audio)audio.pause()}
 function play(force=false){if(!allowed||!enabled||pending||(blocked&&!force))return;const a=create();if(!a.paused)return;blocked=false;pending=true;const id=++serial;
  try{setupGain();if(!gain)a.volume=ducked?quiet:normal;else level();const waking=context?.state==='suspended'?context.resume():Promise.resolve();Promise.all([waking,a.play()]).then(()=>{if(id===serial){pending=false;if(!allowed||!enabled)a.pause()}}).catch(()=>{if(id===serial){pending=false;blocked=true}})}catch{if(id===serial){pending=false;blocked=true}}
 }
 function sync(value){const next=!!value;if(next!==allowed){allowed=next;if(!allowed)pause();else{blocked=false;play()}}else if(allowed&&!blocked)play();refresh()}
 function toggle(){enabled=!enabled;try{localStorage.setItem(preference,enabled?'on':'off')}catch{}if(!enabled)pause();else{blocked=false;play(true)}refresh()}
 function choose(){const input=document.createElement('input');input.type='file';input.accept='audio/*,.mp3,.m4a,.aac,.ogg,.wav,.opus';input.multiple=true;input.onchange=()=>{const files=Array.from(input.files||[]);if(!files.length)return;pause();custom.forEach(x=>URL.revokeObjectURL(x));custom=files.map(f=>URL.createObjectURL(f));playlist=custom.slice();trackIndex=0;source=playlist[0];failures=0;failedDefault=false;create().src=source;enabled=true;try{localStorage.setItem(preference,'on')}catch{}blocked=false;play(true);refresh()};input.click()}
 function mount(container){if(!container)return;button=document.createElement('button');button.type='button';button.className='music-toggle';button.addEventListener('click',toggle);container.appendChild(button);refresh();sync(true);
  if(container.closest('.hero')){chooseButton=document.createElement('button');chooseButton.type='button';chooseButton.textContent='Выбрать музыку';chooseButton.onclick=choose;container.appendChild(chooseButton)}}
 function bindButton(el){if(!el)return;button=el;button.addEventListener('click',toggle);refresh()}
 function duck(value){ducked=!!value;level()}
 function stop(){sync(false);duck(false)}
 function inspect(){return {enabled,allowed,ducked,volume:gain?gain.gain.value:audio?.volume??normal,hasFile:!!source,playing:!!audio&&!audio.paused,source,trackIndex,trackCount:playlist.length}}
 const unlock=()=>{if(allowed&&enabled){blocked=false;play(true)}};
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);document.addEventListener('click',unlock,true);
 window.NYHostMusic={mount,bindButton,duck,stop,inspect,sync,toggle,choose};
})();
