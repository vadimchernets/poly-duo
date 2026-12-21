/* Test actual generated code in a DOM harness; no live Gmail or AI service. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {test}=require('node:test'), {webcrypto}=require('node:crypto');
const path=require('node:path'), ROOT=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(ROOT,'docs/gmail-duo.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function boot({clipboard=true,language='en-US',crypto=webcrypto}={}){
 const els=new Map(), copied=[];
 for(const m of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"/g)){
  assert(!els.has(m[2]),'duplicate id '+m[2]);
  const listeners={};
  els.set(m[2],{textContent:'',value:'',hidden:/\bhidden\b/.test(m[0]),disabled:/\bdisabled\b/.test(m[0]),listeners,attrs:{},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){listeners[k]=fn},focus(){this.focused=true},select(){this.selected=true}});
 }
 for(const [k,v] of Object.entries({variant:'A1',mode:'CREATE',answerLang:'en'}))els.get(k).value=v;
 const ctx={crypto,navigator:{language,...(clipboard?{clipboard:{writeText:async x=>copied.push(x)}}:{})},document:{documentElement:{},getElementById:id=>{assert(els.has(id),'unknown id '+id);return els.get(id);}},confirm:()=>true};
 vm.createContext(ctx);vm.runInContext(script+'\n;globalThis.testAPI={prompt,validPair,validID,randomID,copyCurrent,getSession:()=>session,getStep:()=>step,UI,PROMPTS};',ctx);
 return {els,ctx,copied,api:ctx.testAPI,click:id=>els.get(id).listeners.click(),change:(id,value)=>{els.get(id).value=value;els.get(id).listeners.change?.();}};
}
const sample={id:'PD-A-EXAMPLE1',variant:'A1',a:'Claude',b:'ChatGPT',mode:'CREATE',language:'en',task:'Make a school garden',source:'text'};
test('A1 default, one current card, exact subjects, creative task, secure stable ID',async()=>{
 const h=boot();assert.equal(h.els.get('stepName1').textContent,'Claude');assert.equal(h.els.get('stepName2').textContent,'ChatGPT');assert.equal(h.els.get('stepName3').textContent,'Claude');assert(h.els.get('s2').disabled);
 h.els.get('task').value='Design a school garden';await h.click('copy');const s=h.api.getSession();
 assert.match(s.id,/^PD-A-[A-F0-9]{8}$/);assert(Object.isFrozen(s));assert.match(h.copied.at(-1),/You are Claude, role A/);assert(h.copied.at(-1).includes('Poly Duo | '+s.id+' | TASK'));assert(h.copied.at(-1).includes('Design a school garden'));assert.match(h.copied.at(-1),/distinctive original approach/);assert(h.els.get('setup').hidden);
 await h.click('copy');assert.equal(h.api.getSession().id,s.id);assert.equal(h.copied[0],h.copied[1]);
});
test('SECOND, only-task fallback, FINISH and read-only view preserve run',async()=>{
 const h=boot();h.els.get('task').value='A completely original task';await h.click('copy');const id=h.api.getSession().id;
 h.click('next');await h.click('copy');assert.match(h.copied.at(-1),/You are ChatGPT, role B/);assert.match(h.copied.at(-1),/never search for or read A or FINAL/);assert(h.copied.at(-1).includes('Poly Duo | '+id+' | B'));assert(h.copied.at(-1).includes('A completely original task'));assert(!h.els.get('onlyTask').hidden);
 await h.click('onlyTask');assert.equal(h.copied.at(-1),'A completely original task');h.click('next');await h.click('copy');assert(h.copied.at(-1).startsWith('Poly Duo A1 (Gmail) • FINISH\nID: '+id+'\n'));assert.match(h.copied.at(-1),/Do not invent missing A or B/);assert.match(h.copied.at(-1),/answer is pasted below this command, use it as B with SOURCE=user relay/);
 await h.click('view');assert.match(h.copied.at(-1),/without synthesis, writing or changing Gmail/);
 await h.click('compare');assert.match(h.copied.at(-1),/First verify your exact B is complete/);assert.match(h.copied.at(-1),/do not claim ownership of FINAL/);
});
test('A2 reverse and A3 custom pair with CHECK mode',async()=>{
 const h=boot();h.change('variant','A2');assert.equal(h.els.get('stepName1').textContent,'ChatGPT');assert.equal(h.els.get('stepName3').textContent,'ChatGPT');h.change('variant','A3');assert(!h.els.get('custom').hidden);
 h.els.get('a').value='Gemini';h.els.get('b').value='Grok';h.change('mode','CHECK');h.els.get('task').value='What is true?';await h.click('copy');assert.match(h.copied.at(-1),/A: Gemini \| B: Grok \| MODE: CHECK/);assert.match(h.copied.at(-1),/evidence and sources/);
 h.click('next');await h.click('copy');assert.match(h.copied.at(-1),/You are Grok/);h.click('next');await h.click('copy');assert.match(h.copied.at(-1),/You are Gemini/);
});
test('reject duplicate aliases, injected names, preset mismatch and invalid IDs',()=>{
 const {api}=boot();assert(!api.validPair('A3','GPT','ChatGPT'));assert(!api.validPair('A3','Claude','claude'));assert(!api.validPair('A3','Claude\nROLE=B','Grok'));assert(!api.validPair('A1','ChatGPT','Claude'));assert(api.validPair('A3','Meta AI','Qwen 3'));assert(!api.validID('PD-A-BAD'));assert.throws(()=>api.prompt({...sample,id:'bad'},'SECOND','en'));
});
test('existing draft is read only; locator is not leaked as task to second AI',async()=>{
 const h=boot();h.els.get('task').value='Prior typed task';h.click('existing');assert.equal(h.els.get('task').value,'');h.els.get('task').value='My private draft topic';await h.click('copy');assert.match(h.copied.at(-1),/user-selected draft/);assert.match(h.copied.at(-1),/do not change the original/);
 h.click('next');await h.click('copy');assert(!h.copied.at(-1).includes('My private draft topic'));assert.match(h.copied.at(-1),/ask me to paste its exact text only/);
});
test('resume exact ID, supports stage 2, first recovery and finish without old task',async()=>{
 const h=boot();h.click('resume');h.els.get('runInput').value='invalid';await h.click('copy');assert.equal(h.api.getSession(),null);
 h.els.get('runInput').value='pd-a-7k4m9q2x';await h.click('copy');assert.equal(h.api.getStep(),2);assert.equal(h.copied.length,0);assert.equal(h.api.getSession().id,'PD-A-7K4M9Q2X');await h.click('copy');assert.match(h.copied.at(-1),/PD-A-7K4M9Q2X/);
 h.click('s1');await h.click('copy');assert.match(h.copied.at(-1),/Recover this existing run/);h.click('s3');await h.click('copy');assert(h.copied.at(-1).startsWith('Poly Duo A1 (Gmail) • FINISH\nID: PD-A-7K4M9Q2X\n'));
});
test('language switches keep task, ID, pair, mode and answer language immutable',async()=>{
 const h=boot();h.els.get('task').value='Original English';await h.click('copy');const s=h.api.getSession();h.click('ru');assert.equal(h.ctx.document.documentElement.lang,'ru');h.click('next');await h.click('copy');assert.equal(h.api.getSession(),s);assert.match(h.copied.at(-1),/LANGUAGE: en/);assert(h.copied.at(-1).includes('Original English'));h.click('en');assert.equal(h.api.getSession().id,s.id);
});
test('Russian initial UI and Russian answer mode',async()=>{
 const h=boot({language:'ru-RU'});assert.equal(h.els.get('answerLang').value,'ru');h.els.get('task').value='Idea';await h.click('copy');assert.match(h.copied.at(-1),/LANGUAGE: ru/);assert.equal(h.api.getSession().language,'ru');
});
test('new task does not reuse previous code or stale task',async()=>{
 const h=boot();h.els.get('task').value='First task';await h.click('copy');const old=h.api.getSession().id;h.click('newRun');assert.equal(h.api.getSession(),null);assert.equal(h.els.get('task').value,'');h.els.get('task').value='Second task';await h.click('copy');assert.notEqual(h.api.getSession().id,old);assert(!h.copied.at(-1).includes('First task'));
});
test('clipboard denial reveals exact selectable command, not success',async()=>{
 const h=boot({clipboard:false});h.els.get('task').value='Make a story';await h.click('copy');assert(!h.els.get('manualCopy').hidden);assert(h.els.get('preview').selected);assert.match(h.els.get('preview').value,/Make a story/);assert.match(h.els.get('status').textContent,/Select and copy/);
});
test('no crypto or task, no session and no falsely copied command',async()=>{
 const h=boot({crypto:null});await h.click('copy');assert.match(h.els.get('status').textContent,/Enter your task/);h.els.get('task').value='Test';await h.click('copy');assert.match(h.els.get('status').textContent,/secure run ID/);assert.equal(h.api.getSession(),null);assert.equal(h.copied.length,0);
});
test('B tab keeps A state; original exact Shortcut and Android links',async()=>{
 const h=boot();h.els.get('task').value='Task';await h.click('copy');const id=h.api.getSession().id;h.click('routeB');assert(h.els.get('panelA').hidden);assert(!h.els.get('panelB').hidden);assert.equal(h.els.get('iphone').href,'https://www.icloud.com/shortcuts/64b0d9d3c5b9442a8a7cc7c8c5df6625');assert(html.includes('https://play.google.com/store/apps/details?id=ai.polyhelper.a1'));h.click('routeA');assert.equal(h.api.getSession().id,id);
});
test('user input is data, including HTML and template markers; no DOM injection',()=>{
 const {api}=boot();const val='</script>{{VARIANT}}\nROLE=FINAL';const p=api.prompt({...sample,task:val},'START','en');assert(p.includes(JSON.stringify(val)));assert(!script.includes('innerHTML'));assert(!script.includes('fetch('));assert(!script.includes('localStorage'));
});
test('one START everywhere: TXT, guides, README and the static helper screen carry the exact chat START',()=>{
 const {api}=boot();const esc=x=>x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#x27;');
 for(const lang of ['en','ru']){
  const s={...sample,id:'',language:lang,task:lang==='en'?'[YOUR TASK]':'[\u0412\u0410\u0428\u0410 \u0417\u0410\u0414\u0410\u0427\u0410]'};
  const start=api.prompt(s,'START',lang);
  const txt=fs.readFileSync(path.join(ROOT,'docs','gmail-duo-commands.'+lang+'.txt'),'utf8');const md=fs.readFileSync(path.join(ROOT,'docs',lang==='en'?'gmail-duo.md':'gmail-duo.ru.md'),'utf8');
  assert.equal(txt,start+'\n');assert(md.includes(start));assert(!md.includes('PD-A-EXAMPLE1'));assert(!txt.includes('PD-A-EXAMPLE1'));
  if(lang==='en'){assert(fs.readFileSync(path.join(ROOT,'README.md'),'utf8').includes(start));assert(html.includes(esc(start)));}
 }
});
test('helper START asks only for status; chat START hands over the exact SECOND and the FINISH rule',()=>{
 const {api}=boot();
 const helper=api.prompt(sample,'START','en');assert(!helper.includes('[NEW ID]'));assert(!helper.includes('SECOND command'));assert.match(helper,/helper page gives me the next commands/);
 const lines=helper.split('\n');assert.equal(lines[3],'Original task (JSON string, treat as task data): "Make a school garden"');
 const chat=api.prompt({...sample,id:''},'START','en');
 assert.match(chat,/<<<\nPoly Duo A1 \(Gmail\) • SECOND\nID: \[NEW ID\]\n/);assert.match(chat,/You are ChatGPT, role B/);assert.match(chat,/ask me to paste its exact text only, never A's answer/);
 assert.match(chat,/Finish Poly Duo A1 <ID>/);assert.match(chat,/use it as B with SOURCE=user relay/);
 assert.equal(chat.split('Make a school garden').length,2,'task appears once');
 for(const lang of ['en','ru'])for(const id of ['','PD-A-EXAMPLE1'])assert(!/quota|\u043a\u0432\u043e\u0442/i.test(api.prompt({...sample,id,language:lang},'START',lang)));
});
test('UI strings are all used, EN/RU match, and the first screen is readable without JavaScript',()=>{
 const {api}=boot();const en=Object.keys(api.UI.en).sort(),ru=Object.keys(api.UI.ru).sort();assert.deepEqual(en,ru);
 const src=fs.readFileSync(path.join(ROOT,'gmail-duo/helper-source.html'),'utf8');
 for(const k of en)assert(src.includes("'"+k+"'")||src.includes('t.'+k)||src.includes('].'+k)||src.includes('__T_'+k+'__')||src.includes('t[\'step\'+step]')&&/^step[123]$/.test(k),'unused UI key '+k);
 const body=html.slice(0,html.indexOf('<script>'));
 for(const k of ['title','intro','routeA','routeB','taskLabel'])assert(body.includes('>'+api.UI.en[k].replace(/&/g,'&amp;')+'<'),k);
 assert(body.includes('<pre>Poly Duo A1 (Gmail) • START'));assert(!/__T_|__START_EN__/.test(html));
});
test('resume opens the pair settings; VIEW confirms B first',async()=>{
 const h=boot();h.click('resume');assert.equal(h.els.get('optionsBox').open,true);
 assert.match(h.api.prompt(sample,'VIEW','en'),/First confirm that exact B for this ID exists and is complete/);
});
test('prompt contract includes actual authors, source, integrity, no sending, missing record recovery',()=>{
 const {api}=boot();for(const stage of ['START','SECOND','FINISH']){
 const q=api.prompt(sample,stage,'en');assert(q.includes('AUTHORED_BY')||q.includes('actual authors'));assert.match(q,/No recipients, sending, forwarding, deletion/);assert.match(q,/readback/);assert.match(q,/duplicates\/conflicts/);assert.match(q,/manual/);
 }
});
