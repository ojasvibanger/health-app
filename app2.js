/* Fit log, part 2 of 2 (part 1 is app.js) */
/* ================= live workout ================= */
function startWorkout(name,ex){
  if(!store)return;
  const go=()=>{const h=new Date().getHours();
    live={id:uid(),name:name||(h<12?'Morning':h<17?'Afternoon':'Evening')+' workout',start:Date.now(),ex:ssFix((ex||[]).map(x=>({...newEx(x.n,x.sets,x.mode,x.load),ss:x.ss||''})))};
    closeSheet();openLive();saveLive();if(!live.ex.length)pickExercises()};
  if(live)ask('You have a workout in progress. Discard it and start a new one?','Discard and start new').then(ok=>ok&&go());else go();
}
function openLive(){if(!live)return;renderLive();$('live').hidden=false;document.body.classList.add('lock');mini()}
function minimizeLive(){$('live').hidden=true;if($('sheet').hidden)document.body.classList.remove('lock');render()}
function discardLive(){live=null;rest.on=false;tickRest();store?.del('active',true);$('live').hidden=true;document.body.classList.remove('lock');render()}
function mini(){const m=$('mini');const show=!!live&&$('live').hidden;m.hidden=!show;if(show)m.innerHTML=`<span>${esc(live.name)}</span><span><b id="mini-t">${dur(Date.now()-live.start)}</b> · Resume</span>`}
function renderLive(){
  $('live').innerHTML=`<div class="lhead"><button class="icon" data-act="live-min" aria-label="Minimise workout">${IC.down}</button><div class="lst"><div><b id="l-time">${dur(Date.now()-live.start)}</b><span>Duration</span></div><div><b id="l-vol">0</b><span>Volume</span></div><div><b id="l-sets">0</b><span>Sets</span></div></div><button class="go" data-act="live-finish">Finish</button></div>
  <div class="lbody"><input id="l-name" class="lname" value="${esc(live.name)}" aria-label="Workout name" autocomplete="off">
  <div id="l-ex">${live.ex.map((x,i)=>exBlock(i)).join('')}</div>
  ${live.ex.length?'':'<p class="mute center" style="margin:30px 0">Add your first exercise to get going.</p>'}
  <button class="big" data-act="live-add">${IC.plus} Add exercise</button>
  <button class="ghost wide danger" data-act="live-discard">Discard workout</button></div>`;
  liveStats();
}
function exBlock(i){
  const x=live.ex[i],prev=prevSets(x.n),best=bestE1(x.n,live.start),tm=x.mode==='time',bw=x.load==='bw';
  const sg=x.ss?ssInfo(live.ex)[x.ss]:null,nx=live.ex[i+1];
  return `<div class="exb${sg?' ss':''}${sg&&nx&&nx.ss===x.ss?' ssnext':''}" id="ex-${i}"${sg?` style="--ssc:${sg.c}"`:''}>${sg?`<span class="sstag">Superset ${sg.l}</span>`:''}<div class="exh"><div class="exhl">${exThumb(x.n,'sm')}<div><h3>${esc(x.n)}</h3><small>${esc(muscleOf(x.n))}${best?` · best est. 1RM ${r1(best)} kg`:''}</small></div></div><button class="x" data-act="ex-menu" data-ei="${i}" aria-label="Options for ${esc(x.n)}">${IC.dots}</button></div>
  <input class="exnote" data-ei="${i}" data-f="note" placeholder="Add a note" value="${esc(x.note||'')}" aria-label="Note for ${esc(x.n)}" autocomplete="off">
  <div class="exopt">${exSeg(i,'ex-mode',[['reps','Reps'],['time','Time']],tm?'time':'reps')}${exSeg(i,'ex-load',[['w','Weight'],['bw','Bodyweight']],bw?'bw':'w')}</div>
  <div class="srow sh"><span>Set</span><span>Previous</span><span>${bw?'Load':'kg'}</span><span>${tm?'Secs':'Reps'}</span><span></span></div>
  ${x.sets.map((s,j)=>{const p=prev[j],q=x.sets[j-1];const pw=p?(num(p.w)||''):(q?q.w:''),pr=tm?(p?(num(p.sec)||''):(q?q.sec:'')):(p?(num(p.r)||''):(q?q.r:''));
    return `<div class="srow ${s.d?'done':''}" data-ei="${i}" data-si="${j}"><button class="stype t-${s.t}" data-act="set-type" aria-label="Set type, tap to change">${setLabel(x.sets,j)}</button><button class="prev" data-act="set-prev" ${p?'':'disabled'}>${p?(num(p.w)?r1(num(p.w))+' × ':'')+(num(p.sec)?secTxt(p.sec):num(p.r)):'—'}</button>${bw?'<span class="bwc" aria-label="Body weight">BW</span>':`<input data-f="w" inputmode="decimal" placeholder="${esc(pw)}" value="${esc(s.w)}" aria-label="Weight in kg, set ${j+1}" autocomplete="off">`}<input data-f="${tm?'sec':'r'}" inputmode="numeric" placeholder="${esc(pr)}" value="${esc(tm?(s.sec||''):s.r)}" aria-label="${tm?'Seconds':'Reps'}, set ${j+1}" autocomplete="off"><button class="chk" data-act="set-done" aria-label="Mark set ${j+1} done">${IC.check}</button></div>`}).join('')}
  <button class="addset" data-act="set-add" data-ei="${i}">${IC.plus} Add set</button></div>`;
}
const exSeg=(i,act,opts,cur)=>`<div class="cseg" role="group">${opts.map(([v,l])=>`<button type="button" class="${v===cur?'on':''}" data-act="${act}" data-ei="${i}" data-v="${v}" aria-pressed="${v===cur}">${l}</button>`).join('')}</div>`;
function liveStats(){if(!live)return;let v=0,n=0;live.ex.forEach(x=>x.sets.forEach(s=>{if(s.d){n++;if(s.t!=='W'&&x.mode!=='time'&&x.load!=='bw')v+=num(s.w)*num(s.r)}}));if($('l-vol')){$('l-vol').textContent=kfmt(v)+' kg';$('l-sets').textContent=n}}
function redrawEx(i){const el=$('ex-'+i);if(el)el.outerHTML=exBlock(i)}
$('live').addEventListener('input',e=>{const t=e.target;if(!live)return;
  if(t.id==='l-name'){live.name=t.value;saveLive();return}
  const f=t.dataset.f;if(!f)return;
  if(f==='note'){live.ex[+t.dataset.ei].note=t.value;saveLive();return}
  const row=t.closest('.srow'),i=+row.dataset.ei,j=+row.dataset.si;
  live.ex[i].sets[j][f]=t.value.replace(',','.');
  const nx=row.nextElementSibling;if(nx?.classList.contains('srow')&&!prevSets(live.ex[i].n)[j+1]){const ni=nx.querySelector(`[data-f=${f}]`);if(ni)ni.placeholder=t.value}
  liveStats();saveLive();
});
/* swipe a set row left to remove that set */
let sw=null;
$('live').addEventListener('touchstart',e=>{const row=e.target.closest('.srow:not(.sh)');sw=row&&e.touches.length===1?{row,x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,on:false}:null},{passive:true});
$('live').addEventListener('touchmove',e=>{if(!sw)return;const dx=e.touches[0].clientX-sw.x,dy=e.touches[0].clientY-sw.y;
  if(!sw.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){sw=null;return}if(dx<-12&&Math.abs(dx)>Math.abs(dy))sw.on=true;else return}
  sw.dx=Math.min(0,dx);sw.row.style.transform=`translateX(${sw.dx}px)`;sw.row.style.background=sw.dx<-90?'color-mix(in srgb,var(--bad) 30%,transparent)':''},{passive:true});
