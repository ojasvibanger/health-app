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
/* splits: as many named weekly splits as you like; the active one is what each week is scored against.
   Record: {splits:[{id,name,days}],active,versions:[{from,sid,name,days}]}. Older plans become one split called "My split". */
const pState=()=>{const r=planRec();if(!r)return {splits:[],active:null,versions:[]};if(r.splits)return pclone(r);
  const v=r.versions||[],d=v.length?v[v.length-1].days:null;return {versions:pclone(v),splits:d?[{id:'s1',name:'My split',days:pclone(d)}]:[],active:d?'s1':null}};
const planVer=ws=>{const v=planRec()?.versions||[];if(!v.length)return null;let p=v[0];v.forEach(x=>{if(x.from<=ws)p=x});return p};
const activeName=()=>{const st=pState();return st.splits.find(s=>s.id===st.active)?.name||'My split'};
const pTrain=days=>days.filter(d=>d&&d.k!=='rest').length;
const pShort=p=>!p||p.k==='rest'?'Rest':p.k==='any'?'Any':p.k==='cardio'?'Cardio':(p.name||'Workout').replace(/\s+day$/i,'');
const pDesc=p=>!p||p.k==='rest'?'Rest day':p.k==='any'?`Any workout · ${p.sets} sets`:p.k==='cardio'?`Cardio · ${p.mins} min`:`${p.name||'Workout'} · ${p.ex.length} exercise${p.ex.length===1?'':'s'} · ${p.ex.reduce((a,x)=>a+(x.sets||3),0)} sets`;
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
  if(!planRec())return `<div class="card plan"><div class="row"><h2>Weekly plan</h2></div><p class="mute">Set what you'll train each day. Beyond checks off what you did, shows how much of each workout you finished and compares every week with the last.</p><button class="go full" data-act="plan-edit" style="margin-top:12px">Make my first split</button></div>`;
  const t=today(),ws=monOf(t),w=scoreWeek(ws),i=(parse(t).getDay()+6)%7,tp=w.ds[i].p,ts=w.ds[i].s;
  const left=w.ds.filter(x=>x.d>t&&x.p&&x.p.k!=='rest').length;
  return `<div class="card plan"><div class="row"><div class="phd"><small>This week · active split</small><h2>${esc(activeName())}</h2></div><div class="pbtns"><button class="ghost" data-act="plan-edit">Edit</button><button class="ghost" data-act="plan-splits">Splits</button></div></div>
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
  <div class="card"><h2>Recent weeks</h2>${rows.length?`<div class="pwk"><div class="ph"><span>Week of</span><span>Done</span><span>Days</span><span>Sets</span><span>Volume</span></div>${rows.map((x,i)=>{const prev=rows[i+1]?.s;return `<div><span>${dm(x.w)}${x.w===ws?' <em>now</em>':''}<small class="psn">${esc(planVer(x.w)?.name||'My split')}</small></span><span><b>${pctTxt(x.s.pct)}</b>${prev?delta(x.s.pct||0,prev.pct||0,'%'):''}</span><span>${x.s.full}/${x.s.counted}</span><span>${x.s.sets}</span><span>${kfmt(x.s.vol)}</span></div>`}).join('')}</div>`:'<p class="mute">Nothing to compare yet.</p>'}</div>`;
}
function planChart(){
  if(!planRec())return;const ws=monOf(today()),wk=Array.from({length:8},(_,i)=>addD(ws,-7*(7-i)));
  chart('c-plan',{labels:wk.map(w=>{const d=parse(w);return d.getDate()+' '+MON[d.getMonth()]}),values:wk.map(w=>{const s=scoreWeek(w);return s&&s.pct!=null?Math.round(s.pct*100):null}),color:'var(--train)',unit:'%',goal:100,max:100,hi:7});
}
/* editor: a draft of the week (pd) is edited day by day, then saved together */
let pd=null,pdi=0,ppk=new Set(),ppf='All';
const PFULL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const pclone=o=>JSON.parse(JSON.stringify(o));
const pRoutines=()=>[...all('routine').sort((a,b)=>(b.t||'').localeCompare(a.t||'')),...TPL];
let psid=null,pname='';
function openSplits(){
  if(!store)return;const st=pState();pd=null;
  sheet(`<h2>Your splits</h2><p class="mute">Make as many weekly splits as you like and name them. The active split is what each week is scored against. Switching only changes this week onwards.</p>
  <div class="pdays">${st.splits.map(s=>`<div class="splrow ${s.id===st.active?'on':''}"><button type="button" class="pdrow" data-act="plan-open" data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b><small>${pTrain(s.days)} training day${pTrain(s.days)===1?'':'s'} · ${s.days.map((d,i)=>d&&d.k!=='rest'?PDAY[i]:'').filter(Boolean).join(', ')||'all rest'}</small></span><i>›</i></button>${s.id===st.active?'<span class="tag pact">Active</span>':`<button type="button" class="ghost" data-act="plan-use" data-id="${esc(s.id)}">Use</button>`}</div>`).join('')||'<p class="mute">No splits yet.</p>'}</div>
  <button type="button" class="add" data-act="plan-new" style="color:var(--train)">${IC.plus} New split</button>`);
}
/* open the editor for a split; keep=true reopens the draft being edited */
function openPlan(keep,id){
  if(!store)return;const st=pState();
  if(!keep){const s=st.splits.find(x=>x.id===(id||st.active));
    if(s){psid=s.id;pname=s.name;pd=pclone(s.days)}else{psid='s'+uid();pname=st.splits.length?'Split '+(st.splits.length+1):'My split';pd=PDAY.map(()=>({k:'rest'}))}}
  const saved=st.splits.some(s=>s.id===psid),act=st.active===psid||!st.splits.length;
  sheet(`<div id="ps-ed">${st.splits.length?'<button type="button" class="ghost pback" data-act="plan-splits">‹ Splits</button>':''}<h2>${saved?'Edit split':'New split'}</h2>
  <label style="margin-top:10px">Split name<input id="ps-name" value="${esc(pname)}" placeholder="e.g. Push Pull Legs" autocomplete="off"></label>
  <p class="mute" style="margin-top:12px">Tap a day to choose its exercises, sets and reps, or make it cardio or a rest day.</p>
  <div class="pdays">${pd.map((p,i)=>`<button type="button" class="pdrow" data-act="plan-day" data-i="${i}"><b>${PDAY[i]}</b><span><b>${esc(p.k==='gym'?p.name||'Workout':pShort(p))}</b><small>${esc(p.k==='gym'?p.ex.map(x=>x.n).join(', ')||'No exercises yet':pDesc(p))}</small></span><i>›</i></button>`).join('')}</div>
  <div class="btns">${act?`<button class="go" data-act="plan-save">Save split</button>`:`<button class="go" data-act="plan-save" data-use="1">Save and use this split</button><button class="ghost" data-act="plan-save">Save without using it</button>`}
  ${saved?`<button type="button" class="ghost" data-act="plan-dup">Duplicate split</button><button type="button" class="ghost" data-act="plan-del" style="color:var(--bad)">Delete split</button>`:''}</div></div>`);
}
function pSyncName(){const el=$('ps-name');if(el)pname=el.value.trim()}
/* make split `id` the active one from this week on */
function pActivate(st,id){const s=st.splits.find(x=>x.id===id);if(!s)return;st.active=id;
  const ws=monOf(today()),vs=(st.versions||[]).filter(x=>x.from<ws);vs.push({from:vs.length?ws:'0000-00-00',sid:s.id,name:s.name,days:pclone(s.days)});st.versions=vs}
