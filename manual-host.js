'use strict';
/* Manual and TV host read only the intentionally public game model. */
(()=>{
 let activeKey='',soundWasOn=false;
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim();
 const norm=s=>clean(s).toLowerCase().replace(/ё/g,'е').replace(/[.!?…]+$/,'');
 let lookup=new Map();
 function indexVoices(){for(const [id,line] of Object.entries(window.NY_VOICE_TEXT||{})){const t=clean(line);lookup.set(norm(t),id);if(id.match(/^b0q\d+$/)&&t.endsWith(' Варианты ответа: Правда. Выдумка.'))lookup.set(norm(t.split(' Варианты ответа:')[0]),id);}}
 indexVoices();
 function prepare(){window.NYHostVoice?.prepare?.();}
 // Prepare files before the first question without demanding another settings step.
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepare,{once:true});else prepare();
 function cancel(){if(activeKey||soundWasOn){window.NYHostVoice?.stop();window.NYHostMusic?.duck(false)}activeKey='';soundWasOn=false;}
 function utterance(m){
  if(!m||m.screen==='midnight')return null;
  if(m.screen==='rules'&&Array.isArray(m.rules)&&m.rules.length)return {key:'rules|'+m.title+'|'+m.rules.join('|'),text:'Правила конкурса. '+m.rules.join(' ')};
  if(m.screen!=='play'||!m.question)return null;
  let q=clean(m.question), key='play|'+(m.roundId||'')+'|'+q;
  if(m.game==='croc')return {key:'play|'+m.roundId+'|croc',text:'Показывайте без слов. Остальные не подглядывают!'};
  if(m.answer!=null&&clean(m.answer)){const a=clean(m.answer);return {key:key+'|answer|'+a,text:'Ответ. '+a,raw:a};}
  if(!/[а-яa-z0-9]/iu.test(q))q=m.game==='cinema'?'Угадайте фильм по эмодзи на экране.':m.game==='visual'?'Разгадайте ребус на экране.':'Посмотрите на задание на экране.';
  return {key,text:q,raw:q};
 }
 function update(m,enabled){
  const u=utterance(m);
  if(!u||!enabled){cancel();return;}
  if(soundWasOn&&activeKey===u.key)return;
  activeKey=u.key;soundWasOn=true;
  const id=lookup.get(norm(u.text))||lookup.get(norm(u.raw||''));
  // An answer may need a spoken prefix, so use a recorded clip only if the whole phrase matches.
  const line=id?window.NY_VOICE_TEXT[id]:'';const matched=norm(line)===norm(u.text)||(m.game==='facts'&&!m.answer&&line?.endsWith(' Варианты ответа: Правда. Выдумка.')&&norm(line.split(' Варианты ответа:')[0])===norm(u.text));const clip=id&&matched&&window.NY_VOICE_AUDIO?.[id]?id:null;
  if(window.NYHostVoice){window.NYHostMusic?.duck(true);const k=u.key;window.NYHostVoice.start(clip?[clip]:[],u.text,true,()=>{if(activeKey===k)window.NYHostMusic?.duck(false)})}
 }
 window.NYManualHost={update,cancel};
})();
