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
 function environment(Recognition,approve=()=>true,localStorage){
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
  const window={SpeechRecognition:Recognition,localStorage,scrollTo(){},addEventListener(type,fn){events[type]=fn;},print(){}};
  const expose=source+`
return {parse,parseCandidateBriefing,parseCompatibility,readPastedJSON,defaultPrompt,sample,makePrompt,showPage,preparePrint,clearPrint,ALL_QUESTIONS,careerPeriod,getVerificationReviews,splitAtNaturalPauses,buildInterview,queueSessionSave,saveLocalSession,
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
 check('45/60/90/120-minute samples open Overview',()=>{
  assert($('overviewNav').disabled&&$('interviewNav').disabled,'Review and Live disabled before import');
  for(const duration of [45,60,90,120]){
   app.setDuration(duration);
   $('sample').click();
   assert(app.state.interview.duration_minutes===duration,'Duration');
   assert(app.state.interview.questions.filter(q=>q.follow_up_segments.length).length===2,'Sample follow-up count');
  }
  assert(document.body.dataset.view==='overview'&&!$('overview').hidden&&$('live').hidden&&$('context').hidden,'Build navigation: '+$('buildMessage').textContent);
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
  const steps=$('overviewContent').querySelectorAll('.career-step');
  const details=$('overviewContent').querySelector('.career-selected').children;
  assert(steps.length===details.length&&details.filter(item=>!item.hidden).length===1,'Timeline shows only one detail');
  steps[1].dispatchEvent({type:'pointerenter',pointerType:'mouse'});
  assert(details[0].hidden&&!details[1].hidden,'Hover switches detail');
  steps.at(-1).click();
  assert(!details.at(-1).hidden&&details[1].hidden,'Tap switches detail');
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
  assert(fresh.app.state.focus.includes('API design'),'Relevant JD focus selected');
  $('clearFocus').click();
  $('jd').value+=' Use distributed architecture.';
  $('jd').dispatchEvent({type:'input'});
  assert(!fresh.app.state.focus.length&&fresh.app.state.focusCustomized,'Cleared focus persists after JD edits');
  const gcp=$('preferredTopics').querySelectorAll('button').find(button=>button.dataset.value.includes('GCP'));
  $('preferredTopics').dispatchEvent({type:'click',target:gcp});
  const pro=$('difficulty').querySelectorAll('button').find(button=>button.dataset.value==='Pro');
  $('difficulty').dispatchEvent({type:'click',target:pro});
  assert(gcp.getAttribute('aria-pressed')==='true'&&fresh.app.makePrompt().includes('Difficulty: Pro'),'Temporary preferences reach prompt');
  assert(fresh.app.makePrompt().includes('If GCP is not evidenced in the resume, ask no GCP questions.'),'Resume evidence gate');
  const jd='  Senior Backend Engineer\r\nBuild APIs.  ';
  $('jd').dispatchEvent({type:'paste',clipboardData:{getData:()=>jd}});
  assert(fresh.app.makePrompt().includes(jd),'Pasted JD remains verbatim');
  let prevented=false;
  $('resumeDrop').dispatchEvent({type:'drop',dataTransfer:{files:[{name:'resume.doc',size:120,type:'application/msword'}]},preventDefault(){prevented=true;}});
  assert(prevented&&$('resumeHint').textContent.includes('Legacy DOC'),'Legacy file fallback is disclosed');
  assert(!$('copyPrompt').disabled&&fresh.app.makePrompt().includes('Attach this original file'),'Attachment fallback enables prompt');
  $('resumeText').value='Manually corrected resume';
  $('resumeText').dispatchEvent({type:'input'});
  assert(fresh.app.makePrompt().includes('Manually corrected resume')&&$('attachmentWarning').hidden,'Manual text overrides fallback');
  $('jsonInput').dispatchEvent({type:'paste',clipboardData:{getData:()=>JSON.stringify(fresh.app.sample)}});
  assert(fresh.document.body.dataset.view==='overview','Paste imports directly');
  $('jsonInput').dispatchEvent({type:'paste',clipboardData:{getData:()=>'{'}});
  assert($('buildMessage').textContent.includes('Invalid JSON'),'Invalid JSON feedback');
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
  const original=fresh.app.state.interview;
  const claim=get('claimReview').querySelector('.claim-card');
  const review=claim.querySelector('select');
  review.value='Clarified';
  review.dispatchEvent({type:'change'});
  get('jsonInput').value='{';
  fresh.app.buildInterview();
  assert(fresh.app.state.interview===original&&/Invalid JSON/.test(get('buildMessage').textContent),'Invalid replacement overwrote state');
  get('legacySample').click();
  assert(fresh.app.state.interview===original&&fresh.app.getVerificationReviews()[0].status==='Clarified','Canceled replacement overwrote state');
 });
 check('Candidate overview uses one detail panel and keeps interview analytics out',()=>{
  const overview=$('overviewContent');
  const tabs=overview.querySelectorAll('.profile-tab'),panels=overview.querySelectorAll('.profile-pane');
  assert(tabs.length===8&&panels.filter(panel=>!panel.hidden).length===1,'Eight cards share one visible section');
  tabs[2].click();
  assert(!panels[2].hidden&&panels[0].hidden&&tabs[2].getAttribute('aria-selected')==='true','Claims replaces summary in the same panel');
  assert($('claimedItems').querySelectorAll('li').length===app.sample.candidate_briefing.claimed_items.length,'Claim inventory rendered as bullets');
  tabs[3].dispatchEvent({type:'focus'});
  assert(!panels[3].hidden&&panels[2].hidden,'Keyboard focus switches sections');
  const levels=$('claimReview').querySelector('.claim-levels');
  levels.children[2].click();
  const visible=$('claimReview').querySelectorAll('.claim-card').filter(card=>!card.hidden);
  assert(visible.length===1&&text(visible[0]).includes('Needs clarification'),'Medium level filters claims');
  assert(text(overview).includes('Date coverage')&&!text(overview).includes('Time allocation'),'Candidate analytics only');
  tabs[6].click();
  assert(panels[3].hidden&&!panels[6].hidden&&panels[6].querySelector('.snapshot-chart'),'Evidence graph appears in the shared detail area');
 });
 check('Print includes all questions and keeps session state private',()=>{
  const original=app.state.interview;
  const panels=$('overviewContent').querySelectorAll('.profile-pane');
  const before=panels.map(panel=>panel.hidden);
  assert(text($('candidateBriefing')).includes('Yeh fictional sample hai'),'Hinglish summary visible in the sample');
  app.preparePrint('report');
  assert($('printQuestions').querySelectorAll('.print-question').length===original.questions.length,'All questions printed');
  assert(!text($('printQuestions')).includes('Keep this note'),'Private notes printed');
  app.clearPrint();
  assert(panels.every((panel,i)=>panel.hidden===before[i]),'Print preserves selected section');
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
  live.app.buildInterview();get('interviewNav').click();get('listMode').click();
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
 check('Live dashboard shows the candidate, reserve pool and progress together',()=>{
  const live=environment(),get=live.$,data=clone(live.app.sample);
  data.duration_minutes=120;
  data.core_question_count=2;
  data.questions.forEach(q=>q.topic='API Design');
  get('jsonInput').dispatchEvent({type:'paste',clipboardData:{getData:()=>JSON.stringify(data)}});
  get('interviewNav').click();
  assert(get('workspaceTitle').textContent.includes(data.candidate_name),'Candidate appears in navbar');
  assert(get('poolLabel').textContent.includes('120 min session · 2 core + 4 reserve'),'Core and reserve counts');
  assert(!get('readerNav').hidden,'Default live view keeps one question in view');
  get('listMode').click();
  get('questionPoolFilter').value='reserve';
  get('questionPoolFilter').dispatchEvent({type:'change'});
  const visible=get('questions').children.filter(card=>!card.hidden);
  assert(visible.length===4&&visible.every(card=>card.querySelector('.reserve-tag')),'Reserve filter');
  visible[0].querySelector('button').click();
  assert(get('liveProgressRing').textContent==='17%'&&get('topicProgressLabel').textContent.includes('1 asked'),'Progress updated in dashboard');
 });
 check('Category pie and question pagination track asked questions',()=>{
  const live=environment(),get=live.$,data=clone(live.app.sample);
  data.questions[0].topic='Python';
  data.questions[1].topic='Python';
  get('jsonInput').dispatchEvent({type:'paste',clipboardData:{getData:()=>JSON.stringify(data)}});
  get('interviewNav').click();
  assert(get('categoryChartPanel').hidden,'Chart panel starts closed');
  get('categoryChart').dispatchEvent({type:'pointerenter',pointerType:'mouse'});
  assert(!get('categoryChartPanel').hidden,'Pie expands on hover');
  get('categoryPieLegend').querySelectorAll('button').find(button=>button.dataset.category==='Python').click();
  const pages=get('questionPages').children;
  assert(pages.length===3&&get('prevQ').disabled,'Category pagination starts at first question');
  get('questions').children[0].querySelector('button').click();
  assert(pages[0].textContent==='1 ✓'&&pages[1].textContent==='2','Only asked pages are checked');
  assert(get('tabs').querySelectorAll('button').find(button=>button.dataset.category==='Python').textContent.includes('1/3 asked'),'Pill shows category progress');
  get('nextQ').click();
  assert(pages[1].getAttribute('aria-current')==='step','Next advances within category');
  get('prevQ').click();
  assert(pages[0].getAttribute('aria-current')==='step','Previous returns to prior question');
  pages[2].click();
  assert(get('nextQ').disabled&&pages[2].getAttribute('aria-current')==='step','Direct jump to final question');
 });
 check('Live reading mode hides answers and preserves manual assessments',()=>{
  const live=environment(),get=live.$;
  get('sample').click();get('interviewNav').click();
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
 check('Live dashboard replaces timer controls with category progress',()=>{
  const live=environment(),get=live.$;
  get('sample').click();get('interviewNav').click();
  assert(!get('timerToggle')&&!get('timerDisplay'),'Timer controls remain visible');
  assert(get('tabs').parentElement.parentElement.classList.contains('live-dashboard'),'Categories are outside the compact dashboard');
  const category=get('tabs').children[1],topic=category.dataset.category;
  category.click();
  const visible=get('questions').children.filter(question=>!question.hidden);
  assert(visible.length===1&&visible[0].dataset.topic===topic,'Selected category does not lead directly to its first question');
  visible[0].querySelector('button').click();
  assert(category.textContent.includes('1/')&&category.textContent.includes('asked'),'Category pill did not update after asking a question');
 });
 check('Local session restores Builder, Live and shared verification state',()=>{
  const values=new Map();
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)};
  const first=environment(undefined,()=>true,storage),get=first.$;
  get('jd').value='Backend architecture';
  get('jd').dispatchEvent({type:'input'});
  const durationButton=get('duration').querySelectorAll('button').find(button=>button.dataset.value==='90');
  get('duration').dispatchEvent({type:'click',target:durationButton});
  get('sample').click();
  get('workspaceTheme').click();
  get('interviewNav').click();
  const question=get('questions').children[0],note=question.querySelector('textarea');
  note.value='Retain this answer';
  note.dispatchEvent({type:'input'});
  question.querySelector('button').click();
  get('nextQ').click();
  get('liveVerificationTab').click();
  const claim=get('liveClaimReview').querySelector('.claim-card');
  const review=claim.querySelector('select');
  review.value='Clarified';
  review.dispatchEvent({type:'change'});
  const claimNote=claim.querySelector('textarea');
  claimNote.value='Confirmed during the call';
  claimNote.dispatchEvent({type:'input'});
  assert(get('claimReview').querySelector('.claim-card').querySelector('textarea').value===claimNote.value,'Overview and Live share verification notes');
  first.app.queueSessionSave();
  first.app.saveLocalSession();
  const second=environment(undefined,()=>true,storage),restored=second.$;
  assert(second.document.body.dataset.view==='interview'&&!restored('liveVerification').hidden,'Returns to the active workspace and tab');
  assert(second.app.state.interview.duration_minutes===90&&restored('jd').value==='Backend architecture','Builder inputs and duration restored');
  assert(second.app.state.statuses[0]==='asked'&&restored('questions').children[0].querySelector('textarea').value==='Retain this answer','Status and answer restored');
  assert(second.app.getVerificationReviews()[0].notes===claimNote.value,'Verification notes restored');
  assert(restored('workspaceTheme').getAttribute('aria-label')==='Switch to light theme','Theme restored');
  restored('reset').click();
  const cleared=environment(undefined,()=>true,storage);
  assert(!cleared.app.state.interview&&cleared.$('jd').value===''&&cleared.$('interviewNav').disabled,'New Interview clears saved data');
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