$('live').addEventListener('touchend',()=>{if(!sw)return;const {row,dx,on}=sw;sw=null;if(!on)return;
  if(dx<-90&&live){const i=+row.dataset.ei,j=+row.dataset.si;row.style.transition='transform .18s,opacity .18s';row.style.transform='translateX(-110%)';row.style.opacity='0';
    setTimeout(()=>{live.ex[i]?.sets.splice(j,1);redrawEx(i);liveStats();saveLive()},180)}
  else{row.style.transition='transform .18s';row.style.transform='';row.style.background='';setTimeout(()=>row.style.transition='',200)}});
function toggleDone(i,j,row){
  const x=live.ex[i],s=x.sets[j],rf=x.mode==='time'?'sec':'r';
  if(!s.d){const wi=row.querySelector('[data-f=w]'),ri=row.querySelector(`[data-f=${rf}]`);
    if(wi&&(s.w??'')===''&&wi.placeholder){s.w=wi.placeholder;wi.value=s.w}
    if((s[rf]??'')===''&&ri.placeholder){s[rf]=ri.placeholder;ri.value=s[rf]}
    if(!((rf==='sec'?parseSec(s.sec):num(s.r))>0)){ri.focus();row.classList.remove('shake');void row.offsetWidth;row.classList.add('shake');return}
    s.d=true;row.classList.add('done');
    const prior=bestE1(live.ex[i].n,live.start);
    if(prior&&e1(s)>prior+.01)toast('New record on '+live.ex[i].n+'!');
    if(ssSkipRest(i)){rest.on=false;tickRest();toast('Next: '+live.ex[i+1].n)}else startRest(s.t==='W'?Math.min(60,num(goals.rest)):num(goals.rest));
  }else{s.d=false;row.classList.remove('done')}
  liveStats();saveLive();
}
function toast(t){const el=document.createElement('div');el.textContent=t;el.setAttribute('role','status');el.style.cssText='position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 72px);transform:translateX(-50%);z-index:90;background:var(--train);color:#fff;font-weight:700;padding:10px 16px;border-radius:14px;box-shadow:0 8px 24px rgb(0 0 0/.3);max-width:90vw';document.body.append(el);setTimeout(()=>el.remove(),2600)}
let picked=new Set(),pickF='All';
function pickExercises(add){
  if(add==null){picked=new Set();pickF='All'}else if(add){picked.add(add);pickF='All'}
  sheet(`<h2>Add exercises</h2><input id="pk-q" type="search" placeholder="Search exercises" aria-label="Search exercises" autocomplete="off" style="margin-top:8px"><div class="chips" id="pk-f"></div><div id="pk-list" class="pk"></div><button class="go wide sticky" id="pk-add" data-act="pick-add" disabled>Add exercises</button>`,()=>{$('pk-q').addEventListener('input',drawPick);drawPick()});
}
function drawPick(){
  const raw=($('pk-q')?.value||'').trim(),q=raw.toLowerCase();
  const mine=E.get('customex')?.list||[];
  $('pk-f').innerHTML=['All',...(mine.length?['Mine']:[]),...GROUPS].map(g=>`<button class="chip ${g===pickF?'on':''}" data-act="pick-f" data-v="${g}">${g}</button>`).join('');
  const mineN=new Set(mine.map(x=>x.n));const L=allEx().filter(x=>(pickF==='All'||(pickF==='Mine'?mineN.has(x.n):x.m===pickF))&&x.n.toLowerCase().includes(q));
  const used=new Set(live?live.ex.map(x=>x.n):[]);
  $('pk-list').innerHTML=(raw?'':`<button class="pki new" data-act="ex-new" data-from="pick">${IC.plus} Create your own exercise</button>`)+L.map(x=>`<button class="pki ${picked.has(x.n)?'on':''}" data-act="pick" data-n="${esc(x.n)}">${exThumb(x.n)}<span style="flex:1"><b>${esc(x.n)}</b><small>${esc(x.m)} · ${esc(x.e)}${mineN.has(x.n)?' · yours':''}${used.has(x.n)?' · in this workout':''}</small></span><i>${IC.check}</i></button>`).join('')
    +(raw&&!allEx().some(x=>x.n.toLowerCase()===q)?`<button class="pki new" data-act="pick-new">${IC.plus} Create “${esc(raw)}”</button>`:'')
    +(!L.length&&!raw?'<p class="mute">No exercises in this group.</p>':'');
  pickBtn();
}
function pickBtn(){const b=$('pk-add');if(!b)return;b.disabled=!picked.size;b.textContent=picked.size?`Add ${picked.size} exercise${picked.size>1?'s':''}`:'Add exercises'}
function addPicked(){if(!live)return;const nw=[...picked].map(n=>newEx(n,3));live.ex.push(...nw);ssAfterAdd(nw);const k=Math.max(0,live.ex.indexOf(nw[0]));closeSheet();renderLive();saveLive();setTimeout(()=>$('ex-'+k)?.scrollIntoView({behavior:'smooth',block:'start'}),50)}
function exMenu(i){const x=live.ex[i];sheet(`<h2>${esc(x.n)}</h2><div class="menu">${i>0?`<button data-act="ex-up" data-ei="${i}">Move up</button>`:''}${i<live.ex.length-1?`<button data-act="ex-down" data-ei="${i}">Move down</button>`:''}${x.ss?`<button data-act="ss-leave" data-ei="${i}">Remove from superset</button>`:''}<button data-act="ss-menu" data-ei="${i}">${x.ss?'Add to this superset':'Superset with…'}</button><button class="danger" data-act="ex-rm" data-ei="${i}">Remove exercise</button></div>${x.sets.length?`<p class="lbl">Remove a set</p><div class="menu">${x.sets.map((s,j)=>`<button class="danger" data-act="ex-rmset" data-ei="${i}" data-si="${j}">Set ${setLabel(x.sets,j)}${(s.w||s.r||s.sec)?` · ${esc([s.w&&x.load!=='bw'?s.w+' kg':'',x.mode==='time'?(s.sec?secTxt(parseSec(s.sec)):''):(s.r?s.r+' reps':'')].filter(Boolean).join(' × '))}`:''}${s.d?' · done':''}</button>`).join('')}</div><p class="note">Tip: you can also swipe a set left to remove it.</p>`:''}`)}
function exAction(a,i,sj){const L=live.ex;if(a==='ex-up'&&i>0)[L[i-1],L[i]]=[L[i],L[i-1]];if(a==='ex-down'&&i<L.length-1)[L[i+1],L[i]]=[L[i],L[i+1]];if(a==='ex-rmset')L[i].sets.splice(sj,1);if(a==='ex-rm')L.splice(i,1);ssFix(L);closeSheet();renderLive();saveLive()}
function finish(){
  if(!live)return;
  const ex=live.ex.map(x=>{const tm=x.mode==='time',bw=x.load==='bw';return {n:x.n,note:x.note||'',ss:x.ss||'',mode:tm?'time':'reps',load:bw?'bw':'w',sets:x.sets.filter(s=>s.d).map(s=>tm?{w:bw?0:num(s.w),sec:parseSec(s.sec),t:s.t||'N'}:{w:bw?0:num(s.w),r:num(s.r),t:s.t||'N'})}}).filter(x=>x.sets.length);ssFix(ex);
  if(!ex.length){ask('No sets ticked off yet. Tick the sets you did, or discard this workout.','Discard workout').then(ok=>ok&&discardLive());return}
  const end=Date.now(),mins=Math.max(1,Math.round((end-live.start)/60000));
  const prs=[];ex.forEach(x=>{const prior=bestE1(x.n,live.start),b=Math.max(0,...x.sets.map(e1));if(prior&&b>prior+.01)prs.push({n:x.n,e1:r1(b),prev:r1(prior)})});
  const id=live.id,rec={type:'workout',name:live.name.trim()||'Workout',date:fmt(new Date(live.start)),start:live.start,end,mins,exercises:ex,volume:ex.reduce((a,x)=>a+volOf(x.sets),0),sets:ex.reduce((a,x)=>a+x.sets.length,0),prs,t:stamp()};
  live=null;rest.on=false;tickRest();$('live').hidden=true;
  store.put(id,rec,true);store.del('active',true);render();showSummary({...rec,id});
}
function showSummary(w){
  const n=strength().length,tr=trained(),now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  let wk=0;for(let j=0;j<7;j++)if(tr[fmt(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+j))])wk++;
  sheet(`<div class="done-hero">${IC.check}</div><h2 class="center">Workout #${n} done</h2><p class="mute center">${esc(w.name)} · ${wk} training day${wk===1?'':'s'} this week</p>
  <div class="stats" style="margin-top:14px">${stat('Duration',durWords(w.mins))}${stat('Volume',kfmt(w.volume)+' kg')}${stat('Sets',w.sets)}${stat('Records',w.prs.length)}</div>
  ${w.prs.length?`<div class="card prs"><div class="row" style="justify-content:flex-start">${IC.trophy}<h3>New personal records</h3></div>${w.prs.map(p=>`<p><b>${esc(p.n)}</b>: est. 1RM ${p.e1} kg <span class="mute">(was ${p.prev})</span></p>`).join('')}</div>`:''}
  ${rateHTML(w.id)}
  <h3 style="margin-top:6px">Muscles worked</h3>${musBars(muscleSets([w]))}
  <div class="btns"><button class="go" data-act="sheet-close">Done</button><button class="ghost" data-act="w-routine" data-id="${esc(w.id)}">Save as routine</button></div>`);
}

