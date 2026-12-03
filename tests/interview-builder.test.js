/* Dependency-free non-visual checks: node tests/interview-builder.test.js */
function runChecks(html){
 const checks=[];
 function assert(value,message){if(!value)throw Error(message);}
 function check(name,fn){fn();checks.push(name);}
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert(scripts.length===1,'Expected one closed application script');
 const source=scripts[0][1];new Function(source);
 const voidTags=new Set(['meta','link','input','br','hr','img','area','base','col','embed','param','source','track','wbr']);
 const markup=html.replace(/<script>[\s\S]*?<\/script>/g,'').replace(/<style>[\s\S]*?<\/style>/g,'');
 class Node{
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.attributes={};this.dataset={};this.value='';this.hidden=false;this.disabled=false;this.listeners={};this.textContent='';this.style={setProperty(){}};this.classes=new Set();this.classList={toggle:(c,on)=>{if(on===undefined)on=!this.classes.has(c);on?this.classes.add(c):this.classes.delete(c);}};}
  set className(value){this.classes=new Set(value.split(/\s+/).filter(Boolean));}
  get className(){return [...this.classes].join(' ');}
  set id(value){this.attributes.id=value;}
  get id(){return this.attributes.id;}
  setAttribute(key,value){this.attributes[key]=String(value);if(key==='class')this.className=value;if(key.startsWith('data-'))this.dataset[key.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;}
  getAttribute(key){return this.attributes[key]??null;}
  removeAttribute(key){delete this.attributes[key];}
  append(...nodes){nodes.forEach(n=>{if(typeof n==='string'){const t=new Node('#text');t.textContent=n;n=t;}n.parent=this;this.children.push(n);});}
  replaceChildren(...nodes){this.children.forEach(n=>n.parent=null);this.children=[];this.append(...nodes);}
  before(node){const index=this.parent.children.indexOf(this);node.parent=this.parent;this.parent.children.splice(index,0,node);}
  after(node){const index=this.parent.children.indexOf(this);node.parent=this.parent;this.parent.children.splice(index+1,0,node);}
  insertAdjacentElement(where,node){assert(where==='afterend','Unsupported test insertion');this.after(node);}
  addEventListener(type,listener){(this.listeners[type]??=[]).push(listener);}
  dispatchEvent(event){event.target??=this;event.preventDefault??=()=>{};(this.listeners[event.type]||[]).forEach(fn=>fn(event));}
  click(){if(!this.disabled)this.dispatchEvent({type:'click'});}
  querySelectorAll(selector){
   const parts=selector.split(' ');
   const matches=(node,part)=>{
    const tag=part.match(/^[a-z]+/i)?.[0];if(tag&&node.tagName!==tag.toUpperCase())return false;
    const id=part.match(/#([\w-]+)/)?.[1];if(id&&node.id!==id)return false;
    for(const [,cls] of part.matchAll(/\.([\w-]+)/g))if(!node.classes.has(cls))return false;
    for(const [,attr] of part.matchAll(/\[([\w-]+)\]/g))if(attr==='open'?!node.open:node.getAttribute(attr)===null)return false;
    return true;
   };
   const result=[];
   const walk=node=>{for(const child of node.children){if(matches(child,parts.at(-1))){let at=child.parent,ok=true;for(let p=parts.length-2;p>=0;p--){while(at&&!matches(at,parts[p]))at=at.parent;if(!at){ok=false;break;}at=at.parent;}if(ok)result.push(child);}walk(child);}};
   walk(this);return result;
  }
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  closest(selector){if(selector==='button[data-value]'&&this.tagName==='BUTTON'&&this.dataset.value)return this;return this.parent?.closest(selector)||null;}
 }
 function environment(Recognition){
  const root=new Node('root'),stack=[root],ids=new Set();
  for(const match of markup.matchAll(/<\/?([a-z][\w-]*)\b([^>]*)>/gi)){
   const [raw,tag,attrs]=match,name=tag.toLowerCase();
   if(raw.startsWith('</')){assert(stack.at(-1).tagName===name.toUpperCase(),'Unbalanced HTML: '+name);stack.pop();continue;}
   const node=new Node(name);
   for(const [,key,value] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)){node.setAttribute(key,value??'');if(key==='hidden')node.hidden=true;if(key==='disabled')node.disabled=true;}
   if(node.id){assert(!ids.has(node.id),'Duplicate ID '+node.id);ids.add(node.id);}
   stack.at(-1).append(node);if(!voidTags.has(name))stack.push(node);
  }
  assert(stack.length===1,'Unclosed HTML elements');
  const document={body:root.querySelector('body'),documentElement:root.querySelector('html'),getElementById:id=>root.querySelector('#'+id),querySelector:selector=>root.querySelector(selector),querySelectorAll:selector=>root.querySelectorAll(selector),createElement:tag=>new Node(tag),createTextNode:text=>{const n=new Node('#text');n.textContent=text;return n;},addEventListener(){}};
  const events={},location={hash:''},history={pushState(state,title,hash){location.hash=hash;}};
  const window={SpeechRecognition:Recognition,scrollTo(){},addEventListener(type,fn){events[type]=fn;},print(){}};
  const expose=source+`
return {parse,parseCandidateBriefing,parseCompatibility,readPastedJSON,defaultPrompt,sample,makePrompt,showPage,
 get state(){return {interview,notes,statuses,focus:[...focus],focusCustomized,readerMode,activeCategory,categoryTabsVisible};},
 setDuration(value){duration=value;}};`;
  const app=new Function('document','window','navigator','history','location','confirm','Event',expose)(document,window,{language:'en-IN'},history,location,()=>true,class Event{constructor(type){this.type=type;}});
  return {app,document,events,location,$:id=>document.getElementById(id)};
 }
 const env=environment(),{app,$,document}=env;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const fails=(fn,pattern)=>{let error;try{fn();}catch(e){error=e;}assert(error&&pattern.test(error.message),'Expected error '+pattern+'; got '+error?.message);};
 const text=node=>[node.textContent,...node.children.map(text)].join(' ');
 check('HTML structure, unique IDs, JavaScript syntax and startup',()=>assert(document.body.dataset.view==='builder'&&$('live').hidden,'Initial Builder state'));
 check('Prompt example and canonical sample match parser contract',()=>{
  const example=app.defaultPrompt.slice(app.defaultPrompt.indexOf('\n{')+1,app.defaultPrompt.lastIndexOf('\n}')+2);
  assert(app.parse(example).questions.length===1,'Prompt example');
  assert(app.parse(JSON.stringify(app.sample)).questions.filter(q=>q.follow_up_segments.length).length===2,'Sample follows contract');
 });
 check('30/60-minute samples and building switch to Interview',()=>{
  for(const duration of [30,60]){app.setDuration(duration);$('sample').click();const data=app.parse($('jsonInput').value);assert(data.duration_minutes===duration,'Duration');assert(data.questions.filter(q=>q.follow_up_segments.length).length===2,'Sample follow-up count');}
  $('build').click();assert(document.body.dataset.view==='interview'&&!$('live').hidden&&$('context').hidden,'Build navigation: '+$('buildMessage').textContent);
 });
 check('Follow-up counts: reject 0/3, accept 1/2, reject wrong types',()=>{
  for(const count of [0,1,2,3]){const obj=clone(app.sample);obj.questions.forEach((q,i)=>q.follow_up_segments=i<count?['A relevant incident happens.','What would you do?']:[]);if(count===0||count===3)fails(()=>app.parse(JSON.stringify(obj)),new RegExp('Found '+count));else app.parse(JSON.stringify(obj));}
  const bad=clone(app.sample);bad.questions[0].follow_up_segments='bad';fails(()=>app.parse(JSON.stringify(bad)),/array of text/);
 });
 check('Legacy briefing explicit absence, malformed briefing rejected, unknown facts preserved',()=>{
  const old=clone(app.sample);delete old.candidate_briefing;assert(app.parse(JSON.stringify(old)).candidate_briefing.not_provided,'Legacy state');
  fails(()=>app.parseCandidateBriefing({english_summary:'Career'}),/requires/);
  const value={english_summary:'Resume evidence',career_timeline:[{period:'2023–2024',role_or_project:'Later',contribution:'',scale_or_outcome:''},{period:'2019',role_or_project:'Earlier',contribution:'Stated',scale_or_outcome:'Not stated in resume'},{period:'',role_or_project:'Undated',contribution:'',scale_or_outcome:''}],claims_to_verify:[]};
  const parsed=app.parseCandidateBriefing(value);assert(parsed.career_timeline[0].role_or_project==='Earlier','Chronology');assert(parsed.career_timeline[2].period==='Not stated in resume','Unknown date');
  assert(text($('candidateBriefing')).includes('2022–2024'),'Briefing rendered');assert(text($('candidateBriefing')).includes('Points to verify'),'Probes rendered');
 });
 check('Rating remains separate; missing/insufficient evidence is not rated',()=>{
  assert($('compatibility')!==$('candidateBriefing'),'Separate sections');
  const rating=clone(app.sample.profile_compatibility);delete rating.evidence_status;assert(app.parseCompatibility(rating).score===null,'Legacy numeric score withheld');
  rating.evidence_status='insufficient';assert(app.parseCompatibility(rating).score===null,'Insufficient evidence withheld');
  rating.score=101;fails(()=>app.parseCompatibility(rating),/0 to 100/);
  rating.score=0;rating.evidence_status='sufficient';rating.strengths=[];assert(app.parseCompatibility(rating).score===0,'Documented mismatch can score zero');
  rating.gaps='bad';fails(()=>app.parseCompatibility(rating),/array of text/);
 });
 check('JD keyword matching, case handling, manual override and restore',()=>{
  $('jd').value='ARCHITECTURE, debugging and stakeholder communication';$('jd').dispatchEvent({type:'input'});
  assert(app.state.focus.includes('System design')&&app.state.focus.includes('Communication'),'Suggestions');
  assert($('focusHint').textContent.includes('architecture'),'Matching evidence shown');
  const pill=$('focus').querySelectorAll('button')[0];$('focus').dispatchEvent({type:'click',target:pill});const manual=JSON.stringify(app.state.focus);
  $('jd').value='Build projects';$('jd').dispatchEvent({type:'input'});assert(JSON.stringify(app.state.focus)===manual,'Manual selection changed');
  $('resetFocus').click();assert(!app.state.focusCustomized&&app.state.focus.join()==='Projects','Restore automatic');
  $('jd').value='';$('jd').dispatchEvent({type:'input'});assert(app.state.focus.length===0,'Empty JD reset');
 });
 check('Builder navigation preserves notes, progress and reader settings',()=>{
  const question=$('questions').children[0],asked=question.querySelectorAll('button')[0],note=question.querySelector('textarea');
  asked.click();note.value='Keep this note';note.dispatchEvent({type:'input'});$('readerMode').click();$('fontUp').click();$('lineMode').click();
  const before=app.state.interview,questions=$('questions').children;
  document.querySelectorAll('[data-view]').find(n=>n.dataset.view==='builder').click();$('interviewNav').click();
  assert(app.state.interview===before&&$('questions').children===questions,'Navigation rebuilt questions');
  assert(app.state.notes[0]==='Keep this note'&&app.state.statuses[0]==='asked'&&app.state.readerMode,'Interview state lost');
  env.location.hash='#builder';env.events.popstate();assert(document.body.dataset.view==='builder','Back navigation');
 });
 check('Category toggle clears filtering and shows all questions',()=>{
  $('tabs').children[1].click();$('toggleTabs').click();
  assert(app.state.activeCategory==='All'&&!app.state.readerMode&&$('tabs').hidden,'Category reset');
  assert($('questions').children.every(q=>!q.hidden),'All questions visible');
 });
 check('Rich-text JSON recovery preserves strings and escaping',()=>{
  const raw=JSON.stringify(app.sample,null,2).replace(/\n/g,'\\\n&#x20; ');
  assert(app.parse(raw).questions.length===app.sample.questions.length,'Copy artifacts');
  const literal={text:'&#x20; C:\\temp\\file\nnew line'};assert(app.readPastedJSON(JSON.stringify(literal)).text===literal.text,'Literal corruption');
 });
 check('Unsupported speech fallback',()=>assert($('speakNotes').disabled&&$('speechStatus').textContent.includes('unsupported'),'Fallback'));
 const sessions=[];
 class Recognition{constructor(){sessions.push(this);}start(){this.onstart();}stop(){this.onend();}abort(){this.onend();}}
 const voice=environment(Recognition),v=voice.$;
 check('Speech appends final results once; explicit stop and no-speech',()=>{
  v('specialNotes').value='Existing  ';v('speakNotes').click();const rec=sessions.at(-1);assert(v('speechStatus').textContent.startsWith('Listening'),'Listening state');
  const result=Object.assign([{transcript:'Ask about ownership'}],{isFinal:true});rec.onresult({resultIndex:0,results:[result]});rec.onresult({resultIndex:0,results:[result]});
  assert(v('specialNotes').value==='Existing  Ask about ownership','Append or dedup failure');
  assert(voice.app.makePrompt().includes('Ask about ownership'),'Dictation absent from prompt');
  v('speakNotes').click();assert(v('speechStatus').textContent==='Dictation stopped.','Stop state');
  v('speakNotes').click();sessions.at(-1).onerror({error:'no-speech'});assert(v('speechStatus').textContent.includes('No speech'),'No speech state');
 });
 check('Speech permission errors, late events and reset cancellation',()=>{
  v('speakNotes').click();const denied=sessions.at(-1);denied.onerror({error:'not-allowed'});denied.onend();assert(v('speechStatus').textContent.includes('Permission denied'),'Permission state lost');
  v('speakNotes').click();const late=sessions.at(-1);v('reset').click();late.onresult({resultIndex:0,results:[Object.assign([{transcript:'Old session'}],{isFinal:true})]});assert(v('specialNotes').value==='','Late dictation repopulated reset');
  assert(v('speakNotes').getAttribute('aria-pressed')==='false','Reset microphone state');
 });
 check('Speech constructor failure permits typed notes',()=>{
  const broken=environment(class{constructor(){throw Error('Unavailable');}});broken.$('speakNotes').click();assert(broken.$('speechStatus').textContent.includes('Could not start'),'Constructor failure');
 });
 return checks;
}
if(typeof module!=='undefined'&&require.main===module){
 const fs=require('node:fs'),path=require('node:path');
 const checks=runChecks(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'));
 console.log(checks.map(name=>'PASS '+name).join('\n'));
 console.log(checks.length+' checks passed. No visual verification performed.');
}
