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
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.attributes={};this.dataset={};this.value='';this.hidden=false;this.disabled=false;this.listeners={};this.textContent='';this.style={setProperty(){}};this.classes=new Set();this.classList={add:(...names)=>names.forEach(name=>this.classes.add(name)),remove:(...names)=>names.forEach(name=>this.classes.delete(name)),contains:name=>this.classes.has(name),toggle:(c,on)=>{if(on===undefined)on=!this.classes.has(c);on?this.classes.add(c):this.classes.delete(c);}};}
  get parentElement(){return this.parent;}
  focus(){}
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
   if(selector.includes(','))return [...new Set(selector.split(',').flatMap(part=>this.querySelectorAll(part.trim())))];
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
 function environment(Recognition,approve=()=>true){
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
  const document={body:root.querySelector('body'),documentElement:root.querySelector('html'),getElementById:id=>root.querySelector('#'+id),querySelector:selector=>root.querySelector(selector),querySelectorAll:selector=>root.querySelectorAll(selector),createElement:tag=>new Node(tag),createTextNode:text=>{const n=new Node('#text');n.textContent=text;return n;},addEventListener:(...args)=>root.addEventListener(...args),dispatchEvent:event=>root.dispatchEvent(event)};
  const events={},location={hash:''},history={pushState(state,title,hash){location.hash=hash;}};
  const window={SpeechRecognition:Recognition,scrollTo(){},addEventListener(type,fn){events[type]=fn;},print(){}};
  const expose=source+`
return {parse,parseCandidateBriefing,parseCompatibility,readPastedJSON,defaultPrompt,sample,makePrompt,showPage,preparePrint,clearPrint,ALL_QUESTIONS,careerPeriod,getVerificationReviews,splitAtNaturalPauses,
 get state(){return {interview,notes,statuses,focus:[...focus],focusCustomized,readerMode,activeCategory,categoryTabsVisible};},
 setDuration(value){duration=value;}};`;
  const app=new Function('document','window','navigator','history','location','confirm','Event',expose)(document,window,{language:'en-IN'},history,location,approve,class Event{constructor(type){this.type=type;}});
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
 check('30/60-minute samples and building switch to Overview',()=>{
  for(const duration of [30,60]){app.setDuration(duration);$('sample').click();const data=app.parse($('jsonInput').value);assert(data.duration_minutes===duration,'Duration');assert(data.questions.filter(q=>q.follow_up_segments.length).length===2,'Sample follow-up count');}
  assert($('overviewNav').disabled&&$('interviewNav').disabled,'Review and Live disabled before import');
  $('build').click();assert(document.body.dataset.view==='overview'&&!$('overview').hidden&&$('live').hidden&&$('context').hidden,'Build navigation: '+$('buildMessage').textContent);
 });
 check('Legacy follow-up counts warn and malformed arrays are rejected',()=>{
  for(const count of [0,1,2,3]){const obj=clone(app.sample);obj.questions.forEach((q,i)=>q.follow_up_segments=i<count?['A relevant incident happens.','What would you do?']:[]);const parsed=app.parse(JSON.stringify(obj));assert(parsed.import_warnings.some(w=>w.includes('follow-ups'))===(count===0||count===3),'Follow-up warning for '+count);}
  const bad=clone(app.sample);bad.questions[0].follow_up_segments='bad';fails(()=>app.parse(JSON.stringify(bad)),/array of text/);
 });
 check('Legacy briefing explicit absence, malformed briefing rejected, unknown facts preserved',()=>{
  const old=clone(app.sample);delete old.candidate_briefing;assert(app.parse(JSON.stringify(old)).candidate_briefing.not_provided,'Legacy state');
  fails(()=>app.parseCandidateBriefing({english_summary:'Career'}),/requires/);
  const value={english_summary:'Resume evidence',career_timeline:[{period:'2023–2024',role_or_project:'Later',contribution:'',scale_or_outcome:''},{period:'2019',role_or_project:'Earlier',contribution:'Stated',scale_or_outcome:'Not stated in resume'},{period:'',role_or_project:'Undated',contribution:'',scale_or_outcome:''}],claims_to_verify:[]};
  const parsed=app.parseCandidateBriefing(value);assert(parsed.career_timeline[0].role_or_project==='Earlier','Chronology');assert(parsed.career_timeline[2].period==='Not stated in resume','Unknown date');
  assert(text($('overviewContent')).includes('2022–2024'),'Career timeline rendered');
  assert(text($('claimReview')).includes('Which date marks the pilot completion?'),'Structured verification prompt rendered');
 });
 check('Rating remains separate; missing/insufficient evidence is not rated',()=>{
  assert($('compatibility')!==$('candidateBriefing'),'Separate sections');
  const rating=clone(app.sample.profile_compatibility);delete rating.evidence_status;assert(app.parseCompatibility(rating).score===null,'Legacy numeric score withheld');
  rating.evidence_status='insufficient';assert(app.parseCompatibility(rating).score===null,'Insufficient evidence withheld');
  rating.score=101;fails(()=>app.parseCompatibility(rating),/0 to 100/);
  rating.score=0;rating.evidence_status='sufficient';rating.strengths=[];assert(app.parseCompatibility(rating).score===0,'Documented mismatch can score zero');
  rating.gaps='bad';fails(()=>app.parseCompatibility(rating),/array of text/);
 });
 check('Timeline preserves date precision and excludes unusable ranges',()=>{
  const today=new Date('2026-12-04T12:00:00Z');
  const months=app.careerPeriod('July 2020 through June 2023',today);
  assert(months.hasRange&&!months.approx&&months.start.month===7&&months.end.month===6,'Month precision');
  assert(app.careerPeriod('2020–2022',today).approx,'Year-only bounds are approximate');
  assert(app.careerPeriod('2021–Present',today).ongoing,'Ongoing role');
  for(const period of ['2024–','Not stated in resume','2025–2020','2029–2030','2021-02-29 to 2022-01']){
   assert(!app.careerPeriod(period,today).hasRange,'Unusable date plotted: '+period);
  }
  assert(text($('overviewContent')).includes('Overlapping periods'),'Overlap indicator');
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
 check('Smart Builder handles suggested inputs, legacy DOC and JSON validation',()=>{
  const fresh=environment(),$=fresh.$;
  $('jd').value='Job Title: Backend Engineer\nBuild Python and FastAPI services.';
  $('jd').dispatchEvent({type:'input'});
  assert($('jdRole').textContent==='Backend Engineer'&&$('role').value==='','Role suggestion must stay optional');
  const skills=$('jdSkills').querySelectorAll('button');
  assert(skills.map(button=>button.textContent).join(' · ')==='Python · FastAPI','Technical keywords shown');
  assert(fresh.app.state.focus.includes('API design'),'Relevant JD focus selected');
  $('clearFocus').click();
  $('jd').value+=' Use distributed architecture.';
  $('jd').dispatchEvent({type:'input'});
  assert(!fresh.app.state.focus.length&&fresh.app.state.focusCustomized,'Cleared focus persists after JD edits');
  const chip=$('noteChips').querySelector('button');
  $('noteChips').dispatchEvent({type:'click',target:chip});
  assert($('specialNotes').value==='More theoretical questions.'&&chip.getAttribute('aria-pressed')==='true','Quick note added and selected');
  const fastApi=$('jdSkills').querySelectorAll('button')[1];
  $('jdSkills').dispatchEvent({type:'click',target:fastApi});
  assert(fresh.app.makePrompt().includes('Include a practical question about FastAPI.'),'JD chip reaches the prompt');
  $('noteChips').dispatchEvent({type:'click',target:chip});
  assert($('specialNotes').value==='Include a practical question about FastAPI.'&&chip.getAttribute('aria-pressed')==='false','Toggling one instruction preserves the other');
  let prevented=false;
  $('resumeDrop').dispatchEvent({type:'drop',dataTransfer:{files:[{name:'resume.doc',size:120,type:'application/msword'}]},preventDefault(){prevented=true;}});
  assert(prevented&&$('resumeHint').textContent.includes('Legacy DOC'),'Legacy file fallback is disclosed');
  assert(!$('copyPrompt').disabled&&fresh.app.makePrompt().includes('Attach this original file'),'Attachment fallback enables prompt');
  $('resumeText').value='Manually corrected resume';
  $('resumeText').dispatchEvent({type:'input'});
  assert(fresh.app.makePrompt().includes('Manually corrected resume')&&$('attachmentWarning').hidden,'Manual text overrides fallback');
  $('sample').click();
  $('validateJson').click();
  assert(!$('jsonChecks').hidden&&$('buildMessage').textContent==='Valid interview JSON.','Sample JSON validation');
  $('jsonInput').value='{';
  $('validateJson').click();
  assert($('jsonChecks').hidden&&$('buildMessage').textContent.includes('Invalid interview JSON'),'Invalid JSON feedback');
 });
 check('Builder navigation preserves notes, progress and reader settings',()=>{
  $('interviewNav').click();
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
  assert(app.state.activeCategory===app.ALL_QUESTIONS&&!app.state.readerMode&&$('tabs').hidden,'Category reset');
  assert($('questions').children.every(q=>!q.hidden),'All questions visible');
 });
 check('Rich-text JSON recovery preserves strings and escaping',()=>{
  const raw=JSON.stringify(app.sample,null,2).replace(/\n/g,'\\\n&#x20; ');
  assert(app.parse(raw).questions.length===app.sample.questions.length,'Copy artifacts');
  const literal={text:'&#x20; C:\\temp\\file\nnew line'};assert(app.readPastedJSON(JSON.stringify(literal)).text===literal.text,'Literal corruption');
 });
 check('Fenced legacy import tolerates missing assessments and ignores optional metadata safely',()=>{
  const legacy=clone(app.sample);
  delete legacy.candidate_briefing;
  delete legacy.profile_compatibility;
  legacy.overview_metadata={career_dates:'invalid'};
  legacy.questions[0].category='APIs';
  delete legacy.questions[0].topic;
  legacy.questions[1].topic='apis';
  delete legacy.questions[1].expected_answer;
  const data=app.parse('```json\n'+JSON.stringify(legacy)+'\n```');
  assert(data.candidate_briefing.not_provided&&data.profile_compatibility.score===null,'Legacy assessment fallback');
  assert(data.questions[0].topic===data.questions[1].topic&&data.questions[1].expected_answer.length===0,'Legacy question normalization');
  assert(data.import_warnings.some(w=>w.includes('metadata')),'Optional metadata warning');
 });
 check('Failed and canceled replacement imports preserve reviewed claims',()=>{
  const fresh=environment(undefined,()=>false),get=fresh.$;
  get('sample').click();
  get('build').click();
  const original=fresh.app.state.interview;
  const claim=get('claimReview').querySelector('.claim-card');
  const review=claim.querySelector('select');
  review.value='Clarified';
  review.dispatchEvent({type:'change'});
  get('jsonInput').value='{';
  get('build').click();
  assert(fresh.app.state.interview===original&&/Invalid JSON/.test(get('buildMessage').textContent),'Invalid replacement overwrote state');
  get('legacySample').click();
  get('build').click();
  assert(fresh.app.state.interview===original&&fresh.app.getVerificationReviews()[0].status==='Clarified','Canceled replacement overwrote state');
 });
 check('Print includes all questions and keeps session state private',()=>{
  const original=app.state.interview;
  const panels=$('overviewContent').querySelectorAll('.overview-disclosure');
  assert(panels.length===4&&panels.every(panel=>!panel.open),'Overview details start collapsed');
  assert(text($('candidateBriefing')).includes('Yeh fictional sample hai'),'Hinglish summary visible in the sample');
  panels[0].open=true;
  app.preparePrint('report');
  assert(panels.every(panel=>panel.open),'Print exposes the complete overview');
  assert($('printQuestions').querySelectorAll('.print-question').length===original.questions.length,'All questions printed');
  assert(!text($('printQuestions')).includes('Keep this note'),'Private notes printed');
  app.clearPrint();
  assert(panels[0].open&&panels.slice(1).every(panel=>!panel.open),'Print restores disclosure state');
  assert(app.state.interview===original&&$('printQuestions').children.length===0,'Print changed state');
 });
 check('Spoken phrases pause within a sentence and preserve technical lists',()=>{
  const question='If your FastAPI service slows down, how would you trace the bottleneck?';
  const groups=app.splitAtNaturalPauses([question]);
  assert(groups.length===2&&groups[0].endsWith(',')&&groups.join(' ')===question,'Natural boundary within a sentence');
  const list='If the stack uses Redis, Kafka, and PostgreSQL, what would you monitor first?';
  const parts=app.splitAtNaturalPauses([list,'Walk me through the trade-offs.']);
  assert(parts.length===3&&parts[0].includes('Redis, Kafka, and PostgreSQL'),'Technical list and curated boundary preserved');
 });
 check('File-picker clicks do not invoke the workspace navigation handler',()=>{
  const picker=$('resume');
  let canceled=false;
  const event={type:'click',target:picker,preventDefault(){canceled=true;}};
  for(let node=picker;node;node=node.parent)node.dispatchEvent(event);
  assert(!canceled,'Workspace navigation canceled the file dialog');
 });
 check('Live combines status and type filters with an imported All topic',()=>{
  const live=environment(),get=live.$,data=clone(live.app.sample);
  data.questions[0].topic='All';
  get('jsonInput').value=JSON.stringify(data);
  get('build').click();get('interviewNav').click();
  const cards=get('questions').children,category=get('tabs').children.find(tab=>tab.dataset.category==='All');
  assert(cards.length===data.questions.length&&category,'Live categories built');
  category.click();
  assert(!cards[0].hidden&&cards.slice(1).every(card=>card.hidden),'Synthetic and imported All topics collide');
  get('questionTypeFilter').value=data.questions[0].type;
  get('questionTypeFilter').dispatchEvent({type:'change'});
  get('questionStatusFilter').value='pending';
  get('questionStatusFilter').dispatchEvent({type:'change'});
  assert(!cards[0].hidden,'Matching question filtered out');
  cards[0].querySelectorAll('button')[0].click();
  assert(cards[0].hidden&&!get('noMatchingQuestions').hidden,'Asked question stayed in pending results');
  assert(get('progressLabel').textContent.includes('1 asked'),'Live progress did not update');
  get('resetQuestionFilters').click();
  assert(cards.every(card=>!card.hidden),'Reset filters did not restore all questions');
 });
 check('Live reading mode hides answers and preserves manual assessments',()=>{
  const live=environment(),get=live.$;
  get('sample').click();get('build').click();get('interviewNav').click();
  const card=get('questions').children[0],answer=card.querySelector('.private-answer');
  assert(answer&&!answer.open,'Expected answer visible by default');
  answer.open=true;
  get('focusMode').click();
  assert(!answer.open,'Focus mode left private answer open');
  answer.open=true;
  get('nextQ').click();
  assert(!answer.open,'Navigating to another question left private answer open');
  const review=card.querySelector('select'),note=card.querySelector('textarea');
  review.value='Correct';review.dispatchEvent({type:'change'});
  note.value='Explained the trade-off';note.dispatchEvent({type:'input'});
  get('overviewNav').click();get('interviewNav').click();
  assert(card.querySelector('select').value==='Correct'&&live.app.state.notes[0]==='Explained the trade-off','Question review lost on navigation');
  assert(text(get('sessionSummary')).includes('Correct 1'),'Manual assessment absent from session summary');
 });
 check('Timer starts by choice and clears with the session',()=>{
  const live=environment(),get=live.$;
  get('sample').click();get('build').click();get('interviewNav').click();
  assert(get('timerToggle').textContent==='Start timer'&&get('timerReset').disabled,'Timer started on import');
  try{
   get('timerToggle').click();
   assert(get('timerToggle').textContent==='Pause timer'&&!get('timerReset').disabled,'Timer did not start');
   get('timerToggle').click();
   assert(get('timerToggle').textContent!=='Pause timer','Timer did not pause');
   get('timerToggle').click();
   get('reset').click();
   assert(get('timerToggle').textContent==='Start timer'&&get('timerReset').disabled,'Session reset left timer active');
  }finally{
   get('timerReset').click();
  }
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
