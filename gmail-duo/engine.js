/* A single prompt engine for the offline helper and printed commands. */
function fill(template, values) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (whole, key) => {
    if (!(key in values)) throw Error('Missing template field: '+key);
    return String(values[key]);
  });
}
const presets = {A1:['Claude','ChatGPT'], A2:['ChatGPT','Claude']};
function validPair(v,a,b) {
  if (!['A1','A2','A3'].includes(v)) return false;
  if (presets[v]) return a===presets[v][0] && b===presets[v][1];
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g,'').replace(/^gpt$/,'chatgpt');
  return [a,b].every(n=>n && n.length<=60 && /^[\p{L}\p{N}][\p{L}\p{N} ._+()-]*$/u.test(n)) && norm(a)!==norm(b);
}
function validID(id) {return /^PD-A-[A-Z0-9]{8}$/.test(id);}
function randomID() {
  const bytes=new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  return 'PD-A-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function prompt(s, stage, locale) {
  const p=PROMPTS[locale], v={VARIANT:s.variant,A:s.a,B:s.b,MODE:s.mode,LANG:s.language,ID:s.id||'[NEW ID]',STAGE:stage, TASK:JSON.stringify(s.task)};
  if (!validPair(s.variant,s.a,s.b) || !['CREATE','CHECK'].includes(s.mode) || !['en','ru'].includes(s.language)) throw Error('Invalid profile');
  if (!s.id && stage!=='START' || s.id && !validID(s.id)) throw Error('Invalid ID');
  v.STYLE=p[s.mode==='CREATE'?'create':'check'];
  v.ID_RULE=p[s.id?'provided':'newid'];
  v.SOURCE=fill(p[s.source==='draft'?'draft':'text'],v);
  if(stage==='START' && s.source!=='resume' && !s.task.trim()) throw Error('Missing task');
  v.FINISH=fill(p.finish,v);
  if(stage==='FINISH') return fill(p.header,v)+v.FINISH+'\n'+p.rules;
  if(stage==='VIEW'||stage==='COMPARE') return fill(p.header,v)+fill(p[stage.toLowerCase()],v);
  if(stage==='START'&&s.source==='resume') return fill(p.header,v)+fill(p.resumeStart,v)+'\n'+p.rules;
  if(stage==='START'){
    /* With an ID the helper gives the next commands; in a plain chat the first AI hands over the exact SECOND command. */
    v.SECONDCMD=s.id?'':fill(p.header,{...v,STAGE:'SECOND'})+fill(p.second,v)+'\n'+p.rules+'\n'+p.noFallback;
    v.RELAY=s.id?p.relayHelper:fill(p.relayChat,v);
    return fill(p.header,v)+v.SOURCE+'\n'+fill(p.start,v)+'\n'+p.rules;
  }
  if(stage==='SECOND') return fill(p.header,v)+fill(p.second,v)+'\n'+p.rules+'\n'+(s.source==='text'&&s.task?fill(p.fallback,v):p.noFallback);
  throw Error('Invalid stage');
}