function pSave(st,msg){closeSheet();pd=null;store.put('weekplan',{type:'weekplan',splits:st.splits,active:st.active,versions:st.versions,t:stamp()});if(msg)toast?.(msg)}
function savePlan(use){pSync();pSyncName();
  const days=pd.map(p=>p.k==='gym'&&!p.ex.length?{k:'rest'}:p.k==='gym'?{k:'gym',name:p.name||'Workout',ex:p.ex.map(x=>({n:x.n,sets:Math.max(1,x.sets||3),reps:x.reps||''}))}:p.k==='any'?{k:'any',sets:p.sets||15}:p.k==='cardio'?{k:'cardio',mins:p.mins||30}:{k:'rest'});
  const st=pState(),name=pname||'My split',s=st.splits.find(x=>x.id===psid);
  if(s){s.name=name;s.days=days}else st.splits.push({id:psid,name,days});
  if(use||st.active===psid||!st.active)pActivate(st,psid);
  pSave(st,st.active===psid?`${name} saved and active`:`${name} saved`)}
/* copy whatever is typed in the day editor into the draft */
function pSync(){const p=pd[pdi];if(!p||!$('pd-day'))return;
  if(p.k==='gym'){p.name=($('pd-name')?.value||'').trim();p.ex.forEach((x,j)=>{const r=$('pr-'+j)?.value.trim();x.reps=r||''})}
  if(p.k==='any')p.sets=Math.max(1,Math.round(num($('pd-amt')?.value))||15);
  if(p.k==='cardio')p.mins=Math.max(1,Math.round(num($('pd-amt')?.value))||30)}
