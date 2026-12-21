const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DOWF=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const md=l=>`${MON[l.m-1]} ${l.d}`;
const fromWk=w=>{const dt=new Date((w*7-3)*864e5);return `${MON[dt.getUTCMonth()]} ${dt.getUTCDate()}`};
const clock=min=>{const h=Math.floor(min/60),mi=min%60;return `${h%12||12}${mi?':'+String(mi).padStart(2,'0'):''} ${h<12?'AM':'PM'}`};
const dateRange=(a,b)=>a.key===b.key?`on ${md(a)}`:`${md(a)} to ${md(b)}`;
const word=(n,w,ws)=>n===1?w:(ws||w+'s');
const plural=(n,w,ws)=>`${n} ${word(n,w,ws)}`;

const tiles=rows=>rows.filter(Boolean).map(([b,h,p])=>`<div><div class="big">${esc(b)}</div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join('');
// A session's name as shown. Private courts have no name worth showing (PodPlay names them after the booker).
const sessionName=(e,fallback='')=>e.booking?'a private court session':e.name||fallback;
const cap=x=>x.replace(/^./,c=>c.toUpperCase());
const YOU={i:'you',my:'your'},ME={i:'I',my:'my'};
const headline=(s,{i,my})=>[
  [s.days,`${word(s.days,'day')} ${i} played`],
  [s.people.length,`${word(s.people.length,'player')} ${i} shared a session with`],
  s.streak>1?[s.streak,`weeks in a row, ${my} best streak`]:[s.weeks.length,`${word(s.weeks.length,'week')} on court`]
];
const byline=s=>`${s.venue} · ${s.you}'s ${s.year}`;
const slotName=x=>`${DOWF[x.dow]}s, ${clock(x.min)}`;
function littleTiles(s){
  const {slots,daysInRow:r,holidays:hol,dayOneCrew:crew}=s,[top,tie]=slots,from=MONTH[s.first.when.m-1],to=MONTH[s.last.when.m-1],out=[['Your pickleball persona',...s.persona]];
  if(top)out.push(['Your standing date',slotName(top),`${top.location?`At ${top.location}${s.multi?` (${top.club})`:''}, `:''}${plural(top.n,'time')}.`
    +(tie?` Tied with ${slotName(tie)}${tie.location?` at ${tie.location}`:''}.`:'')]);
  if(r.n>=3)out.push(['Most days in a row',`${r.n} days`,`${md(r.from)} to ${md(r.to)}.`]);
  if(hol.length)out.push(['Holiday hero',hol.length===1?hol[0].name.replace(/^the /,'').replace(/^./,c=>c.toUpperCase()):plural(hol.length,'holiday'),
    `You played on ${andList(hol.map(h=>h.name))}.`]);
  if(s.noMonthOff&&s.months.length>=4)out.push(['No month off',`${s.months.length} months`,`You played every month from ${from} to ${to}.`]);
  if(crew.length)out.push(['Your day-one crew',(crew.length>3?`${crew.slice(0,3).join(', ')} and ${crew.length-3} more`:andList(crew)),
    `Played with you in ${from} and still there in ${to}.`,'names']);
  return out;
}
const TYPE_NOUN={'Open play':'open play session','League':'league night','Clinics':'clinic','Private courts':'private court session','Tournaments':'tournament','Other':'other session'};
const andList=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const TYPE_COLOR={'Open play':'var(--court)','League':'var(--coral)','Clinics':'var(--ball)','Private courts':'var(--ink)','Tournaments':'#8a5cf6','Other':'#9aa3b5'};
const biggestLabel=(n,{my})=>`${word(n,'other player')} at ${my} biggest session`;

const SECTIONS=[
 {id:'who',paint(s){
   $('who').innerHTML=s.sample?`Sample season<small>Made-up players and sessions.</small>`
     :`${esc(s.you)}'s ${s.year} at ${esc(s.venue)}<small>${plural(s.total,'session')} in your ${word(parts.length,'file')}</small>`;
 }},
 {id:'hero',paint(s){
   const {n,first,last}=s;
   $('kick').textContent=byline(s);
   $('h1').innerHTML=`${plural(n,'session')}. <b>${plural(s.hours,'hour')} on court.</b>`;
   $('heroLede').textContent=n===1?`One session, ${sessionName(first)?sessionName(first)+' ':''}on ${md(first.when)}. Here's how it went.`
     :`From ${sessionName(first,'your first session')} on ${md(first.when)} to ${md(last.when)}, here's your season in numbers.`;
   $('heroStats').innerHTML=headline(s,YOU).map(([v,l])=>`<div><div class="big">${v}</div><span>${l}</span></div>`).join('');
 }},
 {id:'months',show:s=>s.months.length>1,paint(s){
   const ms=s.months,[m,top]=s.topMonth;
   $('mH').textContent=`${MONTH[m-1]} was your busiest month.`;
   $('mP').textContent=`${plural(top,'session')} in ${MONTH[m-1]}, against an average of ${(s.n/ms.length).toFixed(1)} a month from ${MONTH[ms[0][0]-1]} to ${MONTH[ms[ms.length-1][0]-1]}.`;
   $('bars').style.gridTemplateColumns=`repeat(${ms.length},minmax(0,1fr))`;
   $('bars').innerHTML=ms.map(([m,c])=>`<div class="${c===top?'hot':''}"><b>${c}</b><i style="height:${c/top*80}%"></i><span>${MON[m-1]}</span></div>`).join('');
 }},
 {id:'streak',show:s=>s.span>2&&s.streak>1,paint(s){
   const [a,b]=s.best,on=new Set(s.weeks);
   $('sBig').textContent=s.streak;
   $('sH').textContent='weeks in a row.';
   $('sP').textContent=`You played every week from the week of ${fromWk(a)} through the week of ${fromWk(b)}. In all, you were on court in ${s.weeks.length} of the ${s.span} weeks from your first session to your last.`;
   $('weeks').innerHTML=Array.from({length:s.span},(_,i)=>{const w=s.weeks[0]+i;return `<i class="${on.has(w)?(w>=a&&w<=b?'st':'on'):''}" title="Week of ${fromWk(w)}"></i>`}).join('');
 }},
 {id:'when',paint(s){
   const {n,byDow,wkend,topDays,starts:st,earliest:e,latest:l}=s,most=byDow[topDays[0]],weekendy=wkend*2>n;
   const where=x=>`${md(x.when)}${!x.booking&&x.name?` (${x.name})`:x.location?` at ${x.location}`:''}.`;
   const usual=st[0][0],top=st[0][1],tied=st.slice(1).filter(x=>x[1]===top),rest=st.filter(x=>x[1]<top),oneTime=st.length===1,[edge,which]=e.when.minuteOfDay!==usual?[e,'earliest']:[l,'latest'];
   $('wH').textContent=(wkend*2===n?'An even split of weekdays and weekends':weekendy?'A weekend player':'A weekday regular')+(s.evening*4>=n?' with an evening habit.':'.');
   $('trio').innerHTML=tiles([
     [...(weekendy?[wkend,word(wkend,'weekend session')]:[n-wkend,word(n-wkend,'weekday session')]),
       topDays.length===1?`${DOWF[topDays[0]]} was your day, with ${plural(most,'session')}.`
       :`No one day stood out: ${topDays.map(i=>DOWF[i]).join(', ')} tied at ${most} each.`],
     [clock(usual),oneTime?'every session started then':tied.length?'tied for your most common start':'your most common start',
       oneTime?`All ${plural(n,'session')}, like clockwork.`
       :(tied.length?`Tied with ${andList(tied.map(x=>clock(x[0])))}, at ${plural(top,'session')} each.`:`${plural(top,'session')} started then.`)
       +(rest[0]?` Next: ${clock(rest[0][0])} (${rest[0][1]})`+(rest[1]?` and ${clock(rest[1][0])} (${rest[1][1]})`:'')+'.':'')],
     s.early?[s.early,`${word(s.early,'start')} before 9 AM`,`Your earliest was ${clock(e.when.minuteOfDay)} on ${where(e)}`]
       :oneTime?null
       :[clock(edge.when.minuteOfDay),`your ${which} start`,`On ${where(edge)}`]
   ]);
   $('days').innerHTML=byDow.map((c,i)=>`<div class="${i>4?'we':''}"><b>${c}</b><i style="height:${c/most*70}%"></i>${DOW[i]}</div>`).join('');
 }},
 {id:'mix',paint(s){
   const T=s.types,[top]=T,share=t=>Math.round(t.n/s.n*100);
   $('xH').textContent=T.length===1?`All ${top.type.toLowerCase()}.`:top.n*2>s.n?`${top.type} was your game.`:'A bit of everything.';
   $('xP').textContent=T.length===1?`Every one of your ${plural(s.n,'session')} was ${top.type.toLowerCase()}.`
     :`${andList(T.map(t=>plural(t.n,TYPE_NOUN[t.type])))}.`;
   $('stack').setAttribute('aria-label',T.map(t=>`${t.type} ${t.n}`).join(', '));
   $('stack').innerHTML=T.map(t=>`<i style="flex:${t.n};background:${TYPE_COLOR[t.type]}" title="${esc(t.type)}: ${t.n}"></i>`).join('');
   $('types').innerHTML=T.map(t=>{
     const [[name,k]]=t.names,detail=t.type==='Private courts'?'':t.names.length===1?name:k>1?`Most often ${name} (${k})`:plural(t.names.length,'kind');
     return `<li style="--c:${TYPE_COLOR[t.type]}"><strong>${esc(t.type)}</strong><b>${t.n}</b><small>${share(t)}% of sessions${detail?' · '+esc(detail):''}</small></li>`;
   }).join('');
 }},
 {id:'home',show:s=>s.locs.length,paint(s){
   const [[home,homeN]]=s.locs,many=s.locs.length>1;
   $('hH').textContent=s.multi?`${s.clubs[0][0]} was home base.`:many?`${home} was home court.`:`Every session at ${home}.`;
   $('hP').textContent=s.multi?`${s.clubs.map(([c,k])=>`${plural(k,'session')} at ${c}`).join(', ')}.`
     :many?`${plural(homeN,'session')} there, ${Math.round(homeN/s.n*100)}% of your ${s.club?s.club+' sessions':'year'}.`:'';
   $('locs').innerHTML=s.locs.slice(0,5).map(([l,c,club])=>`<div><span><strong>${esc(l)}</strong>${club?`<small>${esc(club)}</small>`:''}</span><b>${c}</b><i style="width:${Math.max(c/homeN*100,2)}%"></i></div>`).join('');
 }},
 {id:'level',show:s=>s.levels.length,paint(s){
   const step=(l,h,p)=>`<li><time>${md(l)}</time><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`;
   $('steps').innerHTML=step(s.first.when,cap(sessionName(s.first,'First session')),'Your first session of the year.')
     +s.levels.slice(-5).map(v=>step(v.firstSession.when,v.label,`${v.firstSession.name}. ${plural(v.n,'session')} like it this year.`)).join('');
 }},
 {id:'people',show:s=>s.people.length,paint(s){
   const ppl=s.people,size=ppl.length,once=ppl.filter(p=>p.n===1).length,[top]=ppl;
   $('pBig').textContent=size;
   $('pP').textContent=size===1?'player was signed up for sessions with you.':'different players were signed up for sessions with you.'
     +(once&&once<size?` You saw ${once} of them only once, and ${size-once} came back at least twice.`:once===size?' Each of them only once.':' Every one of them came back at least twice.');
   $('pTop').innerHTML=`<b>${esc(top.name)}</b> was your most frequent partner, in ${plural(top.n,'session')} since ${md(top.first)}.`;
   $('top').innerHTML=ppl.slice(0,10).map((p,i)=>`<li><span class="n">${i+1}</span><span class="who">${esc(p.name)}<small>first played ${md(p.first)}</small></span><span class="bar"><i style="width:${p.n/top.n*120}px"></i>${p.n}</span></li>`).join('');
   $('pNote').textContent='"Sessions together" means you were both signed up for the same session, not necessarily on the same court.'
     +(ppl.some(p=>p.series)?' League and series members show up for every week of the series they joined.':'')
     +(s.multi?' Each club has its own PodPlay accounts, so someone you played with at two clubs is counted at each.':'');
 }},
 {id:'coach',show:s=>s.coaches.length||s.crew.length,paint(s){
   $('cH').textContent=s.coaches.length&&s.crew.length?'The coaches and the crew.':s.coaches.length?'Your coaches.':'Your private court crew.';
 }},
 {id:'coachBox',show:s=>s.coaches.length,paint(s){
   const coaches=s.coaches.slice(0,8),[top]=coaches;
   $('cP').innerHTML=`<b>${esc(top.name)}</b> coached you most, in ${plural(top.n,'session')}, starting ${md(top.first)}.`;
   $('coaches').innerHTML=coaches.map(c=>`<div><span>${esc(c.name)}</span><i style="width:${c.n/top.n*100}%"></i><b>${c.n}</b></div>`).join('');
 }},
 {id:'crewBox',show:s=>s.crew.length,paint(s){
   $('crP').textContent=`${plural(s.privN,'private court session')} this year. These players joined you there:`;
   $('crew').innerHTML=s.crew.slice(0,24).map(p=>`<span>${esc(p.name)}<b>${p.n}</b></span>`).join('');
 }},
 {id:'little',paint(s){
   $('things').innerHTML=littleTiles(s).map(([h,b,p,cls])=>`<div><h3>${esc(h)}</h3><div class="big ${cls||''}">${esc(b)}</div><p>${esc(p)}</p></div>`).join('')
     +(s.milestones.length>1?`<div class="timeline"><h3>Milestones</h3><ol>${s.milestones.map(m=>`<li><time>${md(m.e.when)}</time><span>${esc(m.label)}</span></li>`).join('')}</ol></div>`:'');
 }},
 {id:'records',paint(s){
   const {biggest:big,doubles:dbl,hours}=s,bigN=big.others.length,[usual,usualN]=s.usual;
   $('recs').innerHTML=tiles([
     bigN&&[bigN,biggestLabel(bigN,YOU),`${cap(sessionName(big,'a session'))} on ${md(big.when)}${big.location?` at ${big.location}`:''}${s.multi?` (${big.club})`:''}.`],
     dbl.length&&[dbl.length,word(dbl.length,'doubleheader day'),`Two or more sessions in one day: ${dbl.slice(0,8).map(md).join(', ')}${dbl.length>8?' and more':''}.`],
     [plural(usual,'hour'),'your usual session',`${plural(usualN,'session')} ran that long. In all, ${plural(hours,'hour')}`
       +(hours>=24?`, about ${(hours/24).toFixed(1)} days of nonstop pickleball.`:' on court.')]
   ]);
 }},
 {id:'end',paint(s){
   $('eH').innerHTML=`See ya at the kitchen <b>in ${s.year+1}.</b>`;
   $('eP').textContent=s.sample?'A made-up sample season. Scroll down to make your own.'
     :`Built from your ${s.venue} booking ${word(s.clubs.length,'history','histories')}: ${plural(s.n,'session')}, ${dateRange(s.first.when,s.last.when)}, ${s.year}.`;
 }}
];

const SITE='dink.lmao.dev';
const W=1080,H=1920,M=80;
const css=getComputedStyle(document.documentElement);
const K=Object.fromEntries(['court','deep','ball','coral','paper','ink'].map(k=>[k,css.getPropertyValue('--'+k).trim()]));
const AF=(w,z)=>`${w} ${z}px Archivo, Inter, sans-serif`,IF=(w,z)=>`${w} ${z}px Inter, sans-serif`;
function wrapText(c,text,x,y,maxW,lh){
  let line='';
  for(const w of String(text).split(' ')){const t=line?line+' '+w:w;if(c.measureText(t).width>maxW&&line){c.fillText(line,x,y);y+=lh;line=w}else line=t}
  if(line){c.fillText(line,x,y);y+=lh}
  return y;
}
const FONT_STEP=4,SMALLEST_FONT=44;
function fitFont(c,text,weight,size,maxW){for(;;size-=FONT_STEP){c.font=AF(weight,size);if(c.measureText(text).width<=maxW||size<=SMALLEST_FONT)return}}
const BALL_HOLES=(()=>{
  const n=26,out=[],[ax,ay]=[-.35,.4];
  for(let i=0;i<n;i++){
    let y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y),t=i*Math.PI*(3-Math.sqrt(5)),x=Math.cos(t)*r,z=Math.sin(t)*r;
    [y,z]=[y*Math.cos(ax)-z*Math.sin(ax),y*Math.sin(ax)+z*Math.cos(ax)];
    [x,z]=[x*Math.cos(ay)+z*Math.sin(ay),-x*Math.sin(ay)+z*Math.cos(ay)];
    if(z>.1)out.push([x,y,z]);
  }
  return out;
})();
function drawBall(c,x,y,r){
  c.save();
  c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(x,y+r*1.12,r*.8,r*.15,0,0,7);c.fill();
  c.fillStyle=K.ball;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.clip();
  c.fillStyle='#9db514';
  for(const [hx,hy,z] of BALL_HOLES){c.beginPath();c.ellipse(x+hx*r,y+hy*r,r*.14*z,r*.14,Math.atan2(hy,hx),0,7);c.fill()}
  c.restore();
}
function right(c,text,y){c.textAlign='right';c.fillText(text,W-M,y);c.textAlign='left'}
// Instagram covers about the top 250 and bottom 300 px of a story, so everything
// that matters sits between SAFE_TOP and SAFE_BOTTOM.
const SAFE_TOP=290,SAFE_BOTTOM=1600;
function clipText(c,text,maxW){if(c.measureText(text).width<=maxW)return text;while(text.length>1&&c.measureText(text+'…').width>maxW)text=text.slice(0,-1);return text.trimEnd()+'…'}
function frame(c,s,{bg,fg,soft}){
  c.fillStyle=bg;c.fillRect(0,0,W,H);
  c.fillStyle=soft;c.font=IF(600,34);c.fillText(clipText(c,`${s.you}'s ${s.year} · ${s.venue}`,W-2*M),M,SAFE_TOP+28);
  c.fillStyle=soft;c.fillRect(M,SAFE_BOTTOM-62,W-2*M,2);
  c.font=AF(800,34);c.fillStyle=fg;c.fillText('Pickleball Wrapped',M,SAFE_BOTTOM);
  c.font=IF(600,30);c.fillStyle=soft;right(c,SITE,SAFE_BOTTOM);
}
function row(c,big,label,y,bigColor,fg){
  fitFont(c,big,900,96,W-2*M);c.fillStyle=bigColor;c.fillText(big,M,y);
  c.font=IF(600,38);c.fillStyle=fg;c.fillText(label,M,y+58);
}
const CARDS=[
 {key:'season',theme:{bg:K.court,fg:'#fff',soft:'rgba(255,255,255,.75)'},draw(c,s){
   drawBall(c,870,560,150);
   c.fillStyle=K.ball;fitFont(c,String(s.n),900,340,620);c.fillText(s.n,72,740);
   c.fillStyle='#fff';c.font=AF(900,100);c.fillText(word(s.n,'session')+'.',M,860);
   c.font=AF(800,58);c.fillStyle=K.ball;c.fillText(`${plural(s.hours,'hour')} on court`,M,955);
   headline(s,ME).forEach(([b,l],i)=>{
     const y=1095+i*165;
     c.fillStyle='rgba(255,255,255,.3)';c.fillRect(M,y-92,W-2*M,3);
     row(c,String(b),l,y,'#fff','rgba(255,255,255,.85)');
   });
 }},
 {key:'months',theme:{bg:K.ball,fg:K.ink,soft:'rgba(11,22,48,.7)'},show:s=>s.months.length>1,draw(c,s){
   const ms=s.months,[m,top]=s.topMonth,base=1460,gap=ms.length>8?14:22,bw=(W-2*M-gap*(ms.length-1))/ms.length;
   c.fillStyle=K.ink;c.font=AF(900,96);const y=wrapText(c,`${MONTH[m-1]} was my busiest month.`,M,440,W-2*M,102);
   c.font=IF(600,44);c.fillStyle='rgba(11,22,48,.8)';c.fillText(`${plural(top,'session')}, and ${s.n} in all.`,M,y+20);
   c.textAlign='center';
   ms.forEach(([m,v],i)=>{
     const x=M+i*(bw+gap),h=Math.max(6,v/top*(base-y-150));
     c.fillStyle=v===top?K.coral:K.court;c.beginPath();c.roundRect(x,base-h,bw,h,[14,14,0,0]);c.fill();
     c.fillStyle=K.ink;c.font=AF(800,Math.min(46,bw*.6));c.fillText(v,x+bw/2,base-h-18);
     c.font=IF(600,Math.min(34,bw*.42));c.fillText(MON[m-1],x+bw/2,base+46);
   });
 }},
 {key:'people',theme:{bg:K.paper,fg:K.ink,soft:'rgba(11,22,48,.65)'},show:s=>s.people.length,draw(c,s){
   const size=s.people.length,top=s.people.slice(0,5),most=top[0].n;
   c.fillStyle=K.ink;c.font=AF(900,104);c.fillText('My people.',M,440);
   c.fillStyle=K.coral;c.font=AF(900,250);c.fillText(size,72,700);
   c.fillStyle=K.ink;c.font=IF(600,42);wrapText(c,`${word(size,'player')} shared a session with me this year.`,M,775,W-2*M,56);
   c.fillStyle='rgba(11,22,48,.65)';c.font=IF(600,30);right(c,'sessions together',900);
   top.forEach((p,i)=>{
     const y=955+i*122;
     c.fillStyle=K.court;c.font=AF(900,56);c.fillText(i+1,M,y);
     c.fillStyle=K.ink;c.font=AF(800,54);c.fillText(p.name,170,y);
     c.fillStyle=i?K.ball:K.coral;c.beginPath();c.roundRect(170,y+26,Math.max((W-2*M-260)*p.n/most,12),26,13);c.fill();
     c.fillStyle=K.ink;c.font=AF(900,54);right(c,p.n,y);
     c.fillStyle='rgba(11,22,48,.12)';c.fillRect(M,y+72,W-2*M,2);
   });
 }},
 {key:'played',theme:{bg:K.coral,fg:K.ink,soft:'rgba(11,22,48,.7)'},draw(c,s){
   const [coach]=s.coaches,{slots:[slot],daysInRow:r,holidays:hol}=s;
   c.fillStyle=K.ink;c.font=AF(900,104);c.fillText('How I played.',M,440);
   [
     [s.persona[0],'my pickleball persona'],
     ...s.types.slice(0,2).map(t=>[String(t.n),word(t.n,TYPE_NOUN[t.type])]),
     slot&&[slotName(slot),'my standing date'],
     s.multi?[s.clubs[0][0],'my home club']:s.locs.length&&[s.locs[0][0],'my home court'],
     coach&&[coach.name,`coached me ${plural(coach.n,'time')}`],
     r.n>=3&&[`${r.n} days`,'my most days in a row'],
     hol.length>1&&[String(hol.length),'holidays on court'],
     s.doubles.length&&[String(s.doubles.length),word(s.doubles.length,'doubleheader day')]
   ].filter(Boolean).slice(0,6).forEach(([b,l],i)=>row(c,b,l,590+i*162,K.ink,'rgba(11,22,48,.8)'));
 }}
];

