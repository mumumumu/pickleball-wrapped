const fmtCache={};
const local=(iso,tz)=>{
  const f=fmtCache[tz]||(fmtCache[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}));
  const p={};for(const x of f.formatToParts(new Date(iso)))p[x.type]=x.value;
  const y=+p.year,m=+p.month,d=+p.day,h=+p.hour%24,day=Date.UTC(y,m-1,d)/864e5;
  return {y,m,d,h,day,minuteOfDay:h*60+ +p.minute,daysAfterMonday:(day+3)%7,weekNumber:Math.floor((day+3)/7),key:`${y}-${m}-${d}`};
};
const firstAndInitial=n=>{const w=String(n).trim().split(/\s+/);if(w.length<2||/^[A-Z]\.$/.test(w[w.length-1]))return w.join(' ');return `${w[0]} ${w[1][0].toUpperCase()}.`};

const group=(items,key)=>{const m=new Map();for(const x of items){const k=key(x);if(m.has(k))m.get(k).push(x);else m.set(k,[x])}return m};
const counted=(items,key)=>[...group(items,key).values()].map(a=>[a[0],a.length]).sort((a,b)=>b[1]-a[1]);
const tally=(items,key)=>counted(items,key).map(([x,n])=>[key(x),n]);
const yearsOf=events=>[...new Set(events.map(e=>e.when.y))].sort((a,b)=>b-a);
function longestRun(sorted){
  let best=[sorted[0],sorted[0]],start=sorted[0];
  for(let i=1;i<sorted.length;i++){if(sorted[i]!==sorted[i-1]+1)start=sorted[i];if(sorted[i]-start>best[1]-best[0])best=[start,sorted[i]]}
  return best;
}
const roster=(events,peopleIn)=>[...group(events.flatMap(e=>peopleIn(e).map(p=>({p,e}))),x=>x.p.id).values()]
  .map(a=>({name:a[0].p.name,n:a.length,first:a[0].e.when,series:a.some(x=>x.p.role==='series')}))
  .sort((a,b)=>b.n-a.n||a.name.localeCompare(b.name));

const LEVELS=[
 [/intro|clinic|101/i,'First clinic'],
 [/(?<!advanced\s)beginner/i,'Beginner'],
 [/advanced\s+beginner/i,'Advanced Beginner'],
 [/low(er)?[\s-]+intermediate/i,'Low Intermediate'],
 [/(?<!(low|lower|high|upper)[\s-]+)intermediate/i,'Intermediate'],
 [/(high|upper)[\s-]+intermediate/i,'High Intermediate'],
 [/advanced(?!\s+beginner)/i,'Advanced'],
 [/\b([2-5]\.[05])\b/,null],
 [/league|ladder/i,'League']
];
const GOAL_PHRASE=/\b(?:(?:road|path|journey|bridge)\s+to|towards?|prep(?:aring)?\s+for)\b.*$/i;
const levelsOf=name=>{const n=name.replace(GOAL_PHRASE,'');return LEVELS.flatMap(([re,label])=>{const m=n.match(re);return m?[label||m[1]+' level']:[]})};

const TYPES=[['OPEN_PLAY','Open play'],['LEAGUE_NIGHT','League'],['ADULT_CLASS','Clinics'],['PRIVATE','Private courts'],['BOOKING','Private courts'],['TOURNAMENT','Tournaments']];
const typeOf=kind=>(TYPES.find(([k])=>kind===k)||[,'Other'])[1];

