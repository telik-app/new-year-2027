'use strict';
/* Only public screen content is narrated. Every audible line is a prerecorded file. */
(()=>{
 let activeKey='',soundWasOn=false,epoch=0;
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
 const norm=s=>clean(s).toLowerCase().replace(/ё/g,'е').replace(/[.!?…]+$/,'');
 const recorded=window.NY_MANUAL_VOICE||{}, lookup=new Map(), ready=new Map();
 for(const [id,line] of Object.entries(recorded))lookup.set(norm(line.text),line.id);
 function loadPack(i){if(!ready.has(i)){ready.set(i,new Promise(resolve=>{let s=document.createElement('script'),done=false;const finish=()=>{if(done)return;done=true;clearTimeout(t);resolve()};let t=setTimeout(finish,15000);s.async=true;s.src='manual-voice/pack-'+i+'.js?v=144';s.onload=finish;s.onerror=finish;document.head.appendChild(s)}))}return ready.get(i)}
 function prepare(){window.NYHostVoice?.prepare?.();loadPack(0)}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepare,{once:true});else prepare();
 function cancel(){epoch++;if(activeKey||soundWasOn){window.NYHostVoice?.stop();window.NYHostMusic?.duck(false)}activeKey='';soundWasOn=false;}
 function utterance(m){
  if(!m||m.screen==='midnight')return null;
  if(m.screen==='rules'&&Array.isArray(m.rules)&&m.rules.length)return {key:'rules|'+m.title+'|'+m.rules.join('|'),text:'Правила конкурса. '+m.rules.join(' '),fallback:'m_rules'};
  if(m.screen!=='play'||!m.question)return null;
  let q=clean(m.question), key='play|'+(m.roundId||'')+'|'+q;
  if(m.game==='croc')return {key:'play|'+m.roundId+'|croc',text:'Показывайте без слов. Остальные не подглядывают!',fallback:'m_croc'};
  if(m.answer!=null&&clean(m.answer)){const a=clean(m.answer);return {key:key+'|answer|'+a,text:'Ответ. '+a,explicit:m.game==='facts'?m.roundId+'_a':null,fallback:'m_result'};}
  if(!/[а-яa-z0-9]/iu.test(q))q=m.game==='cinema'?'Угадайте фильм по эмодзи на экране.':m.game==='visual'?'Разгадайте ребус на экране.':'Посмотрите на задание на экране.';
  return {key,text:q,fallback:m.game==='cinema'&&!/[а-яa-z0-9]/iu.test(m.question)?'m_cinema':m.game==='visual'&&!/[а-яa-z0-9]/iu.test(m.question)?'m_visual':'m_generic'};
 }
 async function update(m,enabled){
  const u=utterance(m);if(!u||!enabled){cancel();return;}if(soundWasOn&&activeKey===u.key)return;
  cancel();activeKey=u.key;soundWasOn=true;const e=++epoch;
  let id=lookup.get(norm(u.text))||(u.explicit&&recorded[u.explicit]?.id);
  if(id&&recorded[id]){await loadPack(recorded[id].pack);if(e!==epoch)return}
  if(!id||!window.NY_VOICE_AUDIO?.[id]){
   // The existing automatic-mode voice recordings also cover some identical questions.
   const old=Object.entries(window.NY_VOICE_TEXT||{}).find(([_,t])=>norm(t)===norm(u.text));
   if(old){await window.NYHostVoice?.prepare?.();if(e!==epoch)return;if(window.NY_VOICE_AUDIO?.[old[0]])id=old[0]}
  }
  if(!id||!window.NY_VOICE_AUDIO?.[id]){await loadPack(0);if(e!==epoch)return;id=u.fallback}
  if(!window.NY_VOICE_AUDIO?.[id])return;
  window.NYHostMusic?.duck(true);window.NYHostVoice?.start([id],u.text,true,()=>{if(e===epoch)window.NYHostMusic?.duck(false)})
 }
 window.NYManualHost={update,cancel};
})();