const canShareFiles=(()=>{try{return !!navigator.canShare&&navigator.canShare({files:[new File([''],'x.png',{type:'image/png'})]})}catch(e){return false}})();
let drawSeq=0;
async function drawCards(s){
  const seq=++drawSeq;
  try{await Promise.all([document.fonts.load(AF(900,100)),document.fonts.load(AF(800,60)),document.fonts.load(IF(600,40))])}catch(e){}
  if(seq!==drawSeq)return;
  const list=CARDS.filter(k=>!k.show||k.show(s));
  $('cards').replaceChildren(...list.map((k,i)=>{
    const fig=document.createElement('figure'),cv=document.createElement('canvas'),btn=document.createElement('button');
    cv.width=W;cv.height=H;cv.dataset.file=`pickleball-wrapped-${s.year}-${k.key}.png`;
    cv.setAttribute('role','img');cv.setAttribute('aria-label',`Story image ${i+1} of ${list.length}`);
    const c=cv.getContext('2d');frame(c,s,k.theme);k.draw(c,s);
    btn.textContent=canShareFiles?'Share':'Save image';
    btn.addEventListener('click',()=>sendCards([cv]));
    fig.append(cv,btn);
    return fig;
  }));
  $('shareNote').textContent=s.people.length?"These images show the names of people you played with.":'';
}
const toFile=cv=>new Promise(r=>cv.toBlob(b=>r(new File([b],cv.dataset.file,{type:'image/png'})),'image/png'));
async function sendCards(canvases){
  const files=await Promise.all(canvases.map(toFile));
  if(canShareFiles&&navigator.canShare({files})){try{await navigator.share({files,title:'My Pickleball Wrapped'});return}catch(e){if(e.name==='AbortError')return}}
  for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();await new Promise(r=>setTimeout(r,250))}
}

