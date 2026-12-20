/* Beyond: weekly workout plan.
   You set what you plan to do each day (a routine, any workout, cardio or rest).
   Each day is scored by how much of the plan you actually did, and weeks are compared with each other.
   Saved as one entry, id 'weekplan': {versions:[{from:'YYYY-MM-DD',days:[Mon..Sun]}]}.
   A day is {k:'rest'} | {k:'gym',name,ex:[{n,sets}]} | {k:'any',sets} | {k:'cardio',mins}. */
const PDAY=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const monOf=d=>{const x=typeof d==='string'?parse(d):d;return fmt(new Date(x.getFullYear(),x.getMonth(),x.getDate()-((x.getDay()+6)%7)))};
const addD=(d,n)=>{const x=parse(d);return fmt(new Date(x.getFullYear(),x.getMonth(),x.getDate()+n))};
const planRec=()=>E.get('weekplan');
/* the plan that applies to the week starting on Monday `ws`; the first plan also covers earlier weeks */
const planFor=ws=>{const v=planRec()?.versions||[];if(!v.length)return null;let p=v[0];v.forEach(x=>{if(x.from<=ws)p=x});return p.days};
const pShort=p=>!p||p.k==='rest'?'Rest':p.k==='any'?'Any':p.k==='cardio'?'Cardio':p.name.replace(/\s+day$/i,'');
const pDesc=p=>!p||p.k==='rest'?'Rest day':p.k==='any'?`Any workout · ${p.sets} sets`:p.k==='cardio'?`Cardio · ${p.mins} min`:`${p.name} · ${p.ex.reduce((a,x)=>a+(x.sets||3),0)} sets`;
const workSets=x=>x.sets.filter(s=>s.t!=='W').length;
/* how much of one day's plan was done: {need,did,pct} with pct 0..1, or null for a rest day */
function scoreDay(d,p){
  if(!p||p.k==='rest')return null;
  if(p.k==='cardio'){const m=cardio().filter(c=>c.date===d).reduce((a,c)=>a+num(c.mins),0);return {need:p.mins,did:m,pct:Math.min(1,p.mins?m/p.mins:0),unit:'min'}}
  const W=strength().filter(w=>w.date===d);
  if(p.k==='any'){const s=W.reduce((a,w)=>a+w.exercises.reduce((b,x)=>b+workSets(x),0),0);return {need:p.sets,did:s,pct:Math.min(1,p.sets?s/p.sets:0),unit:'sets'}}
  const done={};W.forEach(w=>w.exercises.forEach(x=>done[x.n]=(done[x.n]||0)+workSets(x)));
  let need=0,did=0;p.ex.forEach(x=>{const s=x.sets||3;need+=s;did+=Math.min(done[x.n]||0,s)});
  return {need,did,pct:need?did/need:0,unit:'sets'};
}
/* one week: upTo limits it to days up to and including that date (for "so far" numbers) */
function scoreWeek(ws,upTo){
  const plan=planFor(ws);if(!plan)return null;const t=today();
  /* weeks from before you started logging don't count */
  const first=[...strength(),...cardio()].reduce((a,e)=>e.date<a?e.date:a,t);if(addD(ws,6)<first&&ws!==monOf(t))return null;
  const ds=PDAY.map((_,i)=>{const d=addD(ws,i),p=plan[i],s=d<=t&&(!upTo||d<=upTo)?scoreDay(d,p):null;return {d,p,s}});
  const cnt=ds.filter(x=>x.s),planned=plan.filter(p=>p&&p.k!=='rest').length;
  const pct=cnt.length?cnt.reduce((a,x)=>a+x.s.pct,0)/cnt.length:null;
  const end=upTo&&upTo<addD(ws,6)?upTo:addD(ws,6);
  const W=strength().filter(w=>w.date>=ws&&w.date<=end);
  return {ds,pct,planned,full:cnt.filter(x=>x.s.pct>=.999).length,counted:cnt.length,
    sets:W.reduce((a,w)=>a+w.exercises.reduce((b,x)=>b+workSets(x),0),0),
    vol:W.reduce((a,w)=>a+num(w.volume),0),
    mins:W.reduce((a,w)=>a+num(w.mins),0)+cardio().filter(c=>c.date>=ws&&c.date<=end).reduce((a,c)=>a+num(c.mins),0)};
}
const pctTxt=p=>p==null?'–':Math.round(p*100)+'%';
const delta=(a,b,u)=>{if(!b&&!a)return '<span class="pd">–</span>';if(!b)return '<span class="pd up">new</span>';const d=a-b,c=d>0?'up':d<0?'down':'',v=u==='%'?Math.round(d*100)+' pts':Math.round(d/b*100)+'%';return `<span class="pd ${c}">${d>0?'▲ +':d<0?'▼ ':''}${d===0?'same':v}</span>`};
function pDayCell(x){
  const t=today(),rest=!x.p||x.p.k==='rest',st=rest?'rest':x.d>t?'fut':x.s.pct>=.999?'full':x.s.pct>0?'part':x.d===t?'now':'miss';
  const p=x.s?x.s.pct:0,mark=rest?'–':st==='fut'||st==='now'?'':st==='full'?'✓':st==='miss'?'✗':Math.round(p*100)+'%';
  return `<div class="pdc s-${st}${x.d===t?' today':''}" title="${esc(PDAY[(parse(x.d).getDay()+6)%7]+': '+pDesc(x.p)+(x.s?' · '+x.s.did+' of '+x.s.need+' '+x.s.unit:''))}"><span>${PDAY[(parse(x.d).getDay()+6)%7].slice(0,1)}</span><div class="pdr">${rest?'':ring(p,'var(--train)')}<b>${mark}</b></div><small>${esc(pShort(x.p))}</small></div>`;
}
/* Train tab card */
function planCard(){
  if(!planRec())return `<div class="card plan"><div class="row"><h2>Weekly plan</h2></div><p class="mute">Set what you'll train each day. Beyond checks off what you did, shows how much of each workout you finished and compares every week with the last.</p><button class="go full" data-act="plan-edit" style="margin-top:12px">Set my weekly plan</button></div>`;
  const t=today(),ws=monOf(t),w=scoreWeek(ws),i=(parse(t).getDay()+6)%7,tp=w.ds[i].p,ts=w.ds[i].s;
  const left=w.ds.filter(x=>x.d>t&&x.p&&x.p.k!=='rest').length;
  return `<div class="card plan"><div class="row"><h2>This week's plan</h2><button class="ghost" data-act="plan-edit">Edit plan</button></div>
  <div class="pweek">${w.ds.map(pDayCell).join('')}</div>
  <div class="psum"><b>${pctTxt(w.pct)}</b><span>of your plan done so far</span></div><p class="mute" style="margin:2px 0 0">${w.full} of ${w.counted} planned day${w.counted===1?'':'s'} fully done${left?` · ${left} still to come`:''}</p>
  <div class="bar"><i style="width:${w.pct==null?0:w.pct*100}%;background:var(--train)"></i></div>
  <div class="ptoday"><div><small>Today</small><b>${esc(pDesc(tp))}</b>${ts?`<span class="mute">${ts.did} of ${ts.need} ${ts.unit} done</span>`:''}</div>${tp&&tp.k==='gym'&&(!ts||ts.pct<1)?`<button class="go" data-act="plan-start">${ts&&ts.did?'Continue':'Start'}</button>`:tp&&tp.k==='cardio'&&(!ts||ts.pct<1)?`<button class="go" data-act="cardio">Log cardio</button>`:tp&&tp.k==='any'&&(!ts||ts.pct<1)?`<button class="go" data-act="start">Start</button>`:''}</div></div>`;
}
/* Progress tab section: week-to-week improvement */
function planProgress(){
  if(!planRec())return `<div class="card"><p class="mute">Set a weekly plan on the Train tab to see how much of it you finish each week and how each week compares with the last.</p><button class="ghost" data-act="plan-edit" style="margin-top:10px">Set my weekly plan</button></div>`;
  const t=today(),ws=monOf(t),lw=addD(ws,-7),dayN=(parse(t).getDay()+6)%7;
  const now=scoreWeek(ws),same=scoreWeek(lw,addD(lw,dayN)),last=scoreWeek(lw);
  const rows=Array.from({length:6},(_,k)=>addD(ws,-7*k)).map(w=>({w,s:scoreWeek(w)})).filter(x=>x.s&&x.s.counted);
  return `<div class="card"><h2>This week vs last week</h2><p class="mute">Compared with the same point last week (Mon to ${PDAY[dayN]})</p>
  <div class="pcmp">
   <div><small>Plan done</small><b>${pctTxt(now.pct)}</b>${delta(now.pct||0,same?.pct||0,'%')}</div>
   <div><small>Working sets</small><b>${now.sets}</b>${delta(now.sets,same?.sets||0)}</div>
   <div><small>Volume</small><b>${kfmt(now.vol)} kg</b>${delta(now.vol,same?.vol||0)}</div>
   <div><small>Training time</small><b>${Math.round(now.mins)} min</b>${delta(now.mins,same?.mins||0)}</div>
  </div><p class="note">Last week in full: ${pctTxt(last?.pct)} of the plan done, ${last?.sets||0} sets, ${kfmt(last?.vol||0)} kg.</p></div>
  <div class="card"><h2>Plan done, week by week</h2><svg class="chart" id="c-plan"></svg><p class="legend">Share of your planned training you finished each week · dashed line is 100%</p></div>
  <div class="card"><h2>Recent weeks</h2>${rows.length?`<div class="pwk"><div class="ph"><span>Week of</span><span>Done</span><span>Days</span><span>Sets</span><span>Volume</span></div>${rows.map((x,i)=>{const prev=rows[i+1]?.s;return `<div><span>${dm(x.w)}${x.w===ws?' <em>now</em>':''}</span><span><b>${pctTxt(x.s.pct)}</b>${prev?delta(x.s.pct||0,prev.pct||0,'%'):''}</span><span>${x.s.full}/${x.s.counted}</span><span>${x.s.sets}</span><span>${kfmt(x.s.vol)}</span></div>`}).join('')}</div>`:'<p class="mute">Nothing to compare yet.</p>'}</div>`;
}
function planChart(){
  if(!planRec())return;const ws=monOf(today()),wk=Array.from({length:8},(_,i)=>addD(ws,-7*(7-i)));
  chart('c-plan',{labels:wk.map(w=>{const d=parse(w);return d.getDate()+' '+MON[d.getMonth()]}),values:wk.map(w=>{const s=scoreWeek(w);return s&&s.pct!=null?Math.round(s.pct*100):null}),color:'var(--train)',unit:'%',goal:100,max:100,hi:7});
}
/* editor */
function openPlan(){
  if(!store)return;const cur=planFor(monOf(today()))||PDAY.map(()=>({k:'rest'}));
  const rts=[...all('routine').sort((a,b)=>(b.t||'').localeCompare(a.t||'')),...TPL];
  const val=p=>!p||p.k==='rest'?'rest':p.k==='any'?'any':p.k==='cardio'?'cardio':'r:'+(rts.find(r=>r.name===p.name)?.id||'keep');
  const opts=(p)=>{const v=val(p);return `<option value="rest" ${v==='rest'?'selected':''}>Rest</option><option value="any" ${v==='any'?'selected':''}>Any workout</option><option value="cardio" ${v==='cardio'?'selected':''}>Cardio</option>${v==='r:keep'?`<option value="r:keep" selected>${esc(p.name)}</option>`:''}${rts.length?`<optgroup label="Routines">${rts.map(r=>`<option value="r:${esc(r.id)}" ${v==='r:'+r.id?'selected':''}>${esc(r.name)}</option>`).join('')}</optgroup>`:''}`};
  const amt=p=>p&&p.k==='any'?p.sets:p&&p.k==='cardio'?p.mins:'';
  sheet(`<h2>Weekly plan</h2><p class="mute">Pick what you'll do each day. For a routine, the plan is its exercises and sets. For “Any workout” set how many working sets count as done, and for cardio how many minutes.</p>
  <form id="f-plan" class="pform">${PDAY.map((d,i)=>`<div class="prow"><b>${d}</b><select id="pl-${i}" data-i="${i}" aria-label="${d}">${opts(cur[i])}</select><label class="pamt" id="pa-${i}" ${cur[i]&&(cur[i].k==='any'||cur[i].k==='cardio')?'':'hidden'}><input id="pv-${i}" type="number" min="1" inputmode="numeric" value="${amt(cur[i])}" aria-label="${d} amount"><span id="pu-${i}">${cur[i]&&cur[i].k==='cardio'?'min':'sets'}</span></label></div>`).join('')}
  <div class="btns"><button class="go">Save plan</button>${planRec()?'<button type="button" class="ghost" data-act="plan-clear" style="color:var(--bad)">Remove plan</button>':''}</div></form>`,()=>{
    PDAY.forEach((_,i)=>{$('pl-'+i).onchange=e=>{const v=e.target.value,show=v==='any'||v==='cardio';$('pa-'+i).hidden=!show;$('pu-'+i).textContent=v==='cardio'?'min':'sets';if(show&&!$('pv-'+i).value)$('pv-'+i).value=v==='cardio'?30:15}});
    $('f-plan').onsubmit=e=>{e.preventDefault();
      const days=PDAY.map((_,i)=>{const v=$('pl-'+i).value,n=Math.max(1,Math.round(num($('pv-'+i).value))||0);
        if(v==='any')return {k:'any',sets:n||15};if(v==='cardio')return {k:'cardio',mins:n||30};
        if(v==='r:keep')return cur[i];if(v.startsWith('r:')){const r=findRoutine(v.slice(2));if(r)return {k:'gym',name:r.name,ex:r.ex.map(x=>({n:x.n,sets:x.sets||3}))}}
        return {k:'rest'}});
      const ws=monOf(today()),vs=(planRec()?.versions||[]).filter(x=>x.from<ws);vs.push({from:vs.length?ws:'0000-00-00',days});
      closeSheet();store.put('weekplan',{type:'weekplan',versions:vs,t:stamp()});toast?.('Weekly plan saved')}});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="plan-"]');if(!b)return;const a=b.dataset.act;
  if(a==='plan-edit')openPlan();
  else if(a==='plan-clear')ask('Remove your weekly plan? Your workouts stay, only the plan and its scores go.','Remove plan').then(ok=>ok&&store?.del('weekplan'));
  else if(a==='plan-start'){const p=planFor(monOf(today()))?.[(new Date().getDay()+6)%7];if(p&&p.k==='gym')startWorkout(p.name,p.ex)}});
