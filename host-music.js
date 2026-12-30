'use strict';
(()=>{
 const normal=.10, quiet=.022;
 let audio=null,url='',fileName='',ducked=false,enabled=false,fade=null,button=null,gain=null,context=null,serial=0;
 function element(){if(audio)return audio;audio=new Audio();audio.loop=true;audio.preload='none';audio.volume=normal;audio.addEventListener('play',refresh);audio.addEventListener('pause',refresh);audio.addEventListener('error',()=>{enabled=false;if(url){URL.revokeObjectURL(url);url='';fileName=''}refresh()});return audio}
 function setupGain(){
  // GainNode also keeps the background quiet on mobile browsers that ignore media.volume.
  if(context||!window.AudioContext&&!window.webkitAudioContext)return;
  try {const C=window.AudioContext||window.webkitAudioContext;context=new C();gain=context.createGain();const source=context.createMediaElementSource(element());source.connect(gain);gain.connect(context.destination);audio.volume=1;gain.gain.value=ducked?quiet:normal;}catch{gain=null;context=null;}
 }
 function level(){const target=ducked?quiet:normal;if(!audio)return;clearInterval(fade);
  if(gain&&context){const t=context.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(target,t,.10);return}
  fade=setInterval(()=>{let delta=target-audio.volume;if(Math.abs(delta)<.002){audio.volume=target;clearInterval(fade);fade=null;return}audio.volume=Math.max(0,Math.min(1,audio.volume+delta*.22))},25)
 }
 function refresh(){if(!button?.isConnected)return;button.textContent=enabled?'♫ Музыка: вкл.':url?'♪ Музыка: выкл.':'♪ Добавить музыку';button.title=fileName||'Выберите музыку с устройства';button.setAttribute('aria-pressed',String(enabled))}
 async function play(){if(!url)return;const a=element(),id=++serial;enabled=true;refresh();try{setupGain();const waking=context?.state==='suspended'?context.resume():Promise.resolve();level();const playing=a.play();await Promise.all([waking,playing]);if(id===serial)refresh()}catch{if(id===serial){enabled=false;refresh()}}}
 function pause(){serial++;enabled=false;if(audio)audio.pause();refresh()}
 function choose(){const input=document.createElement('input');input.type='file';input.accept='audio/*,.mp3,.m4a,.aac,.ogg,.wav,.opus';input.onchange=()=>{const f=input.files?.[0];if(!f)return;pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);fileName=f.name;const a=element();a.src=url;play()};input.click()}
 function mount(container){if(!container)return;button=document.createElement('button');button.type='button';button.className='music-toggle';button.addEventListener('click',()=>{if(!url){choose();return}if(enabled)pause();else play()});container.appendChild(button);refresh()}
 function duck(value){ducked=!!value;level()}
 function stop(){pause();clearInterval(fade);fade=null;if(audio){audio.removeAttribute('src');try{audio.load()}catch{}}if(url)URL.revokeObjectURL(url);url='';fileName='';refresh()}
 function inspect(){return {enabled,ducked,volume:gain?gain.gain.value:audio?.volume??normal,hasFile:!!url}}
 window.NYHostMusic={mount,duck,stop,inspect};
})();