let parts=[],file,year,club='';
const SAVED='ppw-data';

function render(){
  const inClub=file.events.filter(e=>!club||e.club===club),years=yearsOf(inClub);
  if(!years.includes(year))year=defaultYear({events:inClub,years});
  const s=compute(file,year,club);
  $('club').hidden=parts.length<2;
  $('club').innerHTML=`<option value="">All clubs</option>`+parts.map(p=>`<option${p.part.venue===club?' selected':''}>${esc(p.part.venue)}</option>`).join('');
  $('year').hidden=years.length<2;
  $('year').innerHTML=years.map(y=>`<option${y===year?' selected':''}>${y}</option>`).join('');
  $('chips').hidden=file.sample;
  $('chips').innerHTML=file.sample?'':parts.map((p,i)=>`<span>${esc(p.part.venue)} <b>${p.part.events.length}</b><button data-i="${i}" aria-label="Remove ${esc(p.part.venue)}">×</button></span>`).join('');
  $('howBtn').textContent=file.sample?'Make your own':'Add another club';$('howBtn').classList.toggle('ghost',!file.sample);
  for(const sec of SECTIONS){const on=!sec.show||!!sec.show(s);$(sec.id).hidden=!on;if(on)sec.paint(s)}
  document.title=s.sample?'Pickleball Wrapped':`${s.you}'s ${year} · Pickleball Wrapped`;
  drawCards(s);
}
const toPart=raw=>({raw,part:readExport(raw)});
const parsed=id=>JSON.parse($(id).textContent);
function use(list){
  const sample=!list.length;
  parts=sample?[toPart(parsed('sample'))]:list;club='';year=undefined;
  file={...combine(parts.map(p=>p.part)),sample};
  render();
}
function save(){try{if(file.sample)localStorage.removeItem(SAVED);else localStorage.setItem(SAVED,JSON.stringify(parts.map(p=>p.raw)))}catch(e){}}
function add(raws){
  const next=file.sample?[]:[...parts];
  for(const raw of raws){const p=toPart(raw),i=next.findIndex(q=>q.part.key===p.part.key);if(i<0)next.push(p);else next[i]=p}
  use(next);save();
}
function show(err){$('err').hidden=!err;$('errMsg').textContent=err||''}
async function readFiles(list){
  try{add(await Promise.all([...list].map(async f=>JSON.parse(await f.text()))));show('');scrollTo({top:0,behavior:'smooth'})}
  catch(e){show(e instanceof BadFile?e.message:"Couldn't read that file. Make sure it's a podplay-history file the bookmark saved.")}
}