/* ================= rest timer ================= */
let rest={end:0,total:1,on:false},ac=null;
function startRest(sec){if(!(sec>0))return;rest={end:Date.now()+sec*1000,total:sec*1000,on:true};try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume?.()}catch(e){}tickRest()}
function adjRest(v){if(!v){rest.on=false;tickRest();return}rest.end+=v*1000;rest.total=Math.max(1000,rest.total+v*1000);if(rest.end<=Date.now())rest.on=false;tickRest()}
function beep(){try{if(ac){[0,.25].forEach(d=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.setValueAtTime(.25,ac.currentTime+d);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d+.2);o.connect(g).connect(ac.destination);o.start(ac.currentTime+d);o.stop(ac.currentTime+d+.22)})}}catch(e){}try{navigator.vibrate?.([200,100,200])}catch(e){}}
function tickRest(){const el=$('rest');if(!rest.on){el.hidden=true;return}const left=rest.end-Date.now();if(left<=0){rest.on=false;el.hidden=true;beep();toast('Rest over. Next set!');return}el.hidden=false;$('rest-t').textContent=dur(left+999);$('rest-bar').style.width=Math.min(100,left/rest.total*100)+'%'}
function tick(){if(live){const t=dur(Date.now()-live.start);const a=$('l-time'),b=$('mini-t');if(a)a.textContent=t;if(b)b.textContent=t}if(rest.on)tickRest()}

