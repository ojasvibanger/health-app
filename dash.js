/* Beyond: overview dashboard (top of the Progress tab) and a Mood card on Home.
   Pick Day, Week, Month, Year or All time, step back with ‹ ›, and every number is compared with the period before.
   For the current period the comparison is with the same point in the previous one (e.g. Mon to Wed vs Mon to Wed). */
let dashP='week',dashO=0,dashM='mins';
const DP=[['day','Day'],['week','Week'],['month','Month'],['year','Year'],['all','All']];
const dAdd=(d,n)=>{const x=parse(d);return fmt(new Date(x.getFullYear(),x.getMonth(),x.getDate()+n))};
const dDiff=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
const firstDay=()=>[...E.values()].filter(e=>e.date&&e.type!=='weekplan').reduce((a,e)=>e.date<a?e.date:a,today());
/* [start,end] of a period; o=0 is the current one, -1 the one before */
function dRange(p,o){const t=parse(today());
  if(p==='day'){const d=dAdd(today(),o);return [d,d]}
  if(p==='week'){const m=dAdd(monOf(today()),7*o);return [m,dAdd(m,6)]}
  if(p==='month'){const a=new Date(t.getFullYear(),t.getMonth()+o,1),b=new Date(t.getFullYear(),t.getMonth()+o+1,0);return [fmt(a),fmt(b)]}
  if(p==='year'){const y=t.getFullYear()+o;return [y+'-01-01',y+'-12-31']}
  return [firstDay(),today()]}
function dLabel(p,o,[a,b]){
  if(p==='all')return 'All time · since '+nice(a);
  if(p==='day')return o===0?'Today':o===-1?'Yesterday':nice(a);
  if(p==='week')return (o===0?'This week':o===-1?'Last week':'Week')+' · '+dm(a)+' to '+dm(b);
  if(p==='month'){const d=parse(a);return (o===0?'This month · ':'')+d.toLocaleDateString('en',{month:'long',year:'numeric'})}
  return (o===0?'This year · ':'')+a.slice(0,4)}
/* all the numbers for one stretch of days */
function dStats(a,b){
  const t=today();b=b>t?t:b;const n=Math.max(1,dDiff(a,b)+1),inR=e=>e.date>=a&&e.date<=b;
  const W=strength().filter(inR),C=cardio().filter(inR);
  const dates=[];for(let d=a;d<=b;d=dAdd(d,1))dates.push(d);
  const kc={},pr={};all('meal').filter(inR).forEach(m=>{kc[m.date]=(kc[m.date]||0)+num(m.kcal);pr[m.date]=(pr[m.date]||0)+num(m.protein)});
  const fd=Object.keys(kc),wd=dates.map(water).filter(v=>v>0),sl=sleeps().filter(inR).map(s=>num(s.hours)).filter(Boolean);
  const md=dates.map(d=>typeof mindDay==='function'?mindDay(d):null).filter(m=>m&&m.mood!=null),av=(L,k)=>{const v=L.map(x=>x[k]).filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};
  const pairs=typeof mindId==='function'?all('mind').filter(m=>m.phase==='post'&&inR(m)).map(p=>[E.get(mindId('pre',p.wid)),p]).filter(([x,y])=>x&&num(x.mood)&&num(y.mood)):[];
  let pn=0,pd=0;if(typeof planFor==='function')dates.forEach(d=>{const pl=planFor(monOf(d));if(!pl)return;const s=scoreDay(d,pl[(parse(d).getDay()+6)%7]);if(s){pn++;pd+=s.pct}});
  const wts=all('weight').filter(inR).sort((x,y)=>x.date.localeCompare(y.date));
  return {n,workouts:W.length,cardio:C.length,days:new Set([...W,...C].map(e=>e.date)).size,
    mins:W.reduce((s,w)=>s+num(w.mins),0)+C.reduce((s,c)=>s+num(c.mins),0),vol:W.reduce((s,w)=>s+num(w.volume),0),
    sets:W.reduce((s,w)=>s+num(w.sets),0),prs:W.reduce((s,w)=>s+(w.prs?.length||0),0),km:C.reduce((s,c)=>s+num(c.km),0),
    plan:pn?pd/pn:null,kcal:fd.length?fd.reduce((s,d)=>s+kc[d],0)/fd.length:null,protein:fd.length?fd.reduce((s,d)=>s+pr[d],0)/fd.length:null,foodDays:fd.length,
    water:wd.length?wd.reduce((s,v)=>s+v,0)/wd.length:null,sleep:sl.length?sl.reduce((s,v)=>s+v,0)/sl.length:null,
    weight:wts.length?num(wts.at(-1).kg):null,wchg:wts.length>1?num(wts.at(-1).kg)-num(wts[0].kg):null,
    mood:av(md,'mood'),energy:av(md,'energy'),stress:av(md,'stress'),checks:md.length,
    lift:pairs.length?pairs.reduce((s,[x,y])=>s+num(y.mood)-num(x.mood),0)/pairs.length:null}}