function openPlanDay(i){
  pdi=i;const p=pd[i],k=p.k,tot=k==='gym'?p.ex.reduce((a,x)=>a+(x.sets||3),0):0;
  const seg=[['gym','Workout'],['cardio','Cardio'],['any','Any workout'],['rest','Rest']].map(([v,l])=>`<button type="button" class="${k===v?'on':''}" data-act="plan-kind" data-k="${v}" aria-pressed="${k===v}">${l}</button>`).join('');
  let body='';
  if(k==='gym'){const rts=pRoutines();body=`<label class="full" style="margin-top:12px">Workout name<input id="pd-name" value="${esc(p.name||'')}" placeholder="e.g. Chest and arms" autocomplete="off"></label>
   ${rts.length?`<label style="margin-top:10px">Start from a routine<select id="pd-from"><option value="">Choose a routine to copy its exercises…</option>${rts.map(r=>`<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}</select></label>`:''}
   <div class="row" style="margin-top:16px"><h3 style="margin:0">Exercises</h3><span class="mute">${p.ex.length} exercise${p.ex.length===1?'':'s'} · ${tot} sets</span></div>
   <div class="pexl">${p.ex.length?p.ex.map((x,j)=>`<div class="pex"><div class="pexn"><b>${esc(x.n)}</b><small>${esc(muscleOf(x.n))}</small></div>
    <div class="stp"><button type="button" data-act="plan-set" data-j="${j}" data-d="-1" aria-label="Fewer sets" ${x.sets<=1?'disabled':''}>−</button><b>${x.sets}<small>sets</small></b><button type="button" data-act="plan-set" data-j="${j}" data-d="1" aria-label="More sets">+</button></div>
    <input id="pr-${j}" class="preps" value="${esc(x.reps||'')}" placeholder="reps" inputmode="text" aria-label="Target reps for ${esc(x.n)}">
    <div class="pexb">${j>0?`<button type="button" class="x" data-act="plan-up" data-j="${j}" aria-label="Move up">↑</button>`:''}<button type="button" class="x" data-act="plan-rmex" data-j="${j}" aria-label="Remove ${esc(x.n)}">${IC.x}</button></div></div>`).join(''):'<p class="mute">No exercises yet. Add the ones you want to do this day.</p>'}</div>
   <button type="button" class="add" data-act="plan-pick" style="color:var(--train)">${IC.plus} Add exercises</button>
   <p class="note">Reps are optional targets, like 8 or 8-12. They're filled in for you when you start this workout.</p>`}
  else if(k==='any')body=`<label style="margin-top:14px">Working sets that count as done<input id="pd-amt" type="number" min="1" inputmode="numeric" value="${p.sets||15}"></label><p class="note">Any exercises count. Use this when you don't want to fix the exercises.</p>`;
  else if(k==='cardio')body=`<label style="margin-top:14px">Minutes of cardio<input id="pd-amt" type="number" min="1" inputmode="numeric" value="${p.mins||30}"></label>`;
  else body=`<p class="mute" style="margin-top:14px">Nothing planned. Rest days don't count towards your score.</p>`;
  sheet(`<div id="pd-day"><button type="button" class="ghost pback" data-act="plan-back">‹ Week</button><h2>${PFULL[i]}</h2><div class="cseg pkind">${seg}</div>${body}
  <div class="btns"><button type="button" class="go" data-act="plan-back">Done</button>${k!=='rest'?`<button type="button" class="ghost" data-act="plan-copy">Copy ${PDAY[i]} to another day</button>`:''}</div></div>`,()=>{
    const f=$('pd-from');if(f)f.onchange=()=>{const r=findRoutine(f.value);if(!r)return;pSync();pd[i].ex=r.ex.map(x=>({n:x.n,sets:x.sets||3,reps:''}));if(!pd[i].name)pd[i].name=r.name;openPlanDay(i)}});
}
function openPlanCopy(){pSync();sheet(`<h2>Copy ${PFULL[pdi]} to…</h2><div class="menu">${PDAY.map((d,j)=>j===pdi?'':`<button data-act="plan-copyto" data-j="${j}">${PFULL[j]}<small class="mute"> · now ${esc(pShort(pd[j]))}</small></button>`).join('')}</div><button class="ghost wide" data-act="plan-day" data-i="${pdi}" style="margin-top:10px">Cancel</button>`)}
function openPlanPick(){pSync();ppk=new Set();ppf='All';
  sheet(`<h2>Add exercises</h2><p class="mute">${PFULL[pdi]}</p><input id="pp-q" type="search" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off" style="margin-top:8px"><div class="chips" id="pp-f"></div><div id="pp-list" class="pk"></div><div class="btns"><button class="go" id="pp-add" data-act="plan-pkok" disabled>Add exercises</button><button class="ghost" data-act="plan-day" data-i="${pdi}">Cancel</button></div>`,()=>{$('pp-q').addEventListener('input',drawPlanPick);drawPlanPick()})}
function drawPlanPick(){
  const q=($('pp-q')?.value||'').trim().toLowerCase(),mine=E.get('customex')?.list||[],mineN=new Set(mine.map(x=>x.n)),inDay=new Set(pd[pdi].ex.map(x=>x.n));
  $('pp-f').innerHTML=['All',...(mine.length?['Mine']:[]),...GROUPS].map(g=>`<button type="button" class="chip ${g===ppf?'on':''}" data-act="plan-pf" data-v="${g}">${g}</button>`).join('');
  const L=allEx().filter(x=>(ppf==='All'||(ppf==='Mine'?mineN.has(x.n):x.m===ppf))&&x.n.toLowerCase().includes(q));
  $('pp-list').innerHTML=L.map(x=>`<button type="button" class="pki ${ppk.has(x.n)?'on':''}" data-act="plan-pk" data-n="${esc(x.n)}">${exThumb(x.n)}<span style="flex:1"><b>${esc(x.n)}</b><small>${esc(x.m)} · ${esc(x.e)}${inDay.has(x.n)?' · already in this day':''}</small></span><i>${IC.check}</i></button>`).join('')||'<p class="mute">No exercises match. You can create your own on the Train tab.</p>';
  const b=$('pp-add');b.disabled=!ppk.size;b.textContent=ppk.size?`Add ${ppk.size} exercise${ppk.size>1?'s':''}`:'Add exercises'}
/* start today's planned workout, with target reps filled in */
function startPlanned(){const p=planFor(monOf(today()))?.[(new Date().getDay()+6)%7];if(!p||p.k!=='gym')return;
  const had=live;startWorkout(p.name,p.ex);
  if(!had&&live){live.ex.forEach((x,i)=>{if(x.mode==='time')return;const r=p.ex[i]?.reps;const n=parseInt(r,10);if(n>0)x.sets.forEach(s=>{if(!s.r)s.r=String(n)})});renderLive();saveLive()}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="plan-"]');if(!b)return;const a=b.dataset.act,j=+b.dataset.j;
  switch(a){
    case 'plan-edit':openPlan();break;
    case 'plan-splits':openSplits();break;
    case 'plan-open':openPlan(false,b.dataset.id);break;
    case 'plan-new':psid=null;openPlan(false,'__new');break;
    case 'plan-use':{const st=pState();pActivate(st,b.dataset.id);pSave(st,`Now using ${st.splits.find(s=>s.id===b.dataset.id)?.name}`);break}
    case 'plan-save':savePlan(!!b.dataset.use);break;
    case 'plan-dup':pSyncName();psid='s'+uid();pname=(pname||'Split')+' copy';pd=pclone(pd);openPlan(true);toast?.('Copy made. Save it to keep it.');break;
    case 'plan-del':{const st=pState(),s=st.splits.find(x=>x.id===psid);if(!s){openSplits();break}
      ask(st.splits.length>1?`Delete the split “${s.name}”? Your workouts and past scores stay.`:`Delete “${s.name}”? It's your only split, so your weekly plan and its scores will be removed. Your workouts stay.`,'Delete split').then(ok=>{if(!ok)return;
        if(st.splits.length<=1){store?.del('weekplan');return}
        st.splits=st.splits.filter(x=>x.id!==psid);if(st.active===psid)pActivate(st,st.splits[0].id);pSave(st,'Split deleted')});break}
    case 'plan-start':startPlanned();break;
    case 'plan-day':if($('pd-day'))pSync();pSyncName();openPlanDay(+b.dataset.i);break;
    case 'plan-back':pSync();openPlan(true);break;
    case 'plan-kind':{pSync();const k=b.dataset.k,p=pd[pdi];if(p.k===k)break;pd[pdi]=k==='gym'?{k:'gym',name:p.name||'',ex:p.ex||[]}:k==='any'?{k:'any',sets:15,ex:p.ex,name:p.name}:k==='cardio'?{k:'cardio',mins:30,ex:p.ex,name:p.name}:{k:'rest',ex:p.ex,name:p.name};if(k==='gym'&&!pd[pdi].ex)pd[pdi].ex=[];openPlanDay(pdi);break}
    case 'plan-set':{pSync();const x=pd[pdi].ex[j];x.sets=Math.max(1,Math.min(20,(x.sets||3)+ +b.dataset.d));openPlanDay(pdi);break}
    case 'plan-rmex':pSync();pd[pdi].ex.splice(j,1);openPlanDay(pdi);break;
    case 'plan-up':{pSync();const L=pd[pdi].ex;[L[j-1],L[j]]=[L[j],L[j-1]];openPlanDay(pdi);break}
    case 'plan-pick':openPlanPick();break;
    case 'plan-pf':ppf=b.dataset.v;drawPlanPick();break;
    case 'plan-pk':{const n=b.dataset.n;ppk.has(n)?ppk.delete(n):ppk.add(n);drawPlanPick();break}
    case 'plan-pkok':ppk.forEach(n=>pd[pdi].ex.push({n,sets:3,reps:''}));openPlanDay(pdi);break;
    case 'plan-copy':openPlanCopy();break;
    case 'plan-copyto':{const s=pclone(pd[pdi]);pd[j]=s;toast?.(`Copied to ${PFULL[j]}`);openPlanDay(pdi);break}
  }});