/* ================= water & sample ================= */
function setWater(d,ml){if(!store)return;ml=Math.round(Math.max(0,Math.min(15000,ml)));store.put('water-'+d,{type:'water',date:d,ml,t:stamp()})}
async function loadSample(){
  if(!store)return;const P=[],add=(id,o)=>P.push(store.put(id,{...o,sample:true},true));
  const d=days(28),BASE={'Bench Press':50,'Overhead Press':30,'Incline Dumbbell Press':16,'Lateral Raise':7,'Triceps Pushdown':20,'Deadlift':80,'Pull-up':0,'Barbell Row':45,'Face Pull':15,'Barbell Curl':20,'Squat':60,'Romanian Deadlift':50,'Leg Press':100,'Leg Curl':30,'Calf Raise':40};
  let k=0;const best={};
  d.forEach((day,i)=>{const dow=parse(day).getDay(),wn=Math.floor(i/7);
    if([1,3,5].includes(dow)&&day<today()){const r=TPL[k%3];k++;const start=parse(day).getTime()+(18*60+((i*13)%40))*60000;
      const ex=r.ex.map(x=>{const b=BASE[x.n]??20,w=b?b+(b>=40?2.5:1)*wn:0,sets=[];if(b>=40)sets.push({w:Math.round(w*.5/2.5)*2.5,r:10,t:'W'});for(let s=0;s<3;s++)sets.push({w,r:b?(s<2?8:7):Math.max(4,8-s+wn),t:'N'});return {n:x.n,note:'',sets}});
      const prs=[];ex.forEach(x=>{const b=Math.max(...x.sets.map(e1));if(best[x.n]&&b>best[x.n]+.01)prs.push({n:x.n,e1:r1(b),prev:r1(best[x.n])});best[x.n]=Math.max(best[x.n]||0,b)});
      const mins=50+((i*7)%16);add(uid(),{type:'workout',name:r.name,date:day,start,end:start+mins*60000,mins,exercises:ex,volume:ex.reduce((a,x)=>a+volOf(x.sets),0),sets:ex.reduce((a,x)=>a+x.sets.length,0),prs,t:new Date(start).toISOString()})}
    if(dow===6&&day<=today())add(uid(),{type:'cardio',date:day,kind:'Run',mins:30+wn*2,km:r1(4.5+wn*.3),kcal:300+wn*20,t:stamp()});
    if(i>=14){const s=[['23:30','07:00',4],['00:15','07:10',3],['23:00','06:45',5],['01:00','07:30',2],['23:15','07:00',4],['22:45','06:30',5],['23:40','07:15',4]][i%7];add('sleep-'+day,{type:'sleep',date:day,bed:s[0],wake:s[1],hours:sleepHrs(s[0],s[1]),q:s[2],t:stamp()})}
    if(i>=21){const F=[['Meal 1','Poha with peanuts',380,10,58,12],['Meal 2','Dal, rice and salad',620,22,98,14],['Meal 3','Banana and curd',230,9,38,5],['Meal 4','Paneer, 2 roti and sabzi',720,34,70,32]];
      F.forEach((f,j)=>{if(day===today()&&j>1)return;const v=((i*37+j*53)%120)-60;add(uid(),{type:'meal',date:day,meal:f[0],food:f[1],kcal:f[2]+v,protein:f[3],carbs:f[4],fat:f[5],t:stamp()})});
      add('water-'+day,{type:'water',date:day,ml:day===today()?750:1500+(i%4)*250,t:stamp()})}
    if(i>=14&&day<=today()){add('steps-'+day,{type:'steps',date:day,n:day===today()?4200:5200+((i*2731)%6800),t:stamp()});
      if(i%2===0)add(uid(),{type:'vital',date:day,at:day+'T07:'+pad(10+i%40),hr:61+((i*7)%9),spo2:97+(i%3),sys:114+((i*5)%9),dia:73+((i*3)%7),ctx:'Resting',t:stamp()});
      if(i%5===0)add(uid(),{type:'vital',date:day,at:day+'T19:30',hr:118+((i*11)%25),ctx:'After workout',t:stamp()})}
    if(i%2===0)add('weight-'+day,{type:'weight',date:day,kg:r1(71.4-i*.035+(((i*37)%7)-3)*.08),t:stamp()});
  });
  await Promise.all(P);render();
}
async function clearSample(){if(!store)return;closeSheet();await Promise.all([...E.values()].filter(e=>e.sample).map(e=>store.del(e.id,true)));render()}