$('file').addEventListener('change',e=>{if(e.target.files.length)readFiles(e.target.files);e.target.value=''});
const drop=$('drop');
['dragenter','dragover'].forEach(t=>addEventListener(t,e=>{e.preventDefault();drop.classList.add('over')}));
['dragleave','drop'].forEach(t=>addEventListener(t,e=>{e.preventDefault();if(t==='drop'||e.target===drop)drop.classList.remove('over')}));
addEventListener('drop',e=>{const fs=e.dataTransfer?.files;if(fs&&fs.length)readFiles(fs)});
$('year').addEventListener('change',e=>{year=+e.target.value;render()});
$('club').addEventListener('change',e=>{club=e.target.value;render()});
$('chips').addEventListener('click',e=>{
  const i=e.target.dataset?.i;if(i===undefined)return;
  use(parts.filter((_,j)=>j!==+i));save();
});
document.querySelectorAll('.toHow').forEach(b=>b.addEventListener('click',()=>$('how').scrollIntoView({behavior:'smooth'})));
$('copy').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText($('code').textContent);$('copy').textContent='Copied'}
  catch(e){const r=document.createRange();r.selectNodeContents($('code'));getSelection().removeAllRanges();getSelection().addRange(r);$('copy').textContent='Selected: press Ctrl+C or Cmd+C'}
  setTimeout(()=>$('copy').textContent='Copy the script',2500);
});
$('saveAll').textContent=canShareFiles?'Share all':'Save all';
$('saveAll').addEventListener('click',()=>sendCards([...document.querySelectorAll('#cards canvas')]));
$('bm').addEventListener('click',e=>{e.preventDefault();$('bmHint').innerHTML="Drag the button to your bookmarks bar rather than clicking it here. Then click the bookmark on your club's PodPlay site."});