/* change vs before: up is good unless lowerBetter */
function dDelta(a,b,lowerBetter,pts){if(a==null||b==null||(!a&&!b))return '<span class="pd">–</span>';if(!b&&!pts)return '<span class="pd up">new</span>';
  const d=a-b;if(Math.abs(d)<1e-9)return '<span class="pd">same</span>';const good=lowerBetter?d<0:d>0;
  const v=pts==='%'?Math.round(d*100)+' pts':pts?(d>0?'+':'')+r1(d)+' '+pts:(d>0?'+':'')+Math.round(d/b*100)+'%';
  return `<span class="pd ${good?'up':'down'}">${d>0?'▲ ':'▼ '}${pts&&d>0&&pts!=='%'?v.slice(1):v.replace('-','')}</span>`}
const dTile=(l,v,dl)=>`<div><small>${l}</small><b>${v}</b>${dl||''}</div>`;
const dF=(v,f)=>v==null?'–':f(v);
function dashHTML(){
  const R=dRange(dashP,dashO),cur=dashP!=='all'&&dashO===0;
  let PR=null;if(dashP!=='all'){PR=dRange(dashP,dashO-1);if(cur&&dashP!=='day'){const el=dDiff(R[0],today());PR=[PR[0],dAdd(PR[0],el)>PR[1]?PR[1]:dAdd(PR[0],el)]}}
  const s=dStats(R[0],R[1]),p=PR?dStats(PR[0],PR[1]):null,D=(k,lb,u)=>p?dDelta(s[k],p[k],lb,u):'';
  const prevName={day:'yesterday',week:'last week',month:'last month',year:'last year'}[dashP]||'';
  const future=dashO>=0;
  const M=[['mins','Training','min'],['vol','Volume','kg'],['kcal','Calories','kcal'],['protein','Protein','g'],['sleep','Sleep','h'],['water','Water','ml'],['mood','Mood','/5'],['stress','Stress','/5'],['weight','Weight','kg']];
  return `<div class="card dash"><div class="row"><h2>Overview</h2></div>
  <div class="dseg" role="group" aria-label="Period">${DP.map(([v,l])=>`<button type="button" class="${dashP===v?'on':''}" data-act="dash-p" data-v="${v}" aria-pressed="${dashP===v}">${l}</button>`).join('')}</div>
  ${dashP==='all'?`<p class="dnav"><b>${dLabel(dashP,dashO,R)}</b></p>`:`<div class="dnav"><button class="icon" data-act="dash-o" data-v="-1" aria-label="Earlier">${IC.left}</button><b>${dLabel(dashP,dashO,R)}</b><button class="icon" data-act="dash-o" data-v="1" aria-label="Later" ${future?'disabled':''}>${IC.right}</button></div>`}
  ${p?`<p class="note center" style="margin:0 0 6px">Compared with ${cur&&dashP!=='day'?'the same point '+prevName:prevName||'the period before'}</p>`:''}
  <h3 class="dh">Training</h3><div class="pcmp dg">${dTile('Workouts',s.workouts,D('workouts'))}${dTile('Days trained',s.days+(dashP!=='day'?`<small> / ${s.n}</small>`:''),D('days'))}${dTile('Training time',durWords(s.mins),D('mins'))}${dTile('Volume',kfmt(s.vol)+' kg',D('vol'))}${dTile('Working sets',s.sets,D('sets'))}${dTile('Records',s.prs,D('prs'))}${dTile('Cardio',s.cardio+' · '+r1(s.km)+' km',D('km'))}${dTile('Plan done',dF(s.plan,v=>Math.round(v*100)+'%'),p?dDelta(s.plan,p.plan,false,'%'):'')}</div>
  <h3 class="dh">Food and sleep</h3><div class="pcmp dg">${dTile(dashP==='day'?'Calories':'Calories / day',dF(s.kcal,kfmt),D('kcal'))}${dTile(dashP==='day'?'Protein':'Protein / day',dF(s.protein,v=>Math.round(v)+' g'),D('protein'))}${dTile(dashP==='day'?'Water':'Water / day',dF(s.water,lit),D('water'))}${dTile(dashP==='day'?'Sleep':'Sleep / night',dF(s.sleep,v=>r1(v)+' h'),D('sleep'))}</div>
  <h3 class="dh">Body</h3><div class="pcmp dg">${dTile('Weight',dF(s.weight,v=>r1(v)+' kg'),'')}${dTile('Change in this period',dF(s.wchg,v=>(v>0?'+':'')+r1(v)+' kg'),'')}</div>
  <h3 class="dh">Mental health</h3><div class="pcmp dg">${dTile('Mood',dF(s.mood,v=>(MOODS?.[Math.round(v)-1]?.[0]||'')+' '+r1(v)+'<small> /5</small>'),p?dDelta(s.mood,p.mood,false,'pts'):'')}${dTile('Energy',dF(s.energy,v=>r1(v)+'<small> /5</small>'),p?dDelta(s.energy,p.energy,false,'pts'):'')}${dTile('Stress',dF(s.stress,v=>r1(v)+'<small> /5</small>'),p?dDelta(s.stress,p.stress,true,'pts'):'')}${dTile('Mood lift from workouts',dF(s.lift,v=>(v>0?'+':'')+r1(v)),'')}</div>
  ${dashP!=='day'?`<h3 class="dh">Trend</h3><div class="chips">${M.map(([k,l])=>`<button type="button" class="chip ${dashM===k?'on':''}" data-act="dash-m" data-v="${k}">${l}</button>`).join('')}</div><svg class="chart" id="c-dash"></svg><p class="legend">${dashP==='year'||dashP==='all'?'Each bar is a month':'Each bar is a day'} · ${['mins','vol'].includes(dashM)?'total':'average'}</p>`:''}
  ${s.checks||dashP==='day'?'':'<p class="note">Do the daily check-in on Home to fill in mental health.</p>'}</div>`}
