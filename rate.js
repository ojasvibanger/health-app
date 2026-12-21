/* Beyond: rate your own session.
   After a workout you give it an overall score out of 10. Below that are separate scores, also out of 10,
   for Effort, Result, Improvement and any categories you add yourself. The category scores never change
   the overall score: you set that one yourself.
   Saved on the workout as rating:{o:overall, c:{category:score}}. Your own categories live in 'ratecats'.
   Loaded after health.js (which makes HA) and before app2.js. */
const RCATS=['Effort','Result','Improvement'];
const myRateCats=()=>E.get('ratecats')?.list||[];
const rateCats=()=>[...RCATS,...myRateCats().filter(k=>!RCATS.includes(k))];
const rateOf=w=>w&&w.rating&&num(w.rating.o)>0?num(w.rating.o):0;
/* average overall rating per day, for days you rated a workout */
function ratingBy(){const m={};strength().forEach(w=>{const r=rateOf(w);if(r)(m[w.date]=m[w.date]||[]).push(r)});const o={};for(const d in m)o[d]=m[d].reduce((a,b)=>a+b,0)/m[d].length;return o}
function rateRow(id,key,label,cur,big){
  return `<div class="rrow${big?' rbig':''}"><div class="row"><b>${esc(label)}</b><span class="rv">${cur?cur+'<small>/10</small>':'–'}</span></div><div class="r10" role="group" aria-label="${esc(label)}, out of 10">${Array.from({length:10},(_,i)=>i+1).map(n=>`<button type="button" class="${n<=cur?'on':''}" data-act="rate" data-id="${esc(id)}" data-k="${esc(key)}" data-v="${n}" aria-pressed="${n===cur}" aria-label="${esc(label)} ${n} out of 10">${n}</button>`).join('')}</div></div>`}
function rateHTML(id,edit){const w=E.get(id);if(!w)return '';const r=w.rating||{},c=r.c||{},mine=myRateCats();
  const old=Object.keys(c).filter(k=>!rateCats().includes(k));/* scores for categories you've since removed */
  return `<div class="card rate" id="rate-box" data-id="${esc(id)}"><h3>Rate your session</h3><p class="mute">Your overall score out of 10. The categories are separate and don’t change it. Tap a score again to clear it.</p>
  ${rateRow(id,'','Overall',num(r.o),true)}
  <p class="lbl">Categories</p>
  ${rateCats().map(k=>rateRow(id,k,k,num(c[k]))).join('')}
  ${old.map(k=>rateRow(id,k,k+' (removed)',num(c[k]))).join('')}
  ${edit?`<div class="chips">${mine.map((k,i)=>`<button type="button" class="chip" data-act="rate-catdel" data-id="${esc(id)}" data-i="${i}" aria-label="Remove ${esc(k)}">${esc(k)} ✕</button>`).join('')}</div><p class="note">Tap one to remove it. Scores you already gave stay on those workouts.</p>`:''}
  <form class="radd" id="rc-f" data-id="${esc(id)}"><input id="rc-n" maxlength="24" placeholder="Add your own, e.g. Focus" aria-label="New category name" autocomplete="off"><button class="ghost">Add</button></form>
  ${mine.length?`<button type="button" class="ghost wide" data-act="rate-edit" data-id="${esc(id)}" data-on="${edit?1:''}">${edit?'Done':'Remove my categories'}</button>`:''}</div>`}
function rateRedraw(id,edit){const el=$('rate-box');if(el&&el.dataset.id===id)el.outerHTML=rateHTML(id,edit)}
HA['rate']=b=>{const id=b.dataset.id,w=E.get(id);if(!w||!store)return;const k=b.dataset.k,v=+b.dataset.v;
  const r={o:num(w.rating?.o),c:{...(w.rating?.c||{})}};
  if(!k)r.o=r.o===v?0:v;else if(num(r.c[k])===v)delete r.c[k];else r.c[k]=v;
  store.put(id,{...w,rating:r});rateRedraw(id)};
HA['rate-edit']=b=>rateRedraw(b.dataset.id,!b.dataset.on);
HA['rate-catdel']=b=>{const L=myRateCats().filter((_,i)=>i!==+b.dataset.i);store?.put('ratecats',{type:'ratecats',list:L});rateRedraw(b.dataset.id,L.length>0)};
document.addEventListener('submit',e=>{if(e.target.id!=='rc-f')return;e.preventDefault();
  const id=e.target.dataset.id,n=$('rc-n').value.trim().replace(/\s+/g,' ');if(!n)return;
  if(rateCats().some(k=>k.toLowerCase()===n.toLowerCase())){toast?.(n+' is already there');return}
  store?.put('ratecats',{type:'ratecats',list:[...myRateCats(),n]});rateRedraw(id)});

/* ---- shared workout helpers (used by app.js, app2.js and health.js at run time) ---- */
/* time-based sets: seconds, typed as 45 or 1:30 */
const parseSec=v=>{v=String(v??'').trim();if(!v)return 0;if(v.includes(':')){const [m,s]=v.split(':');return Math.round(num(m)*60+num(s))}return Math.round(num(v))};
const secTxt=s=>{s=Math.round(num(s));return s>=60?Math.floor(s/60)+':'+pad(s%60)+' min':s+' s'};
const setTxt=s=>(num(s.w)?r1(num(s.w))+' kg × ':'')+(num(s.sec)?secTxt(s.sec):num(s.r)+' reps');
/* how an exercise is logged: mode 'reps' or 'time', load 'w' (weight) or 'bw' (just body weight). Last time you did it wins. */
function exDefaults(n){const w=strength().filter(w=>w.exercises.some(x=>x.n===n&&x.mode)).sort((a,b)=>(b.start||0)-(a.start||0))[0];if(w){const x=w.exercises.find(x=>x.n===n);return {mode:x.mode||'reps',load:x.load||'w'}}
  const e=allEx().find(x=>x.n===n);return {mode:/plank|hold|hang|wall sit|l-sit/i.test(n)?'time':'reps',load:e&&e.e==='Bodyweight'?'bw':'w'}}
const newEx=(n,sets,mode,load)=>{const d=exDefaults(n);return {n,note:'',mode:mode||d.mode,load:load||d.load,sets:Array.from({length:sets||3},()=>({w:'',r:'',sec:'',t:'N',d:false}))}};
/* training goal: either workouts a week (tmode 'sessions', tsess) or rest days a week (tmode 'rest', trest) */
const tGoal=()=>{const rest=goals.tmode==='rest',n=rest?Math.min(7,Math.max(0,Math.round(num(goals.trest)))):Math.min(14,Math.max(1,Math.round(num(goals.tsess)||4)));return {rest,n,target:rest?7-n:n}};
/* how much training happened on a set of days: workouts in 'sessions' mode, days trained in 'rest' mode */
const trainDone=ds=>{const S=new Set(ds);if(tGoal().rest){const t=trained();return ds.filter(d=>t[d]).length}return [...strength(),...cardio()].filter(e=>S.has(e.date)).length};