function holidays(y){
  const nth=(m,dow,n)=>{const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();return 1+((dow-first+7)%7)+7*(n-1)};
  const last=(m,dow)=>{const end=new Date(Date.UTC(y,m,0)),d=end.getUTCDate();return d-((end.getUTCDay()-dow+7)%7)};
  const tg=nth(11,4,4);
  return new Map([[[1,1],"New Year's Day"],[[1,nth(1,1,3)],'MLK Day'],[[2,14],"Valentine's Day"],[[2,nth(2,1,3)],"Presidents' Day"],
    [[3,17],"St. Patrick's Day"],[[5,last(5,1)],'Memorial Day'],[[6,19],'Juneteenth'],[[7,4],'the Fourth of July'],[[9,nth(9,1,1)],'Labor Day'],
    [[10,31],'Halloween'],[[11,11],'Veterans Day'],[[11,tg],'Thanksgiving'],[[11,tg+1],'Black Friday'],[[12,24],'Christmas Eve'],
    [[12,25],'Christmas'],[[12,31],"New Year's Eve"]].map(([[m,d],name])=>[`${y}-${m}-${d}`,name]));
}
const MILESTONES={sessions:[10,25,50,100,200,300,500],hours:[10,25,50,100,250,500],faces:[25,50,100,250,500,1000]};
function roundNumber(ev,kind,step){
  let total=0,hit=null;const marks=MILESTONES[kind];
  for(const e of ev){const before=total;total+=step(e);const m=marks.filter(x=>before<x&&total>=x).pop();if(m)hit={n:m,e}}
  return hit;
}
function firstToReach(ev,step,value){let total=0;for(const e of ev){total+=step(e);if(total>=value)return e}return null}
const nb=s=>s.replace(/ /g,'\u00a0');
const ord=n=>n+(n%100>10&&n%100<14?'th':{1:'st',2:'nd',3:'rd'}[n%10]||'th');
function milestonesOf(ev){
  const out=[],add=(e,label,rank)=>e&&out.push({e,label,rank});
  const firstOf=re=>ev.find(e=>re.test(e.kind));
  add(firstOf(/ADULT_CLASS/),'First clinic',2);
  add(firstOf(/LEAGUE_NIGHT/),'First league night',3.3);
  add(ev.find(e=>e.booking),'First private court',2);
  const perDay=new Map();add(ev.find(e=>{const k=e.when.key;perDay.set(k,(perDay.get(k)||0)+1);return perDay.get(k)===2}),'First doubleheader',2);
  add(firstToReach(ev,e=>e.hrs,24),"First 24 hours on court (a full day's worth)",3);
  add(firstToReach(ev,e=>e.hrs,168),"First 168 hours on court (a full week's worth)",5);
  const sess=roundNumber(ev,'sessions',()=>1);sess&&add(sess.e,`${ord(sess.n)} session`,4);
  const hrs=roundNumber(ev,'hours',e=>e.hrs);hrs&&add(hrs.e,`${ord(hrs.n)} hour on court`,3.2);
  const met=new Set(),firstMet=[];
  for(const e of ev)for(const p of e.others)if(!met.has(p.id)){met.add(p.id);firstMet.push([p.name,e])}
  const faces=MILESTONES.faces.filter(x=>x<=firstMet.length).pop();faces&&add(firstMet[faces-1][1],`${ord(faces)} new face (${nb(firstMet[faces-1][0])})`,3.1);
  const together=new Map();let tenth;
  for(const e of ev)for(const p of e.others){const k=(together.get(p.id)||0)+1;together.set(p.id,k);if(k===10&&!tenth)tenth={e,p}}
  tenth&&add(tenth.e,`10th session with ${nb(tenth.p.name)}`,4);
  const clubs=new Set();for(const e of ev){if(!clubs.has(e.club)&&clubs.size)add(e,`First session at ${e.club}`,2.5);clubs.add(e.club)}
  return out;
}
function bookends(ev){
  if(ev.length<2)return [];
  const first=ev[0],last=ev[ev.length-1];
  const mid=milestonesOf(ev).filter(m=>m.e!==first&&m.e!==last).sort((a,b)=>b.rank-a.rank||a.e.t-b.e.t).slice(0,3).sort((a,b)=>a.e.t-b.e.t);
  return [{e:first,label:'First session'},...mid,{e:last,label:new Date(last.t).getFullYear()<new Date().getFullYear()?'Last session':'Latest session'}];
}
function persona({n,types,wkend,mornings:early,evening}){
  const share=t=>(types.find(x=>x.type===t)||{n:0}).n/n;
  if(share('League')>=.3)return ['League Regular',`${Math.round(share('League')*100)}% of your sessions were league nights. You like it when it counts.`];
  if(share('Clinics')>=.3)return ['Student of the Game',`${Math.round(share('Clinics')*100)}% of your sessions were clinics. Always taking notes.`];
  if(early/n>=.5)return ['Dawn Patrol',`${Math.round(early/n*100)}% of your sessions started before 10 AM. First ball on court.`];
  if(evening/n>=.5)return ['Night Owl',`${Math.round(evening/n*100)}% of your sessions started at 5 PM or later. Work ends, game starts.`];
  if(wkend/n>=.6)return ['Weekend Warrior',`${Math.round(wkend/n*100)}% of your sessions were on a weekend. Brunch can wait.`];
  if(early/n>=.2&&evening/n>=.2)return ['Round-the-Clock',`${early} sessions before 10 AM and ${evening} at 5 PM or later. If there's a court, you're there.`];
  return ['All-Rounder','Any day, any time, any kind of session.'];
}