function dashChart(){
  if(dashP==='day'||!$('c-dash'))return;const [a,b0]=dRange(dashP,dashO),t=today(),b=b0>t?t:b0;
  const B=[];if(dashP==='year'||dashP==='all'){let d=parse(a);d=new Date(d.getFullYear(),d.getMonth(),1);const e=parse(b);while(d<=e&&B.length<60){const s=fmt(d),n=new Date(d.getFullYear(),d.getMonth()+1,0);B.push([s<a?a:s,fmt(n),MON[d.getMonth()]+(dashP==='all'?' '+String(d.getFullYear()).slice(2):'')]);d=new Date(d.getFullYear(),d.getMonth()+1,1)}}
  else for(let d=a;d<=b;d=dAdd(d,1))B.push([d,d,dashP==='week'?DOW[parse(d).getDay()]:String(parse(d).getDate())]);
  const C={mins:'var(--train)',vol:'var(--train)',kcal:'var(--food)',protein:'var(--food)',sleep:'var(--sleep)',water:'var(--water)',mood:'var(--sleep)',stress:'var(--water)',weight:'var(--water)'};
  const U={mins:'min',vol:'kg',kcal:'kcal',protein:'g',sleep:'h',water:'ml',mood:'/5',stress:'/5',weight:'kg'};
  const vals=B.map(([x,y])=>{const v=dStats(x,y)[dashM];return v==null?null:(dashM==='mins'||dashM==='vol'||dashM==='kcal'||dashM==='water')?Math.round(v):r1(v)});
  const line=['mood','stress','weight'].includes(dashM);
  chart('c-dash',{...(line?{kind:'line',join:true}:{}),zoom:dashM==='weight',labels:B.map(x=>x[2]),values:vals,color:C[dashM],unit:U[dashM],...(dashM==='mood'||dashM==='stress'?{max:5}:{})});
}
const _progressV=S.progress;
S.progress=function(){const h=_progressV(),i=h.indexOf('<div class="stats">');return i<0?dashHTML()+h:h.slice(0,i)+dashHTML()+h.slice(i)};
const _progressA=AFTER.progress;
AFTER.progress=function(){_progressA?.();dashChart()};
/* Home: a Mood card next to Score, Hydration, Steps and Heart */
const _metricCards=metricCards;
metricCards=function(){const h=_metricCards(),i=h.lastIndexOf('</div>');if(i<0||typeof mindDay!=='function')return h;
  const d7=days(7),m7=d7.map(mindDay),tm=mindDay(today()),v=m7.filter(m=>m&&m.mood!=null),avg=v.length?v.reduce((s,m)=>s+m.mood,0)/v.length:null;
  const card=`<a class="mcard m-mind" href="#progress"><div class="row"><span>Mood</span><span aria-hidden="true">${tm?MOODS[Math.round(tm.mood)-1][0]:'🙂'}</span></div><div class="mbars">${m7.map(m=>`<i style="height:${m&&m.mood!=null?Math.max(8,m.mood/5*100):4}%"></i>`).join('')}</div><b>${avg!=null?r1(avg):'–'}<small>/5 avg</small></b></a>`;
  return h.slice(0,i)+card+h.slice(i)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="dash-"]');if(!b)return;const a=b.dataset.act,v=b.dataset.v;
  if(a==='dash-p'){dashP=v;dashO=0}else if(a==='dash-o')dashO=Math.min(0,dashO+ +v);else if(a==='dash-m')dashM=v;
  const y=scrollY;render();scrollTo(0,y)});
try{render()}catch(e){}