const asList=v=>v==null?[]:Array.isArray(v)?v:[v];
const opens=raws=>{try{if(!raws.length)return false;use(raws.map(toPart));return true}catch(e){return false}};
const stored=()=>{try{return asList(JSON.parse(localStorage.getItem(SAVED)))}catch(e){return []}};
if(!opens(asList(parsed('embedded')))&&!opens(stored()))use([]);

$('sendLink').addEventListener('click',async e=>{
  const url=`https://${SITE}/`,b=e.currentTarget;
  try{if(navigator.share){await navigator.share({title:'Pickleball Wrapped',url});return}}catch(err){if(err.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);b.textContent='Link copied'}catch(err){b.textContent=url}
});

// Phone browsers choke on long bookmark addresses, so the phone bookmark is a short
// loader that runs the same extract.js this site serves.
function phoneLoader(){
  const site=location.protocol.startsWith('http')?location.origin:`https://${SITE}`;
  return `javascript:(()=>{const s=document.createElement('script');s.src='${site}/extract.js?'+Date.now();s.onerror=()=>alert('Pickleball Wrapped could not load. Check your connection and try again.');document.body.append(s)})()`;
}
$('copyScript').addEventListener('click',async e=>{
  const b=e.currentTarget;
  try{await navigator.clipboard.writeText(phoneLoader());b.textContent='Copied. Now step 2.'}catch(err){b.textContent="Couldn't copy. Try again."}
});

