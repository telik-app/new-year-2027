'use strict';
/* New Year 2027: prerecorded Russian host, local audio assets, fail-safe speech. */
(()=>{
 const total=10, voices=window.NY_VOICE_TEXT||{};
 let packs=null, packZero=null, token=0, step=null, paused=false, timer=0, queue=[], done=null, enabled=true;
 let player=null;
 try {player=new Audio();player.preload='auto';player.volume=.98;} catch {}
 function loadPack(i){return new Promise(resolve=>{const s=document.createElement('script');s.async=true;s.src='host-voice/pack-'+i+'.js?v=141';let finished=false;const finish=()=>{if(finished)return;finished=true;clearTimeout(timeout);resolve()};const timeout=setTimeout(finish,15000);s.onload=finish;s.onerror=finish;document.head.appendChild(s)})}
 function prepare(){if(!packs){packZero=loadPack(0);packs=Promise.all([packZero,...Array.from({length:total-1},(_,i)=>loadPack(i+1))]);}return packs}
 function welcomeReady(){prepare();return packZero}
 function clearStep(){clearInterval(timer);timer=0;if(player){player.onended=null;player.onerror=null;try{player.pause();player.removeAttribute('src');player.load()}catch{}}try{speechSynthesis.cancel()}catch{}step=null}
 function stop(){token++;clearStep();paused=false;queue=[];done=null;}
 function finish(t,s){if(t!==token||s!==step||s.finished)return;if(paused){s.pending=true;return;}s.finished=true;clearStep();next(t)}
 function readingDuration(t){return Math.max(1300,Math.min(26000,t.length*65))}
 function fallback(t,s){if(t!==token||s!==step||s.finished||s.mode==='fallback')return;clearInterval(timer);timer=0;if(player){player.onended=null;player.onerror=null;try{player.pause();player.removeAttribute('src');player.load()}catch{}}
  s.mode='fallback';s.pending=false;
  let remain=readingDuration(s.text), last=Date.now();
  if(enabled&&'speechSynthesis' in window){try{let ru=speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith('ru'));if(ru||!speechSynthesis.getVoices().length){const u=new SpeechSynthesisUtterance(s.text);u.lang='ru-RU';if(ru)u.voice=ru;u.rate=.94;u.onend=()=>finish(t,s);u.onerror=()=>{remain=Math.min(remain,readingDuration(s.text));};remain+=9000;speechSynthesis.speak(u);if(paused)speechSynthesis.pause();}}catch{}}
  timer=setInterval(()=>{if(t!==token||s!==step)return;const now=Date.now();if(!paused)remain-=Math.min(1000,now-last);last=now;if(remain<=0)finish(t,s)},100);
 }
 function playFile(t,s,src){if(!player||!enabled){fallback(t,s);return;}
  s.mode='file';s.lastTime=0;s.stalledAt=Date.now();
  player.onended=()=>finish(t,s);player.onerror=()=>fallback(t,s);player.src=src;
  const start=()=>{if(t!==token||s!==step)return;try{const p=player.play();p?.catch(()=>{if(t===token&&s===step&&!paused)fallback(t,s)})}catch{fallback(t,s)}}
  s.resume=start;if(!paused)start();
  timer=setInterval(()=>{if(t!==token||s!==step)return;if(paused){s.stalledAt=Date.now();return;}if(player.ended){finish(t,s);return;}if(Math.abs(player.currentTime-s.lastTime)>.015){s.lastTime=player.currentTime;s.stalledAt=Date.now();}else if(Date.now()-s.stalledAt>6000)fallback(t,s)},250)
 }
 function next(t){if(t!==token)return;if(!queue.length){const cb=done;done=null;cb?.();return;}const q=queue.shift(),s={id:q.id,text:q.text,mode:'',finished:false,pending:false};step=s;const src=window.NY_VOICE_AUDIO?.[q.id];if(src&&enabled)playFile(t,s,src);else fallback(t,s)}
 function start(ids,text,withSound,callback){stop();enabled=withSound;done=callback;queue=ids?.length?ids.map(id=>({id,text:voices[id]||text})): [{id:null,text}];next(token)}
 function pause(){paused=true;if(step?.mode==='file')try{player.pause()}catch{}else try{speechSynthesis.pause()}catch{}}
 function resume(){paused=false;const s=step;if(!s)return;if(s.pending){finish(token,s);return;}if(s.mode==='file'){s.stalledAt=Date.now();s.resume?.()}else try{speechSynthesis.resume()}catch{}}
 window.NYHostVoice={prepare,welcomeReady,start,stop,pause,resume,count:()=>Object.keys(window.NY_VOICE_AUDIO||{}).length};
})();