class BadFile extends Error{}

function session(e,club){
  const t=Date.parse(e.start),hrs=Math.max(0,(Date.parse(e.end)-t)/36e5);
  if(Number.isNaN(hrs))throw new RangeError('no start or end time');
  const players=e.players.map(p=>({id:club+'|'+p.id,name:firstAndInitial(p.name),role:p.role}));
  const kind=e.kind||'',booking=/PRIVATE|BOOKING/.test(kind),name=booking?'Court booking':e.name||'';
  return {club,name,kind,booking,location:(e.location||'').replace(/,\s*[A-Z]{2}$/,''),t,hrs,when:local(e.start,e.tz),
    coaches:players.filter(p=>p.role==='coach'),others:players.filter(p=>p.role!=='coach')};
}
function readExport(obj){
  if(!obj||!Array.isArray(obj.events)||!String(obj.format||'').startsWith('podplay-wrapped'))throw new BadFile("That file doesn't look like a podplay-history file from the bookmark.");
  if(!obj.events.length)throw new BadFile('That file has no past sessions in it.');
  let events;
  const venue=String(obj.venue||'PodPlay');
  try{events=obj.events.map(e=>session(e,venue)).sort((a,b)=>a.t-b.t)}
  catch(e){throw new BadFile("That file has a session this page can't read.")}
  return {venue,key:String(obj.club||venue),you:String(obj.you||'You').split(/\s+/)[0],events,years:yearsOf(events)};
}
function combine(parts){
  const events=parts.flatMap(p=>p.events).sort((a,b)=>a.t-b.t);
  return {you:parts[0].you,events,years:yearsOf(events)};
}

const NEW_YEAR_MONTHS=2,SESSIONS_TO_OPEN_ON=10;
function defaultYear(file,now=new Date()){
  const [newest,prev]=file.years;
  const barelyStarted=newest===now.getFullYear()&&now.getMonth()<NEW_YEAR_MONTHS&&file.events.filter(e=>e.when.y===newest).length<SESSIONS_TO_OPEN_ON;
  return prev&&barelyStarted?prev:newest;
}