$('deskToggle').addEventListener('click',e=>{
  const open=$('deskwrap').classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded',open);
  e.currentTarget.firstChild.textContent=open?'On a computer? Hide the steps':'On a computer? Show the steps';
});

// Easter egg: tap the hero ball. Games go to 11.
{
  const ball=$('heroBall');let taps=0,timer;
  const toast=msg=>{let el=document.querySelector('.toast');if(!el){el=document.createElement('div');el.className='toast';el.setAttribute('role','status');document.body.append(el)}
    el.textContent=msg;el.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('show'),2600)};
  const hop=()=>{ball.classList.remove('hop');void ball.getBoundingClientRect();ball.classList.add('hop');
    if(++taps===11){taps=0;toast('Game. 11–0.')}};
  ball.addEventListener('click',hop);
  ball.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hop()}});
}
console.log('%cPickleball Wrapped','font:800 18px sans-serif;color:#dcf23c;background:#0b1630;padding:6px 10px;border-radius:6px',
  '\nPoking around? The code is on GitHub: https://github.com/mumumumu/pickleball-wrapped');

// Phones: show the steps for the visitor's own phone, with a link to the other.
{
  const ua=navigator.userAgent,android=/Android/i.test(ua),
    ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
  if(android!==ios){
    const [mine,other,name]=ios?['bubIOS','bubAndroid','Android']:['bubAndroid','bubIOS','iPhone'],btn=$('otherPhone');
    $(other).hidden=true;btn.hidden=false;btn.textContent=`On ${name} instead?`;
    btn.addEventListener('click',()=>{$(other).hidden=false;btn.hidden=true});
  }
}
