const fmtCache={};
const local=(iso,tz)=>{
  const f=fmtCache[tz]||(fmtCache[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}));
  const p={};for(const x of f.formatToParts(new Date(iso)))p[x.type]=x.value;
  const y=+p.year,m=+p.month,d=+p.day,h=+p.hour%24,day=Date.UTC(y,m-1,d)/864e5;
  return {y,m,d,h,minuteOfDay:h*60+ +p.minute,daysAfterMonday:(day+3)%7,weekNumber:Math.floor((day+3)/7),key:`${y}-${m}-${d}`};
};
const firstAndInitial=n=>{const w=String(n).trim().split(/\s+/);if(w.length<2||/^[A-Z]\.$/.test(w[w.length-1]))return w.join(' ');return `${w[0]} ${w[1][0].toUpperCase()}.`};

const group=(items,key)=>{const m=new Map();for(const x of items){const k=key(x);if(m.has(k))m.get(k).push(x);else m.set(k,[x])}return m};
const tally=(items,key)=>[...group(items,key)].map(([k,a])=>[k,a.length]).sort((a,b)=>b[1]-a[1]);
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
// "Road to Intermediate", "Path to 3.5" or "Prep for Advanced" name a goal, not the level being played.
const GOAL=/\b(?:(?:road|path|journey|bridge)\s+to|towards?|prep(?:aring)?\s+for)\b.*$/i;
const levelsOf=name=>{const n=name.replace(GOAL,'');return LEVELS.flatMap(([re,label])=>{const m=n.match(re);return m?[label||m[1]+' level']:[]})};

// PodPlay's session types, as the page names them. Anything else counts as "Other".
const TYPES=[['OPEN_PLAY','Open play'],['LEAGUE_NIGHT','League'],['ADULT_CLASS','Clinics'],['PRIVATE','Court bookings'],['BOOKING','Court bookings'],['TOURNAMENT','Tournaments']];
const typeOf=kind=>(TYPES.find(([k])=>kind===k)||[,'Other'])[1];

class BadFile extends Error{}

function session(e,club){
  const t=Date.parse(e.start),hrs=Math.max(0,(Date.parse(e.end)-t)/36e5);
  if(Number.isNaN(hrs))throw new RangeError('no start or end time');
  const players=e.players.map(p=>({id:club+'|'+p.id,name:firstAndInitial(p.name),role:p.role}));
  const kind=e.kind||'',name=/PRIVATE|BOOKING/.test(kind)?'Court booking':e.name||'';
  return {club,name,kind,location:(e.location||'').replace(/,\s*[A-Z]{2}$/,''),t,hrs,when:local(e.start,e.tz),
    coaches:players.filter(p=>p.role==='coach'),others:players.filter(p=>p.role!=='coach')};
}
function readExport(obj){
  if(!obj||!Array.isArray(obj.events)||!String(obj.format||'').startsWith('podplay-wrapped'))throw new BadFile("That file doesn't look like a podplay-history file from the bookmark.");
  if(!obj.events.length)throw new BadFile('That file has no past sessions in it.');
  let events;
  const venue=String(obj.venue||'PodPlay');
  try{events=obj.events.map(e=>session(e,venue)).sort((a,b)=>a.t-b.t)}
  catch(e){throw new BadFile("That file has a session this page can't read.")}
  return {venue,key:String(obj.club||venue),you:String(obj.you||'You').split(/\s+/)[0],events,
    years:[...new Set(events.map(e=>e.when.y))].sort((a,b)=>b-a)};
}
// Several clubs' exports as one. PodPlay gives each club its own accounts, so the
// same person has a different id at each club and is counted once per club.
function combine(parts){
  const events=parts.flatMap(p=>p.events).sort((a,b)=>a.t-b.t);
  return {venue:parts.map(p=>p.venue).join(' + '),clubs:parts.map(p=>p.venue),you:parts[0].you,events,
    years:[...new Set(events.map(e=>e.when.y))].sort((a,b)=>b-a)};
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

  const weeks=[...new Set(ev.map(e=>e.when.weekNumber))].sort((a,b)=>a-b);
  let best=[weeks[0],weeks[0]],run=weeks[0];
  for(let i=1;i<weeks.length;i++){if(weeks[i]!==weeks[i-1]+1)run=weeks[i];if(weeks[i]-run>best[1]-best[0])best=[run,weeks[i]]}

  const months=[];for(let m=first.when.m;m<=last.when.m;m++)months.push([m,ev.filter(e=>e.when.m===m).length]);
  const byDow=Array.from({length:7},(_,i)=>ev.filter(e=>e.when.daysAfterMonday===i).length),dowMax=Math.max(...byDow);
  const perDay=[...group(ev,e=>e.when.key).values()];

  const levels=[...group(ev.flatMap(e=>levelsOf(e.name).map(label=>({label,e}))),x=>x.label)]
    .map(([label,a])=>({label,firstSession:a[0].e,n:a.length}));
  const levelsReachedAfterOpening=levels.filter(v=>v.firstSession!==first);
  const priv=ev.filter(e=>/PRIVATE|BOOKING/.test(e.kind));
  const biggest=ev.reduce((a,e)=>e.others.length>a.others.length?e:a);

  return {venue,club:club||'',clubs,multi,you:file.you,sample:file.sample,total:file.events.length,year,n,first,last,
    hours:Math.round(ev.reduce((a,e)=>a+e.hrs,0)),days:perDay.length,
    weeks,best,streak:best[1]-best[0]+1,span:weeks[weeks.length-1]-weeks[0]+1,
    months,topMonth:months.reduce((a,x)=>x[1]>a[1]?x:a),
    byDow,topDays:byDow.flatMap((c,i)=>c===dowMax?[i]:[]),wkend:byDow[5]+byDow[6],
    starts:tally(ev,e=>e.when.minuteOfDay),earliest:ev.reduce((a,e)=>e.when.minuteOfDay<a.when.minuteOfDay?e:a),
    early:ev.filter(e=>e.when.h<9).length,evening:ev.filter(e=>e.when.h>=17).length,
    locs:tally(ev.filter(e=>e.location),e=>multi?e.club+'\n'+e.location:e.location).map(([k,c])=>{const [club,name]=multi?k.split('\n'):['',k];return [name,c,club]}),
    levels:levelsReachedAfterOpening,
    people:roster(ev,e=>e.others),coaches:roster(ev,e=>e.coaches),
    privN:priv.length,crew:roster(priv,e=>e.others),
    types:[...group(ev,e=>typeOf(e.kind))].map(([type,a])=>({type,n:a.length,names:tally(a,e=>e.name)})).sort((a,b)=>b.n-a.n),
    biggest,doubles:perDay.filter(a=>a.length>1).map(a=>a[0].when),
    usual:tally(ev,e=>Math.round(e.hrs*2)/2)[0]};
}