function compute(file,year,club){
  const ev=file.events.filter(e=>e.when.y===year&&(!club||e.club===club)),n=ev.length,first=ev[0],last=ev[n-1];
  const clubs=tally(ev,e=>e.club),multi=clubs.length>1;
  const venue=!multi?clubs[0][0]:clubs.length===2?`${clubs[0][0]} + ${clubs[1][0]}`:`${clubs[0][0]} + ${clubs.length-1} more`;

  const weeks=[...new Set(ev.map(e=>e.when.weekNumber))].sort((a,b)=>a-b),best=longestRun(weeks);

  const months=[];for(let m=first.when.m;m<=last.when.m;m++)months.push([m,ev.filter(e=>e.when.m===m).length]);
  const byDow=Array.from({length:7},(_,i)=>ev.filter(e=>e.when.daysAfterMonday===i).length),dowMax=Math.max(...byDow);
  const perDay=[...group(ev,e=>e.when.key).values()];

  const levels=[...group(ev.flatMap(e=>levelsOf(e.name).map(label=>({label,e}))),x=>x.label)]
    .map(([label,a])=>({label,firstSession:a[0].e,n:a.length}));
  const levelsReachedAfterOpening=levels.filter(v=>v.firstSession!==first);
  const priv=ev.filter(e=>e.booking);
  const biggest=ev.reduce((a,e)=>e.others.length>a.others.length?e:a);

  const s={venue,club:club||'',clubs,multi,you:file.you,sample:file.sample,total:file.events.length,year,n,first,last,
    hours:Math.round(ev.reduce((a,e)=>a+e.hrs,0)),days:perDay.length,
    weeks,best,streak:best[1]-best[0]+1,span:weeks[weeks.length-1]-weeks[0]+1,
    months,topMonth:months.reduce((a,x)=>x[1]>a[1]?x:a),noMonthOff:months.every(([,c])=>c),
    byDow,topDays:byDow.flatMap((c,i)=>c===dowMax?[i]:[]),wkend:byDow[5]+byDow[6],
    starts:tally(ev,e=>e.when.minuteOfDay),earliest:ev.reduce((a,e)=>e.when.minuteOfDay<a.when.minuteOfDay?e:a),latest:ev.reduce((a,e)=>e.when.minuteOfDay>a.when.minuteOfDay?e:a),
    early:ev.filter(e=>e.when.h<9).length,evening:ev.filter(e=>e.when.h>=17).length,
    locs:counted(ev.filter(e=>e.location),e=>e.club+'\n'+e.location).map(([e,c])=>[e.location,c,multi?e.club:'']),
    levels:levelsReachedAfterOpening,
    people:roster(ev,e=>e.others),coaches:roster(ev,e=>e.coaches),
    privN:priv.length,crew:roster(priv,e=>e.others),
    types:[...group(ev,e=>typeOf(e.kind))].map(([type,a])=>({type,n:a.length,names:tally(a,e=>e.name)})).sort((a,b)=>b.n-a.n),
    biggest,doubles:perDay.filter(a=>a.length>1).map(a=>a[0].when),
    usual:tally(ev,e=>Math.round(e.hrs*2)/2)[0],
    ...littleThings(ev)};
  return {...s,persona:persona(s)};
}
function littleThings(ev){
  const n=ev.length,days=[...new Set(ev.map(e=>e.when.day))].sort((a,b)=>a-b),byDay=new Map(ev.map(e=>[e.when.day,e.when]));
  const run=longestRun(days);
  const slots=counted(ev,e=>[e.when.daysAfterMonday,e.when.minuteOfDay,e.location,e.club].join('|'))
    .map(([e,n])=>({dow:e.when.daysAfterMonday,min:e.when.minuteOfDay,location:e.location,club:e.club,n}));
  const hol=holidays(ev[0].when.y),seenHol=new Map();for(const e of ev)if(hol.has(e.when.key)&&!seenHol.has(e.when.key))seenHol.set(e.when.key,{name:hol.get(e.when.key),when:e.when});
  const first=ev[0].when.m,last=ev[n-1].when.m,dayOneCrew=[];
  if(last-first>=3){
    const early=new Map();for(const e of ev)if(e.when.m<=first+1)for(const p of e.others)if(!early.has(p.id))early.set(p.id,p.name);
    const late=new Set(ev.filter(e=>e.when.m===last).flatMap(e=>e.others.map(p=>p.id)));
    for(const [id,name] of early)if(late.has(id))dayOneCrew.push(name);
  }
  return {
    daysInRow:{n:run[1]-run[0]+1,from:byDay.get(run[0]),to:byDay.get(run[1])},
    slots:slots.filter(x=>x.n>=3&&x.n===slots[0].n),
    holidays:[...seenHol.values()],
    milestones:bookends(ev),
    dayOneCrew,mornings:ev.filter(e=>e.when.h<10).length};
}