/* ================= clicks ================= */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act,id=b.dataset.id,ei=+b.dataset.ei,row=b.closest('.srow');
  const rei=row?+row.dataset.ei:-1,si=row?+row.dataset.si:-1;
  switch(a){
    case 'start':live?openLive():startWorkout();break;
    case 'rt-start':{const r=findRoutine(id);if(r)startWorkout(r.name,r.ex);break}
    case 'rt-del':ask('Delete this routine?','Delete').then(ok=>ok&&store?.del(id));break;
    case 'w-open':openWorkout(id);break;
    case 'w-repeat':{const w=E.get(id);if(w)startWorkout(w.name,w.exercises.map(x=>({n:x.n,sets:x.sets.length,mode:x.mode,load:x.load,ss:x.ss})));break}
    case 'w-routine':{const w=E.get(id);if(w)nameRoutine(w.name,w.exercises);break}
    case 'w-del':ask('Delete this workout? This can’t be undone.','Delete').then(ok=>ok&&store?.del(id));break;
    case 'del':store?.del(id);break;
    case 'cardio':openCardio();break;
    case 'meal':openMeal(b.dataset.m);break;
    case 'meal-photo':mealPhoto(b.dataset.m);break;
    case 'chip':fillChip(+b.dataset.i);break;
    case 'sleep':openSleep();break;
    case 'weight':openWeight();break;
    case 'goals':openGoals(b.dataset.sec);break;
    case 'wpreset':{const el=$('g-water');if(el)el.value=b.dataset.v;break}
    case 'cstyle':{const k=b.dataset.k,v=b.dataset.v;goals={...goals,[k]:v};document.querySelectorAll(`[data-act="cstyle"][data-k="${k}"]`).forEach(x=>{x.classList.toggle('on',x.dataset.v===v);x.setAttribute('aria-pressed',x.dataset.v===v)});store?.put('goals',{...goals,type:'goals'});if(k==='bgblur'||k==='bgaccent'){applyBg();bgSettingsMount()}break}
    case 'water-custom':waterCustom(b.dataset.d);break;
    case 'cc-new':newCardio();break;
    case 'cc-del':{const c=myCardio(),x=c[+b.dataset.i];if(x)ask('Delete “'+x+'” from your cardio list? Past sessions keep it.','Delete').then(ok=>ok&&store?.put('customcardio',{type:'customcardio',list:c.filter((_,k)=>k!==+b.dataset.i)}));break}
    case 'ex-new':newExercise('',b.dataset.from==='pick');break;
    case 'nx-back':pickExercises('');break;
    case 'cx-del':{const c=E.get('customex')?.list||[],x=c[+b.dataset.i];if(x)ask('Delete “'+x.n+'” from your exercises? Past workouts keep it.','Delete').then(ok=>{if(!ok)return;store?.put('customex',{type:'customex',list:c.filter((_,k)=>k!==+b.dataset.i)});if(exPhoto(x.n))setExPhoto(x.n,'')});break}
    case 'cx-photo':{const x=(E.get('customex')?.list||[])[+b.dataset.i];if(x)exPhotoSheet(x.n);break}
    case 'water':setWater(b.dataset.d,water(b.dataset.d)+ +b.dataset.v);break;
    case 'fd':{const d=parse(foodDate);d.setDate(d.getDate()+ +b.dataset.v);const s=fmt(d);if(s<=today()){foodDate=s;render()}break}
    case 'sample':loadSample();break;
    case 'clear-sample':clearSample();break;
    case 'sheet-close':closeSheet();break;
    case 'live-open':openLive();break;
    case 'live-min':minimizeLive();break;
    case 'live-finish':finish();break;
    case 'live-discard':ask('Discard this workout? Nothing will be saved.','Discard').then(ok=>ok&&discardLive());break;
    case 'live-add':ssPending=null;pickExercises();break;
    case 'ex-menu':exMenu(ei);break;
    case 'ex-up':case 'ex-down':case 'ex-rm':case 'ex-rmset':exAction(a,ei,+b.dataset.si);break;
    case 'set-add':{live.ex[ei].sets.push({w:'',r:'',sec:'',t:'N',d:false});redrawEx(ei);saveLive();break}
    case 'ex-mode':{live.ex[ei].mode=b.dataset.v;redrawEx(ei);liveStats();saveLive();break}
    case 'ex-load':{live.ex[ei].load=b.dataset.v;redrawEx(ei);liveStats();saveLive();break}
    case 'set-type':{const s=live.ex[rei].sets[si];s.t={N:'W',W:'D',D:'F',F:'N'}[s.t]||'N';redrawEx(rei);saveLive();break}
    case 'set-prev':{const p=prevSets(live.ex[rei].n)[si];if(p){const x=live.ex[rei],s=x.sets[si],tm=x.mode==='time';s.w=num(p.w)?String(num(p.w)):'';if(tm)s.sec=num(p.sec)?String(num(p.sec)):'';else s.r=num(p.r)?String(num(p.r)):'';const wi=row.querySelector('[data-f=w]'),ri=row.querySelector(`[data-f=${tm?'sec':'r'}]`);if(wi)wi.value=s.w;if(ri)ri.value=tm?s.sec:s.r;liveStats();saveLive()}break}
    case 'set-done':toggleDone(rei,si,row);break;
    case 'rest':adjRest(+b.dataset.v);break;
    case 'pick':{const n=b.dataset.n;picked.has(n)?picked.delete(n):picked.add(n);b.classList.toggle('on');pickBtn();break}
    case 'pick-add':addPicked();break;
    case 'pick-new':newExercise(($('pk-q')?.value||'').trim(),true);break;
    case 'pick-f':pickF=b.dataset.v;drawPick();break;
    default:HA[a]?.(b,id);
  }
});

/* ================= start ================= */
const H=window.claude?.hot;
const begin=d=>{try{if(d?.live&&d.live.start){live=d.live;restored=true}if(d?.foodDate)foodDate=d.foodDate}catch(e){}
  H?.snapshot?.(()=>({live,foodDate}));route();if(live)mini();boot();setInterval(tick,500)};
/* Start once every part of the app has loaded (Mind and the dashboard load after this file) */
const go=()=>H?.ready?H.ready(begin):begin(H?.data??{});
document.readyState==='loading'?addEventListener('DOMContentLoaded',go,{once:true}):go();

