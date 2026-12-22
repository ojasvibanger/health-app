/* Fit log, part 1 of 2 (part 2 is app2.js). Split in two so each file stays small enough to edit easily. */
/* ================= utilities ================= */
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>fmt(new Date());
const parse=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const stamp=()=>new Date().toISOString();
const days=n=>{const t=new Date(),o=[];for(let i=n-1;i>=0;i--)o.push(fmt(new Date(t.getFullYear(),t.getMonth(),t.getDate()-i)));return o};
const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const nice=s=>{if(s===today())return 'Today';const d=parse(s),y=new Date();y.setDate(y.getDate()-1);if(s===fmt(y))return 'Yesterday';return DOW[d.getDay()]+', '+d.getDate()+' '+MON[d.getMonth()]};
const dm=s=>{const d=parse(s);return d.getDate()+' '+MON[d.getMonth()]};
const hm=s=>{const [a,b]=String(s||'0:0').split(':').map(Number);return (a||0)+(b||0)/60};
const sleepHrs=(b,w)=>{let m=Math.round((hm(w)-hm(b))*60);if(m<=0)m+=1440;return Math.round(m/6)/10};
const bedH=b=>{const h=hm(b);return h<15?h+24:h};
const clock=v=>{const h=((v%24)+24)%24;let H=Math.floor(h),M=Math.round((h-H)*60);if(M===60){H=(H+1)%24;M=0}return pad(H)+':'+pad(M)};
const fmtH=h=>{const m=Math.round(h*60);return Math.floor(m/60)+'h '+pad(m%60)+'m'};
const dur=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+':'+pad(m)+':'+pad(x):m+':'+pad(x)};
const durWords=m=>{m=Math.round(m||0);return m>=60?Math.floor(m/60)+'h '+(m%60)+'m':m+' min'};
const kfmt=n=>{n=+n||0;return n>=10000?(Math.round(n/100)/10)+'k':Math.round(n).toLocaleString('en-IN')};
const r1=n=>Math.round(n*10)/10;
const lit=ml=>{ml=Math.round(+ml||0);return ml>=1000?(Math.round(ml/10)/100)+' L':ml+' ml'};
const num=v=>{const n=parseFloat(String(v).replace(',','.'));return isFinite(n)?n:0};

const IC={};
const P={plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',down:'<path d="M6 9l6 6 6-6"/>',dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',train:'<path d="M6 7v10M2.5 9.5v5M18 7v10M21.5 9.5v5M6 12h12"/>',food:'<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0zM9 3.5c-1 1.2 1 2.3 0 3.6M14 3.5c-1 1.2 1 2.3 0 3.6"/>',sleep:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',run:'<circle cx="14" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v5M6 11l3-3 4 1 2 4 3 1"/>',scale:'<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M9 9a3 3 0 0 1 6 0l-3 2"/>',left:'<path d="M15 6l-6 6 6 6"/>',right:'<path d="M9 6l6 6-6 6"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>'};
for(const k in P)IC[k]=`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

/* ================= exercise library ================= */
const LIB=[['Bench Press','Chest','Barbell'],['Incline Bench Press','Chest','Barbell'],['Dumbbell Bench Press','Chest','Dumbbell'],['Incline Dumbbell Press','Chest','Dumbbell'],['Chest Fly','Chest','Machine'],['Cable Crossover','Chest','Cable'],['Push-up','Chest','Bodyweight'],['Chest Dip','Chest','Bodyweight'],
['Deadlift','Back','Barbell'],['Pull-up','Back','Bodyweight'],['Chin-up','Back','Bodyweight'],['Lat Pulldown','Back','Cable'],['Barbell Row','Back','Barbell'],['Dumbbell Row','Back','Dumbbell'],['Seated Cable Row','Back','Cable'],['T-Bar Row','Back','Barbell'],['Shrug','Back','Dumbbell'],
['Overhead Press','Shoulders','Barbell'],['Dumbbell Shoulder Press','Shoulders','Dumbbell'],['Lateral Raise','Shoulders','Dumbbell'],['Front Raise','Shoulders','Dumbbell'],['Rear Delt Fly','Shoulders','Dumbbell'],['Face Pull','Shoulders','Cable'],
['Barbell Curl','Biceps','Barbell'],['Dumbbell Curl','Biceps','Dumbbell'],['Hammer Curl','Biceps','Dumbbell'],['Preacher Curl','Biceps','Machine'],['Cable Curl','Biceps','Cable'],
['Triceps Pushdown','Triceps','Cable'],['Skull Crusher','Triceps','Barbell'],['Overhead Triceps Extension','Triceps','Dumbbell'],['Close-Grip Bench Press','Triceps','Barbell'],['Triceps Dip','Triceps','Bodyweight'],
['Squat','Quads','Barbell'],['Front Squat','Quads','Barbell'],['Leg Press','Quads','Machine'],['Leg Extension','Quads','Machine'],['Bulgarian Split Squat','Quads','Dumbbell'],['Lunge','Quads','Dumbbell'],['Goblet Squat','Quads','Dumbbell'],
['Romanian Deadlift','Hamstrings','Barbell'],['Leg Curl','Hamstrings','Machine'],['Hip Thrust','Glutes','Barbell'],['Glute Bridge','Glutes','Bodyweight'],['Calf Raise','Calves','Machine'],
['Plank','Core','Bodyweight'],['Crunch','Core','Bodyweight'],['Hanging Leg Raise','Core','Bodyweight'],['Cable Crunch','Core','Cable'],['Russian Twist','Core','Bodyweight'],['Ab Wheel Rollout','Core','Bodyweight'],
['Wrist Curl','Armwrestling','Dumbbell'],['Reverse Wrist Curl','Armwrestling','Dumbbell'],['Cupping','Armwrestling','Cable'],['Wrist Roller','Armwrestling','Wrist roller'],['Finger Curl','Armwrestling','Barbell'],['Gripper Squeeze','Armwrestling','Gripper'],['Pinch Grip Hold','Armwrestling','Plates'],['Fat Grip Dead Hang','Armwrestling','Bodyweight'],
['Pronation (Lever)','Armwrestling','Lever'],['Pronation (Belt)','Armwrestling','Belt'],['Pronation (Dumbbell)','Armwrestling','Dumbbell'],['Supination (Lever)','Armwrestling','Lever'],['Supination (Belt)','Armwrestling','Belt'],['Supination (Dumbbell)','Armwrestling','Dumbbell'],['Rising (Lever)','Armwrestling','Lever'],['Rising (Belt)','Armwrestling','Belt'],['Rising (Dumbbell)','Armwrestling','Dumbbell'],['Ulnar Deviation','Armwrestling','Lever'],['Back Pressure','Armwrestling','Cable'],
['Hook Pull','Armwrestling','Cable'],['Toproll Pull','Armwrestling','Cable'],['Side Pressure','Armwrestling','Cable'],['Strap Hook','Armwrestling','Table'],['Table Practice','Armwrestling','Table'],['Cross-Body Hammer Curl','Armwrestling','Dumbbell'],['Static Bicep Hold','Armwrestling','Cable'],
['Diamond Push-up','Calisthenics','Bodyweight'],['Wide Push-up','Calisthenics','Bodyweight'],['Decline Push-up','Calisthenics','Bodyweight'],['Archer Push-up','Calisthenics','Bodyweight'],['Pike Push-up','Calisthenics','Bodyweight'],['Pseudo Planche Push-up','Calisthenics','Bodyweight'],['Clap Push-up','Calisthenics','Bodyweight'],['One-Arm Push-up','Calisthenics','Bodyweight'],['Wall Handstand Push-up','Calisthenics','Bodyweight'],['Handstand Push-up','Calisthenics','Bodyweight'],['Parallel Bar Dip','Calisthenics','Bodyweight'],['Ring Dip','Calisthenics','Rings'],['Straight Bar Dip','Calisthenics','Bodyweight'],['Korean Dip','Calisthenics','Bodyweight'],
['Wide Pull-up','Calisthenics','Bodyweight'],['Archer Pull-up','Calisthenics','Bodyweight'],['Commando Pull-up','Calisthenics','Bodyweight'],['L-Sit Pull-up','Calisthenics','Bodyweight'],['Typewriter Pull-up','Calisthenics','Bodyweight'],['Negative Pull-up','Calisthenics','Bodyweight'],['Scapular Pull-up','Calisthenics','Bodyweight'],['Assisted One-Arm Pull-up','Calisthenics','Bodyweight'],['Muscle-up','Calisthenics','Bodyweight'],['Ring Muscle-up','Calisthenics','Rings'],['Inverted Row','Calisthenics','Bodyweight'],['Ring Row','Calisthenics','Rings'],['Front Lever Row','Calisthenics','Bodyweight'],
['Bodyweight Squat','Calisthenics','Bodyweight'],['Jump Squat','Calisthenics','Bodyweight'],['Pistol Squat','Calisthenics','Bodyweight'],['Shrimp Squat','Calisthenics','Bodyweight'],['Sissy Squat','Calisthenics','Bodyweight'],['Walking Lunge','Calisthenics','Bodyweight'],['Step-up','Calisthenics','Bodyweight'],['Box Jump','Calisthenics','Bodyweight'],['Nordic Curl','Calisthenics','Bodyweight'],['Reverse Nordic','Calisthenics','Bodyweight'],['Single-Leg Calf Raise','Calisthenics','Bodyweight'],
['Hollow Body Hold','Calisthenics','Bodyweight'],['L-Sit','Calisthenics','Bodyweight'],['V-Sit','Calisthenics','Bodyweight'],['Dragon Flag','Calisthenics','Bodyweight'],['Toes-to-Bar','Calisthenics','Bodyweight'],['Hanging Knee Raise','Calisthenics','Bodyweight'],['Windshield Wiper','Calisthenics','Bodyweight'],['Side Plank','Calisthenics','Bodyweight'],['Mountain Climber','Calisthenics','Bodyweight'],['Burpee','Calisthenics','Bodyweight'],
['Dead Hang','Calisthenics','Bodyweight'],['Handstand Hold','Calisthenics','Bodyweight'],['Crow Pose','Calisthenics','Bodyweight'],['Tuck Front Lever','Calisthenics','Bodyweight'],['Front Lever','Calisthenics','Bodyweight'],['Back Lever','Calisthenics','Bodyweight'],['Tuck Planche','Calisthenics','Bodyweight'],['Planche','Calisthenics','Bodyweight'],['Human Flag','Calisthenics','Bodyweight'],['Skin the Cat','Calisthenics','Rings'],
['Weighted Pull-up','Calisthenics','Weighted'],['Weighted Chin-up','Calisthenics','Weighted'],['Weighted Dip','Calisthenics','Weighted'],['Weighted Push-up','Calisthenics','Weighted'],['Weighted Muscle-up','Calisthenics','Weighted'],['Weighted Inverted Row','Calisthenics','Weighted'],['Weighted Pistol Squat','Calisthenics','Weighted'],['Weighted Nordic Curl','Calisthenics','Weighted'],['Weighted Hanging Leg Raise','Calisthenics','Weighted'],['Weighted Plank','Calisthenics','Weighted'],['Weighted Step-up','Calisthenics','Weighted']];
const GROUPS=['Chest','Back','Shoulders','Biceps','Triceps','Quads','Hamstrings','Glutes','Calves','Core','Calisthenics','Armwrestling','Other'];
const TPL=[{id:'tpl-push',name:'Push day',ex:['Bench Press','Overhead Press','Incline Dumbbell Press','Lateral Raise','Triceps Pushdown']},{id:'tpl-pull',name:'Pull day',ex:['Deadlift','Pull-up','Barbell Row','Face Pull','Barbell Curl']},{id:'tpl-legs',name:'Leg day',ex:['Squat','Romanian Deadlift','Leg Press','Leg Curl','Calf Raise']},{id:'tpl-full',name:'Full body',ex:['Squat','Bench Press','Barbell Row','Overhead Press','Plank']}].map(t=>({...t,ex:t.ex.map(n=>({n,sets:3}))}));
/* Meals are numbered: Meal 1, Meal 2, Meal 3 and so on. Older entries saved as Breakfast/Lunch/Snack/Dinner show as Meal 1-4. */
const OLDM={Breakfast:1,Lunch:2,Snack:3,Dinner:4};
const mealNo=x=>{if(OLDM[x])return OLDM[x];const n=parseInt(String(x||'').replace(/\D/g,''),10);return n>0?n:1};
const nextMeal=d=>{const ms=mealsOn(d);if(!ms.length)return 1;const top=Math.max(...ms.map(x=>mealNo(x.meal)));const last=ms.slice().sort((a,b)=>(b.t||'').localeCompare(a.t||''))[0];return last&&last.t&&Date.now()-new Date(last.t)<45*60000?mealNo(last.meal):top+1};
const EQUIP=['Barbell','Dumbbell','Machine','Cable','Bodyweight','Kettlebell','Band','Lever','Belt','Plates','Rings','Weighted','Other'];
const QL=['','Bad','Poor','Okay','Good','Great'];

/* ================= state ================= */
let E=new Map(),store=null,live=null,restored=false,view='home',foodDate=today(),pxSel=null,pending=false;
let goals={kcal:2200,protein:110,carbs:250,fat:70,water:2500,sleep:8,tmode:'sessions',tsess:4,trest:3,rest:90,steps:8000,burn:500,km:5,height:0,theme:'light'};

const all=t=>[...E.values()].filter(e=>e.type===t);
const strength=()=>all('workout').filter(e=>Array.isArray(e.exercises));
const cardio=()=>[...all('cardio'),...all('workout').filter(e=>!Array.isArray(e.exercises)).map(e=>({...e,cardio:true}))];
const allEx=()=>[...LIB.map(([n,m,e])=>({n,m,e})),...(E.get('customex')?.list||[])];
const muscleOf=n=>allEx().find(x=>x.n===n)?.m||'Other';
/* Photos for exercises you create: each saved as its own small entry ('exphoto:<name>'), so it syncs with your account. */
const exPhoto=n=>E.get('exphoto:'+n)?.p||'';
const exThumb=(n,cls)=>{const p=exPhoto(n);return p?`<img class="exthumb ${cls||''}" src="${p}" alt="">`:''};
/* Opens the photo picker (camera or library) and returns a small square JPEG, or '' if cancelled. */
function choosePhoto(){return new Promise(res=>{
  const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.style.display='none';document.body.appendChild(inp);
  inp.onchange=()=>{const f=inp.files&&inp.files[0];inp.remove();if(!f)return res('');
    const url=URL.createObjectURL(f),img=new Image();
    img.onload=()=>{const S=360,c=document.createElement('canvas');c.width=c.height=S;const k=Math.min(img.width,img.height),x=(img.width-k)/2,y=(img.height-k)/2;
      c.getContext('2d').drawImage(img,x,y,k,k,0,0,S,S);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.72))};
    img.onerror=()=>{URL.revokeObjectURL(url);toast('Couldn’t read that photo. Try a different one.');res('')};img.src=url};
  inp.click()})}
function setExPhoto(n,p){if(!store)return;p?store.put('exphoto:'+n,{type:'exphoto',n,p}):store.del('exphoto:'+n)}
function exPhotoSheet(n){
  const p=exPhoto(n);
  sheet(`<h2>${esc(n)}</h2>${p?`<img class="exphoto-big" src="${p}" alt="Photo of ${esc(n)}">`:'<p class="mute">No photo yet.</p>'}
  <div class="btns" style="flex-direction:column"><button class="go wide" id="xp-new">${p?'Change photo':'Add photo'}</button>${p?'<button class="ghost wide danger" id="xp-rm">Remove photo</button>':''}<button class="ghost wide" id="xp-no">Done</button></div>`,()=>{
    $('xp-no').onclick=closeSheet;
    $('xp-new').onclick=async()=>{const np=await choosePhoto();if(np){setExPhoto(n,np);toast('Photo saved');exPhotoSheet(n)}};
    if($('xp-rm'))$('xp-rm').onclick=()=>{setExPhoto(n,'');toast('Photo removed');exPhotoSheet(n)}});
}
const mealsOn=d=>all('meal').filter(m=>m.date===d);
const sumMeals=d=>mealsOn(d).reduce((a,m)=>({kcal:a.kcal+num(m.kcal),protein:a.protein+num(m.protein),carbs:a.carbs+num(m.carbs),fat:a.fat+num(m.fat)}),{kcal:0,protein:0,carbs:0,fat:0});
const kcalBy=()=>{const m={};all('meal').forEach(e=>m[e.date]=(m[e.date]||0)+num(e.kcal));return m};
const minsBy=()=>{const m={};[...strength(),...cardio()].forEach(e=>m[e.date]=(m[e.date]||0)+num(e.mins));return m};
const water=d=>{const e=E.get('water-'+d);return e?(e.ml!=null?num(e.ml):num(e.n)*250):0};
const sleeps=()=>all('sleep').sort((a,b)=>a.date.localeCompare(b.date));
const trained=()=>{const m={};cardio().forEach(e=>m[e.date]=Math.max(m[e.date]||0,1));strength().forEach(e=>m[e.date]=2);return m};
const wkey=e=>e.date+'|'+String(e.start||Date.parse(e.t)||0).padStart(15,'0');
const e1=s=>(s.t==='W'||!num(s.r)||!num(s.w))?0:(num(s.r)===1?num(s.w):num(s.w)*(1+num(s.r)/30));
const setLabel=(sets,i)=>{const t=sets[i].t||'N';if(t!=='N')return t;let c=0;for(let k=0;k<=i;k++)if((sets[k].t||'N')==='N')c++;return c};
const volOf=sets=>sets.reduce((a,s)=>a+(s.t==='W'?0:num(s.w)*num(s.r)),0);
function prevSets(n){const before=live?live.start:Infinity;const w=strength().filter(w=>(w.start||0)<before&&w.exercises.some(x=>x.n===n)).sort((a,b)=>(b.start||0)-(a.start||0))[0];return w?w.exercises.find(x=>x.n===n).sets:[]}
function bestE1(n,before=Infinity){let b=0;strength().forEach(w=>{if((w.start||0)<before)w.exercises.forEach(x=>{if(x.n===n)x.sets.forEach(s=>b=Math.max(b,e1(s)))})});return b}
function exHistory(n){return strength().filter(w=>w.exercises.some(x=>x.n===n)).sort((a,b)=>(a.start||0)-(b.start||0)).map(w=>{const x=w.exercises.find(x=>x.n===n);const work=x.sets.filter(s=>s.t!=='W');return {date:w.date,best:Math.max(0,...work.map(e1)),reps:Math.max(0,...work.map(s=>num(s.r))),top:work.reduce((a,s)=>num(s.w)>num(a.w)?s:a,work[0]||{w:0,r:0}),sets:work.length}})}
const muscleSets=ws=>{const m={};ws.forEach(w=>w.exercises.forEach(x=>{const k=muscleOf(x.n);m[k]=(m[k]||0)+x.sets.filter(s=>s.t!=='W').length}));return m};
const findRoutine=id=>E.get(id)||TPL.find(t=>t.id===id);

/* ================= storage ================= */
const LKEY='fitlog-entries-v1';
const status=t=>{$('status').textContent=t};
const lsave=()=>{try{localStorage.setItem(LKEY,JSON.stringify([...E.values()]))}catch(e){}};
const local={
  load(){try{const a=JSON.parse(localStorage.getItem(LKEY)||'[]');E=new Map(a.map(e=>[e.id,e]))}catch(e){}},
  async put(id,o,q){E.set(id,{...o,id});lsave();q||render()},
  async del(id,q){E.delete(id);lsave();q||render()}
};
function restoreLive(){if(restored)return;restored=true;const a=E.get('active');if(!live&&a&&a.w){try{live=JSON.parse(JSON.stringify(a.w))}catch(e){}}}
async function boot(){
  const tm=setTimeout(()=>status('Still loading your saved data…'),10000);
  if(window.BeyondCloud?.configured){clearTimeout(tm);return BeyondCloud.boot()}
  if(window.BEYOND_FIREBASE?.apiKey){clearTimeout(tm);return quickStart()}
  let db=null,me=null;
  try{db=await window.claude?.use?.('db');const u=db?await window.claude.use('user'):null;me=u?await u.id():null}catch(e){db=null}
  if(!db||!me){clearTimeout(tm);local.load();store=local;status('Saved on this device only.');restoreLive();render();return}
  const col='data/users/'+me;
  store={
    async put(id,o,q){const v={...o,id};E.set(id,v);q||render();try{await db.doc(col+'/'+id).set(v)}catch(e){status('Could not save. Check your connection and try again.')}},
    async del(id,q){E.delete(id);q||render();try{await db.doc(col+'/'+id).delete()}catch(e){status('Could not delete. Check your connection and try again.')}}
  };
  db.collection(col).onSnapshot(s=>{clearTimeout(tm);status('');E=new Map(s.docs.map(d=>{const v=d.data();const id=v.id||d.id;return [id,{...v,id}]}));restoreLive();render()},
    ()=>{clearTimeout(tm);status('Could not load your saved data. Try reopening the page.')});
}
/* Opening fast: Firebase loads after the first screen is drawn (see the loader in index.html).
   Until then, show what was on screen last time (kept on this phone by cloud.js) and hold any
   changes in a queue, which cloud.js uploads as soon as it's connected. */
const CKEY='beyond-cache',QKEY='beyond-queue';
function quickStart(){
  let c=null;try{c=JSON.parse(localStorage.getItem(CKEY)||'null')}catch(e){}
  if(!c||!c.uid||!Array.isArray(c.e))return;
  E=new Map(c.e.filter(e=>e&&e.id).map(e=>[e.id,e]));
  let q=[];try{q=JSON.parse(localStorage.getItem(QKEY)||'[]');if(!Array.isArray(q))q=[]}catch(e){q=[]}
  const keep=()=>{try{localStorage.setItem(QKEY,JSON.stringify(q));localStorage.setItem(CKEY,JSON.stringify({uid:c.uid,e:[...E.values()]}))}catch(e){}};
  window.BeyondEarly={uid:c.uid,queue:q};
  store={
    async put(id,o,qu){const v={...o,id};E.set(id,v);q.push(['put',id,v]);keep();qu||render()},
    async del(id,qu){E.delete(id);q.push(['del',id]);keep();qu||render()}
  };
  restoreLive();render();
}
let lt;const saveLive=()=>{clearTimeout(lt);lt=setTimeout(()=>{if(live&&store)store.put('active',{type:'active',w:live},true)},600)};

/* ================= charts ================= */
const charts=new Map();
const ro=new ResizeObserver(es=>es.forEach(e=>draw(e.target.id)));
function chart(id,spec){const el=$(id);if(!el)return;spec={...spec};if(spec.kind!=='range'){const t=TS();if(t==='bar')delete spec.kind;else if(t==='line')spec.kind='line'}charts.set(id,spec);ro.observe(el);draw(id)}
function draw(id){
  const s=charts.get(id),svg=$(id);if(!s||!svg)return;
  const W=svg.clientWidth,H=svg.clientHeight;if(!W||!H)return;
  const L=42,R=8,T=10,B=24,iw=W-L-R,ih=H-T-B,V=s.values,n=V.length,step=iw/Math.max(1,n);
  let lo=0,hi=1,g='';
  if(s.kind==='range'){const v=V.filter(Boolean);lo=v.length?Math.floor(Math.min(...v.map(x=>x[0]))):22;hi=v.length?Math.ceil(Math.max(...v.map(x=>x[1]))):32;if(hi-lo<4)hi=lo+4}
  else{const v=V.filter(x=>x!=null&&isFinite(x));hi=Math.max(s.max||0,...v,(s.goal||0)*1.08,0);if(s.zoom&&v.length){const mn=Math.min(...v),pd=Math.max((hi-mn)*.2,1);lo=Math.max(0,Math.floor(mn-pd));hi=Math.ceil(hi+pd)}if(!(hi>lo))hi=lo+1}
  const y=s.kind==='range'?v=>T+(v-lo)/(hi-lo)*ih:v=>T+ih-(v-lo)/(hi-lo)*ih;
  let tk;if(s.kind==='range'){tk=[];const st=Math.max(1,Math.ceil((hi-lo)/4));for(let v=lo;v<=hi;v+=st)tk.push(v)}else tk=[0,1,2,3].map(i=>lo+(hi-lo)*i/3);
  tk.forEach(v=>{const yy=y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="var(--line)"/><text x="${L-6}" y="${yy+4}" text-anchor="end">${s.kind==='range'?clock(v):v>=1000?kfmt(v):r1(v)}</text>`});
  const every=Math.max(1,Math.ceil(n/Math.max(1,Math.floor(iw/46))));
  s.labels.forEach((l,i)=>{if((n-1-i)%every===0)g+=`<text x="${L+step*i+step/2}" y="${H-6}" text-anchor="middle">${esc(l)}</text>`});
  const bw=Math.max(4,Math.min(30,step*.6));
  if(s.kind==='line'){
    const pts=V.map((v,i)=>v==null?null:[L+step*i+step/2,y(v)]);let d='',on=false;
    pts.forEach(p=>{if(!p){if(!s.join)on=false;return}d+=(on?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);on=true});
    g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    const r=n>24?2.5:4.5;pts.forEach((p,i)=>{if(p)g+=`<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${s.color}"><title>${esc(s.labels[i])}: ${r1(V[i])} ${s.unit}</title></circle>`});
  }else if(s.kind==='range'){
    V.forEach((v,i)=>{if(!v)return;const x=L+step*i+(step-bw)/2,a=y(v[0]),b=y(v[1]);g+=`<rect x="${x}" y="${a}" width="${bw}" height="${Math.max(2,b-a)}" rx="${Math.min(8,bw/2)}" fill="${s.color}"><title>${esc(s.labels[i])}: ${clock(v[0])} to ${clock(v[1])}</title></rect>`});
  }else{
    V.forEach((v,i)=>{if(!v)return;const x=L+step*i+(step-bw)/2,yy=y(v);g+=`<rect x="${x}" y="${yy}" width="${bw}" height="${Math.max(0,T+ih-yy)}" rx="${Math.min(7,bw/3)}" fill="${s.color}" ${s.hi===i?'':`opacity="${s.hi!=null?.55:1}"`}><title>${esc(s.labels[i])}: ${r1(v)} ${s.unit}</title></rect>`});
  }
  if(s.goal){const gy=y(s.goal);g+=`<line x1="${L}" x2="${W-R}" y1="${gy}" y2="${gy}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 5" opacity=".6"/>`}
  if(!V.some(v=>v!=null&&v!==0))g+=`<text x="${L+iw/2}" y="${T+ih/2}" text-anchor="middle">Nothing logged yet</text>`;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=g;
}
const ring=(p,c)=>`<svg viewBox="0 0 80 80" class="ring" aria-hidden="true"><circle cx="40" cy="40" r="33" fill="none" stroke="var(--card2)" stroke-width="10"/><circle cx="40" cy="40" r="33" fill="none" stroke="${c}" opacity="${p>0?1:0}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(Math.max(0,Math.min(p||0,1))*207.3).toFixed(1)} 208" transform="rotate(-90 40 40)"/></svg>`;
const stat=(l,v)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
const pct=(a,b)=>Math.min(100,b?a/b*100:0)+'%';
const musBars=m=>{const e=Object.entries(m).sort((a,b)=>b[1]-a[1]);if(!e.length)return '<p class="mute">Nothing yet.</p>';const mx=e[0][1];return e.map(([k,v])=>`<div class="hb"><span>${esc(k)}</span><div class="bar"><i style="width:${v/mx*100}%"></i></div><b>${v}</b></div>`).join('')};
/* ---- chart styles (Goals and settings → Charts): ring / bar / pie ---- */
const CS=()=>['ring','bar','pie'].includes(goals.cstyle)?goals.cstyle:'ring';
const TS=()=>['auto','bar','line'].includes(goals.tstyle)?goals.tstyle:'auto';
const PAL=['var(--train)','var(--food)','var(--sleep)','var(--water)','#2bb673','#e5484d','#d45bd0','#8f8f99','#00a6a6','#b8955a','#5b7bd6','#e07a9a'];
const clamp01=p=>Math.max(0,Math.min(+p||0,1));
const arc=(cx,cy,r,ri,a0,a1)=>{if(a1-a0>6.2831)a1=a0+6.2831;const P=(rr,a)=>(cx+rr*Math.sin(a)).toFixed(2)+' '+(cy-rr*Math.cos(a)).toFixed(2),L=a1-a0>Math.PI?1:0;return ri?`M${P(r,a0)}A${r} ${r} 0 ${L} 1 ${P(r,a1)}L${P(ri,a1)}A${ri} ${ri} 0 ${L} 0 ${P(ri,a0)}Z`:`M${cx} ${cy}L${P(r,a0)}A${r} ${r} 0 ${L} 1 ${P(r,a1)}Z`};
const pieDial=(p,c)=>{p=clamp01(p);const w=p>=.999?`<circle cx="40" cy="40" r="36" fill="${c}"/>`:p>0?`<path d="${arc(40,40,36,0,0,p*2*Math.PI)}" fill="${c}"/>`:'';return `<svg viewBox="0 0 80 80" class="ring" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="var(--card2)"/>${w}</svg>`};
const dial=(p,c)=>CS()==='pie'?pieDial(p,c):ring(p,c);
/* progress toward goals: items {l,v,g,c,val,of} */
function goalSet(items,inCard){const s=CS();
  if(s==='bar')return `<div class="${inCard?'':'card '}gbars">${items.map(x=>`<div class="gb"><div class="row"><b>${x.l}</b><span class="mute"><b class="gv">${x.val}</b> ${x.of}</span></div><div class="bar"><i style="width:${pct(x.v,x.g)};background:${x.c}"></i></div></div>`).join('')}</div>`;
  return `<div class="rings${inCard?' flat':''}">${items.map(x=>`<div class="rc"><div class="rw ${s}">${dial(x.g?x.v/x.g:0,x.c)}<b>${x.val}</b></div><span>${x.l}</span><small>${x.of}</small></div>`).join('')}</div>`}
/* parts of a whole: entries [label, value, colour?] */
function split(es,unit,center){es=es.filter(e=>e[1]>0);if(!es.length)return '<p class="mute">Nothing logged yet.</p>';
  const s=CS(),tot=es.reduce((a,e)=>a+e[1],0),col=(e,i)=>e[2]||PAL[i%PAL.length];
  if(s==='bar'){const mx=Math.max(...es.map(e=>e[1]));return es.map((e,i)=>`<div class="hb"><span>${esc(e[0])}</span><div class="bar"><i style="width:${e[1]/mx*100}%;background:${col(e,i)}"></i></div><b>${Math.round(e[1])}</b></div>`).join('')}
  let a0=0,g='';const ri=s==='ring'?27:0;
  es.forEach((e,i)=>{const f=e[1]/tot,a1=a0+f*2*Math.PI;g+=`<path d="${arc(50,50,46,ri,a0,a1)}" fill="${col(e,i)}" stroke="var(--card)" stroke-width="${es.length>1?1.5:0}"><title>${esc(e[0])}: ${Math.round(e[1])} ${unit} (${Math.round(f*100)}%)</title></path>`;a0=a1});
  return `<div class="split"><div class="sp-c"><svg viewBox="0 0 100 100" class="ring" role="img" aria-label="${esc(es.map(e=>e[0]+' '+Math.round(e[1]/tot*100)+'%').join(', '))}">${g}</svg>${s==='ring'&&center?`<b>${center}</b>`:''}</div><ul class="lg">${es.map((e,i)=>`<li><i style="background:${col(e,i)}"></i><span>${esc(e[0])}</span><b>${Math.round(e[1]/tot*100)}%</b></li>`).join('')}</ul></div>`}
const segC=(k,opts,cur)=>`<div class="cseg" role="group">${opts.map(([v,l])=>`<button type="button" class="${v===cur?'on':''}" data-act="cstyle" data-k="${k}" data-v="${v}" aria-pressed="${v===cur}">${l}</button>`).join('')}</div>`;
const segStyle=()=>segC('cstyle',[['ring','Ring'],['bar','Bar'],['pie','Pie']],CS());

/* ================= screens ================= */
function waterCard(d){const ml=water(d),g=Math.max(1,num(goals.water));const st=CS();return `<div class="card"><div class="row"><div class="wl-row">${st==='bar'?'':`<div class="rw sm ${st}">${dial(ml/g,'var(--water)')}<b>${Math.round(Math.min(ml/g,9.99)*100)}%</b></div>`}<div><h2>Water drank</h2><p class="mute"><span class="wl">${lit(ml)}</span> of ${lit(g)}${d!==today()?' · '+nice(d):''}</p></div></div><button class="ghost" data-act="goals" data-sec="diet">Goal</button></div>${st==='bar'?`<div class="bar wbar"><i style="width:${pct(ml,g)}"></i></div>`:''}<div class="wbtns">${[250,500,750,1000].map(v=>`<button class="chip plus" data-act="water" data-d="${d}" data-v="${v}">+${lit(v)}</button>`).join('')}<button class="chip plus" data-act="water-custom" data-d="${d}">+ Other</button><button class="chip" data-act="water" data-d="${d}" data-v="-250" aria-label="Remove 250 ml" ${ml?'':'disabled'}>−250 ml</button></div><p class="note" style="margin-top:8px">${ml>=g?'Goal reached. Nice work!':lit(g-ml)+' left to reach your goal'}</p></div>`}

function histCard(e){
  if(e.cardio||e.type==='cardio')return `<div class="wcard"><div class="row"><div><h3>${esc(e.kind||'Cardio')}</h3><p class="mute">${nice(e.date)} · ${durWords(e.mins)}${num(e.km)?' · '+r1(num(e.km))+' km':''}${num(e.kcal)?' · '+Math.round(num(e.kcal))+' kcal':''}</p></div><span class="ctag">Cardio</span><button class="x" data-act="del" data-id="${esc(e.id)}" aria-label="Delete">${IC.x}</button></div></div>`;
  return `<div class="wcard" role="button" tabindex="0" data-act="w-open" data-id="${esc(e.id)}"><div class="row"><h3>${esc(e.name)}</h3>${e.prs?.length?`<span class="pr">${e.prs.length} PR</span>`:''}</div><p class="mute">${nice(e.date)} · ${durWords(e.mins)} · ${kfmt(e.volume)} kg · ${e.sets||0} sets${rateOf(e)?` · <b>${rateOf(e)}/10</b>`:''}</p><ul>${e.exercises.slice(0,4).map(x=>`<li>${x.sets.length} × ${esc(x.n)}</li>`).join('')}${e.exercises.length>4?`<li class="mute">+${e.exercises.length-4} more</li>`:''}</ul></div>`;
}

const S={
home(){
  const t=today(),h=new Date().getHours(),greet=h<5?'Up late?':h<12?'Good morning':h<17?'Good afternoon':'Good evening';
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const wk=Array.from({length:7},(_,i)=>fmt(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i))),tr=trained();
  const rt=ratingBy()[t]||0,kc=sumMeals(t).kcal,ls=sleeps().at(-1),lastSleepToday=ls&&(ls.date===t);
  const last=[...strength(),...cardio()].sort((a,b)=>wkey(b).localeCompare(wkey(a)))[0];
  const real=[...E.values()].filter(e=>!['goals','active','customex','customcardio','exphoto','ratecats'].includes(e.type));
  return `<div class="top"><div><p class="sub">${now.toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'})}</p><h1>${greet}</h1></div><button class="icon" data-act="goals" aria-label="Goals and settings">${IC.sliders}</button></div>
  <div class="week">${wk.map(d=>`<div class="day ${tr[d]?'on':''} ${d===t?'today':''}"><span>${DOW[parse(d).getDay()].slice(0,1)}</span><b>${parse(d).getDate()}</b></div>`).join('')}</div>
  ${goalSet([{l:'Session',v:rt,g:10,c:'var(--train)',val:rt?r1(rt)+'/10':'–',of:'your rating'},{l:'Calories',v:kc,g:goals.kcal,c:'var(--food)',val:kfmt(kc),of:`of ${kfmt(goals.kcal)}`},{l:'Sleep',v:lastSleepToday?num(ls.hours):0,g:goals.sleep,c:'var(--sleep)',val:lastSleepToday?r1(ls.hours):'–',of:`of ${goals.sleep} h`}])}
  ${metricCards()}
  <div class="actions">
   <button class="act tr" data-act="start">${IC.train}<span>${live?'Resume workout':'Start workout'}</span></button>
   <button class="act fo" data-act="meal">${IC.food}<span>Log food</span></button>
   <button class="act sl" data-act="sleep">${IC.sleep}<span>Log sleep</span></button>
   <button class="act ca" data-act="cardio">${IC.run}<span>Log cardio</span></button>
  </div>
  ${waterCard(t)}
  ${last?`<h2 class="sec">Last workout</h2>${histCard(last)}`:''}
  ${real.length?(real.some(e=>e.sample)?`<p class="note">Some entries are sample data. <button class="ghost" data-act="clear-sample">Remove sample data</button></p>`:''):`<div class="card empty-card"><h2>Welcome to Beyond</h2><p class="mute">Start a workout, log a meal or add last night's sleep. Want to see everything filled in first?</p><button class="ghost" data-act="sample" style="margin-top:8px">Load sample data</button></div>`}`;
},
train(){
  const rts=[...all('routine').sort((a,b)=>(b.t||'').localeCompare(a.t||'')),...TPL];
  const hist=[...strength(),...cardio()].sort((a,b)=>wkey(b).localeCompare(wkey(a))),cx=E.get('customex')?.list||[];
  return `<div class="top"><h1>Train</h1></div>
  ${planCard()}
  <button class="big" data-act="start">${IC.plus}${live?'Resume workout':'Start empty workout'}</button>
  <button class="ghost wide" data-act="cardio">${''}Log cardio: run, swim, cycle…</button>
  <h2 class="sec">Routines</h2>
  <div class="rgrid">${rts.map(r=>`<div class="rcard"><div class="row"><h3>${esc(r.name)}</h3>${r.type==='routine'?`<button class="x" data-act="rt-del" data-id="${esc(r.id)}" aria-label="Delete routine">${IC.x}</button>`:'<span class="tag">Template</span>'}</div><p>${r.ex.map(x=>esc(x.n)).join(' · ')}</p><button class="go" data-act="rt-start" data-id="${esc(r.id)}">Start routine</button></div>`).join('')}</div>
  <p class="note" style="margin-top:8px">Finish any workout and tap “Save as routine” to add your own.</p>
  <h2 class="sec">My exercises</h2>
  <div class="card">${cx.length?cx.map((x,i)=>`<div class="item"><button class="exph" data-act="cx-photo" data-i="${i}" aria-label="Photo for ${esc(x.n)}">${exThumb(x.n)||IC.plus}</button><div style="flex:1"><b>${esc(x.n)}</b><small>${esc(x.m)} · ${esc(x.e)}${exPhoto(x.n)?'':' · tap + to add a photo'}</small></div><button class="x" data-act="cx-del" data-i="${i}" aria-label="Delete ${esc(x.n)}">${IC.x}</button></div>`).join(''):'<p class="mute">Exercises you create show up here and in the exercise list when you add exercises to a workout.</p>'}<button class="add" style="color:var(--train)" data-act="ex-new">${IC.plus} Create exercise</button></div>
  <h2 class="sec">My cardio</h2>
  <div class="card">${myCardio().length?myCardio().map((x,i)=>`<div class="item"><div><b>${esc(x)}</b><small>Your activity</small></div><button class="x" data-act="cc-del" data-i="${i}" aria-label="Delete ${esc(x)}">${IC.x}</button></div>`).join(''):'<p class="mute">Swimming, cycling, sports and more are already in the list. Add anything that’s missing here, or pick “Add your own” when you log cardio.</p>'}<button class="add" style="color:var(--train)" data-act="cc-new">${IC.plus} Add cardio activity</button></div>
  <h2 class="sec">History</h2>
  ${hist.length?hist.slice(0,40).map(histCard).join(''):'<p class="mute">No workouts yet. Start one above or pick a routine.</p>'}`;
},
food(){
  const d=foodDate,s=sumMeals(d),ms=mealsOn(d),left=Math.round(goals.kcal-s.kcal);
  const mbar=(l,v,g,c)=>`<div class="mb"><div class="row"><span>${l}</span><span class="mute">${Math.round(v)} / ${g} g</span></div><div class="bar"><i style="width:${pct(v,g)};background:${c}"></i></div></div>`;
  return `<div class="top"><h1>Food</h1><button class="ghost" data-act="goals" data-sec="diet">${IC.sliders} Goals</button></div>
  <div class="datebar"><button class="icon" data-act="fd" data-v="-1" aria-label="Previous day">${IC.left}</button><b>${nice(d)}</b><button class="icon" data-act="fd" data-v="1" aria-label="Next day" ${d>=today()?'disabled':''}>${IC.right}</button></div>
  ${typeof mpBtn==='function'?mpBtn(''):''}
  ${(()=>{const st=CS(),mac=[['Protein',s.protein,goals.protein,'var(--train)'],['Carbs',s.carbs,goals.carbs,'var(--food)'],['Fat',s.fat,goals.fat,'var(--sleep)']],lt=`<p><b style="font:800 20px var(--fd)">${Math.abs(left).toLocaleString('en-IN')}</b> <span class="mute">kcal ${left>=0?'left':'over'} · goal ${kfmt(goals.kcal)}</span></p>`;
   return st==='bar'?`<div class="card">${lt}<div class="bar kbar"><i style="width:${pct(s.kcal,goals.kcal)};background:var(--food)"></i></div><p class="note">${kfmt(s.kcal)} kcal eaten</p>${mac.map(m=>mbar(...m)).join('')}</div>`
   :`<div class="card"><div class="macro"><div class="rw bigr ${st}">${dial(s.kcal/goals.kcal,'var(--food)')}<b>${kfmt(s.kcal)}</b></div><div>${lt}<p class="note">${kfmt(s.kcal)} kcal eaten today</p></div></div>${goalSet(mac.map(([l,v,g,c])=>({l,v,g,c,val:Math.round(v)+' g',of:`of ${g} g`})),true)}</div>`})()}
  ${s.kcal?`<div class="card"><h2>Where the calories came from</h2>${split([['Protein',s.protein*4,'var(--train)'],['Carbs',s.carbs*4,'var(--food)'],['Fat',s.fat*9,'var(--sleep)']],'kcal',kfmt(s.protein*4+s.carbs*4+s.fat*9)+'<small>kcal</small>')}</div>`:''}
  ${(()=>{const top=Math.max(3,...ms.map(x=>mealNo(x.meal)));return Array.from({length:top},(_,i)=>i+1)})().map(n=>{const m='Meal '+n;const it=ms.filter(x=>mealNo(x.meal)===n);const k=it.reduce((a,x)=>a+num(x.kcal),0);return `<div class="card"><div class="row"><h2>${m}</h2><span class="mute">${Math.round(k)} kcal</span></div>${it.map(x=>`<div class="item"><div><b>${esc(x.food)}</b><small>${[num(x.protein)?Math.round(num(x.protein))+' g protein':'',num(x.carbs)?Math.round(num(x.carbs))+' g carbs':'',num(x.fat)?Math.round(num(x.fat))+' g fat':''].filter(Boolean).join(' · ')||'&nbsp;'}</small></div><span class="num">${Math.round(num(x.kcal))}</span><button class="x" data-act="del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.food)}">${IC.x}</button></div>`).join('')}<button class="add" data-act="meal" data-m="${m}">${IC.plus} Add food</button></div>`}).join('')}
  ${(()=>{const n=Math.max(3,...ms.map(x=>mealNo(x.meal)))+1;return `<button class="add" data-act="meal" data-m="Meal ${n}">${IC.plus} Add Meal ${n}</button>`})()}
  ${waterCard(d)}
  <div class="card"><h2>Calories, last 14 days</h2><svg class="chart" id="c-kcal"></svg><p class="legend">Dashed line is your daily goal</p></div>
  <div class="card"><h2>Protein, last 14 days</h2><svg class="chart" id="c-prot"></svg><p class="legend">Grams per day · dashed line is your goal</p></div>`;
},
sleep(){
  const L=sleeps(),last=L.at(-1),by={};L.forEach(s=>by[s.date]=s);
  const wk=days(7).map(d=>by[d]).filter(Boolean);
  const avg=wk.length?wk.reduce((a,s)=>a+num(s.hours),0)/wk.length:0;
  const bed=wk.length?wk.reduce((a,s)=>a+bedH(s.bed),0)/wk.length:null;
  const q=wk.length?wk.reduce((a,s)=>a+num(s.q),0)/wk.length:0;
  return `<div class="top"><h1>Sleep</h1></div>
  <div class="hero"><p class="mute">${last?nice(last.date)+(last.date===today()?' (last night)':''):'Last night'}</p><b class="huge">${last?fmtH(num(last.hours)):'–'}</b><p class="mute">${last?`${esc(last.bed)} to ${esc(last.wake)} · ${QL[last.q]||''}`:'Nothing logged yet'}</p><button class="go" data-act="sleep">${IC.plus} Log sleep</button></div>
  <div class="stats">${stat('7-night average',avg?fmtH(avg):'–')}${stat('Usual bedtime',bed!=null?clock(bed):'–')}${stat('Average quality',q?QL[Math.round(q)]:'–')}${stat('Your goal',goals.sleep+' h')}</div>
  <div class="card"><h2>When you slept, last 14 nights</h2><svg class="chart tall" id="c-range"></svg><p class="legend">Each bar runs from bedtime (top) to waking up</p></div>
  <div class="card"><h2>Hours slept</h2><svg class="chart" id="c-hrs"></svg><p class="legend">Dashed line is your goal</p></div>
  <div class="card"><h2>Sleep quality, last 30 nights</h2>${(()=>{const c=[0,0,0,0,0,0],cut=days(30)[0];L.filter(s=>s.date>=cut).forEach(s=>c[Math.round(num(s.q))||0]++);const QC=['','#e5484d','#ff8a3d','var(--food)','var(--water)','#2bb673'];return split([5,4,3,2,1].map(i=>[QL[i],c[i],QC[i]]),'nights',c.reduce((a,b)=>a+b,0)+'<small>nights</small>')})()}</div>
  <div class="card"><h2>Nights you hit your goal</h2>${(()=>{const d14=days(14),hit=d14.filter(d=>by[d]&&num(by[d].hours)>=num(goals.sleep)).length,lg=d14.filter(d=>by[d]).length;return goalSet([{l:'Last 7 nights',v:days(7).filter(d=>by[d]&&num(by[d].hours)>=num(goals.sleep)).length,g:7,c:'var(--sleep)',val:days(7).filter(d=>by[d]&&num(by[d].hours)>=num(goals.sleep)).length+'/7',of:`nights ≥ ${goals.sleep} h`},{l:'Last 14 nights',v:hit,g:14,c:'var(--sleep)',val:hit+'/14',of:`${lg} logged`}],true)})()}</div>
  <div class="card"><h2>Recent nights</h2>${L.length?L.slice(-14).reverse().map(s=>`<div class="item"><div><b>${nice(s.date)}</b><small>${esc(s.bed)} to ${esc(s.wake)} · ${QL[s.q]||''}</small></div><span class="num">${fmtH(num(s.hours))}</span><button class="x" data-act="del" data-id="${esc(s.id)}" aria-label="Delete night">${IC.x}</button></div>`).join(''):'<p class="mute">No nights logged yet.</p>'}</div>`;
},
progress(){
  const W=strength(),C=cardio(),now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
  const ms=fmt(mon),lm=fmt(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()-7));
  const sess=[...W,...C],thisWk=sess.filter(e=>e.date>=ms).length;
  const vol=(a,b)=>W.filter(e=>e.date>=a&&e.date<b).reduce((s,e)=>s+num(e.volume),0);
  const vThis=vol(ms,'9999'),vLast=vol(lm,ms);
  let streak=0;{const tr=trained();for(let k=0;k<104;k++){const a=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()-7*k);let hit=false;for(let j=0;j<7;j++)if(tr[fmt(new Date(a.getFullYear(),a.getMonth(),a.getDate()+j))])hit=true;if(hit)streak++;else if(k>0)break}}
  const tr=trained(),st=new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()-7*15),t=today();let cells='';
  for(let i=0;i<112;i++){const d=fmt(new Date(st.getFullYear(),st.getMonth(),st.getDate()+i));cells+=`<i class="${d>t?'fut':tr[d]?'l'+tr[d]:''}" title="${dm(d)}"></i>`}
  const freq={};W.forEach(w=>w.exercises.forEach(x=>freq[x.n]=(freq[x.n]||0)+1));
  const exs=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]);if(!exs.includes(pxSel))pxSel=exs[0]||null;
  const cut=fmt(new Date(now.getFullYear(),now.getMonth(),now.getDate()-29));
  const wts=all('weight').sort((a,b)=>a.date.localeCompare(b.date)),lw=wts.at(-1);
  const old=wts.filter(w=>w.date<=fmt(new Date(now.getFullYear(),now.getMonth(),now.getDate()-30))).at(-1)||wts[0];
  const chg=lw&&old&&lw!==old?r1(num(lw.kg)-num(old.kg)):null;
  const t0=today(),d7=days(7),kcB=kcalBy(),rtB=ratingBy(),slB={},prB={},mac={p:0,c:0,f:0};sleeps().forEach(s=>slB[s.date]=num(s.hours));
  all('meal').forEach(e=>{prB[e.date]=(prB[e.date]||0)+num(e.protein);if(d7.includes(e.date)){mac.p+=num(e.protein)*4;mac.c+=num(e.carbs)*4;mac.f+=num(e.fat)*9}});
  const tm=sumMeals(t0),hits=f=>d7.filter(f).length,wk7=(l,n,c)=>({l,v:n,g:7,c,val:n+'/7',of:'days'});
  const todayG=[{l:'Session',v:rtB[t0]||0,g:10,c:'var(--train)',val:rtB[t0]?r1(rtB[t0])+'/10':'–',of:'your rating'},{l:'Calories',v:tm.kcal,g:goals.kcal,c:'var(--food)',val:kfmt(tm.kcal),of:`of ${kfmt(goals.kcal)}`},{l:'Sleep',v:slB[t0]||0,g:goals.sleep,c:'var(--sleep)',val:slB[t0]?r1(slB[t0]):'–',of:`of ${goals.sleep} h`},{l:'Water',v:water(t0),g:goals.water,c:'var(--water)',val:lit(water(t0)),of:`of ${lit(goals.water)}`},{l:'Protein',v:tm.protein,g:goals.protein,c:'#2bb673',val:Math.round(tm.protein)+' g',of:`of ${goals.protein} g`}];
  const tg=tGoal(),tdn=trainDone(d7),tgI=tg.rest?{l:'Training days',v:tdn,g:Math.max(1,tg.target),c:'var(--train)',val:tdn+'/'+tg.target,of:`${tg.n} rest day${tg.n===1?'':'s'} a week`}:{l:'Workouts',v:tdn,g:tg.n,c:'var(--train)',val:tdn+'/'+tg.n,of:'workouts'};
  const weekG=[tgI,wk7('Rated',hits(d=>rtB[d]>0),'var(--train)'),wk7('Calories',hits(d=>kcB[d]&&Math.abs(kcB[d]-goals.kcal)<=goals.kcal*.1),'var(--food)'),wk7('Sleep',hits(d=>(slB[d]||0)>=goals.sleep),'var(--sleep)'),wk7('Water',hits(d=>water(d)>=goals.water),'var(--water)'),wk7('Protein',hits(d=>(prB[d]||0)>=goals.protein),'#2bb673')];
  const types={};if(true){W.filter(w=>w.date>=cut).forEach(()=>types.Gym=(types.Gym||0)+1);C.filter(c=>c.date>=cut).forEach(c=>{const k=c.kind||'Cardio';types[k]=(types[k]||0)+1})}
  const ms30=muscleSets(W.filter(w=>w.date>=cut)),msTot=Object.values(ms30).reduce((a,b)=>a+b,0);
  return `<div class="top"><h1>Progress</h1>${segStyle()}</div>
  <div class="stats">${stat('Workouts this week',thisWk)}${stat('Week streak',streak+(streak===1?' week':' weeks'))}${stat('Volume this week',kfmt(vThis)+' kg')}${stat('vs last week',vLast?(vThis>=vLast?'+':'')+Math.round((vThis-vLast)/vLast*100)+'%':'–')}</div>
  <h2 class="sec">Weekly plan</h2>
  ${planProgress()}
  <h2 class="sec">Goals</h2>
  <div class="card"><div class="row"><h2>Today</h2><button class="ghost" data-act="goals">Edit goals</button></div>${goalSet(todayG,true)}</div>
  <div class="card"><h2>Goals hit, last 7 days</h2><p class="mute">Your training goal, then days you reached each goal (calories count when within 10%; Rated is days you rated a workout)</p>${goalSet(weekG,true)}</div>
  <div class="card"><h2>Macro split, last 7 days</h2><p class="mute">Share of your calories from protein, carbs and fat</p>${split([['Protein',mac.p,'var(--train)'],['Carbs',mac.c,'var(--food)'],['Fat',mac.f,'var(--sleep)']],'kcal',kfmt(mac.p+mac.c+mac.f)+'<small>kcal</small>')}</div>
  <h2 class="sec">Training</h2>
  <div class="card"><h2>Training calendar</h2><p class="mute">Last 16 weeks · bright = gym, faint = cardio</p><div class="heat">${cells}</div></div>
  <div class="card"><h2>Weekly volume</h2><svg class="chart" id="c-wvol"></svg><p class="legend">Total kg lifted (weight × reps) per week, warm-ups left out</p></div>
  <div class="card" id="px-card"><h2>Exercise progress</h2>${exs.length?`<select class="pick" id="px-sel" aria-label="Choose exercise">${exs.map(n=>`<option ${n===pxSel?'selected':''}>${esc(n)}</option>`).join('')}</select><div id="px-body"></div>`:'<p class="mute">Log a gym workout to see progress for each exercise.</p>'}</div>
  <div class="card"><h2>Muscles trained, last 30 days</h2><p class="mute">Working sets per muscle group</p>${split(Object.entries(ms30).sort((a,b)=>b[1]-a[1]),'sets',msTot+'<small>sets</small>')}</div>
  <div class="card"><h2>Workout types, last 30 days</h2><p class="mute">Sessions of gym training and each kind of cardio</p>${split(Object.entries(types).sort((a,b)=>b[1]-a[1]),'sessions',Object.values(types).reduce((a,b)=>a+b,0)+'<small>sessions</small>')}</div>
  <div class="card"><div class="row"><h2>Body weight</h2><button class="ghost" data-act="weight">${IC.plus} Log</button></div>${lw?`<div class="stats" style="margin-top:12px">${stat('Latest · '+nice(lw.date),r1(num(lw.kg))+' kg')}${stat('Change in 30 days',chg==null?'–':(chg>0?'+':'')+chg+' kg')}</div><svg class="chart" id="c-wt"></svg>`:'<p class="mute">Log your weight now and then to see the trend.</p>'}</div>`;
}
};
const AFTER={
food(){const d=days(14),k=kcalBy(),p={};all('meal').forEach(e=>p[e.date]=(p[e.date]||0)+num(e.protein));const L=d.map(x=>String(parse(x).getDate()));const hi=d.indexOf(foodDate);
  chart('c-kcal',{labels:L,values:d.map(x=>k[x]||0),goal:+goals.kcal,color:'var(--food)',unit:'kcal',hi:hi>=0?hi:null});
  chart('c-prot',{labels:L,values:d.map(x=>p[x]||0),goal:+goals.protein,color:'var(--train)',unit:'g',hi:hi>=0?hi:null})},
sleep(){const d=days(14),by={};sleeps().forEach(s=>by[s.date]=s);const L=d.map(x=>DOW[parse(x).getDay()].slice(0,2));
  chart('c-range',{kind:'range',labels:L,values:d.map(x=>by[x]?[bedH(by[x].bed),bedH(by[x].bed)+num(by[x].hours)]:null),color:'var(--sleep)'});
  chart('c-hrs',{kind:'line',labels:L,values:d.map(x=>by[x]?num(by[x].hours):null),goal:+goals.sleep,color:'var(--sleep)',unit:'h'})},
progress(){const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));const W=strength();
  const wk=Array.from({length:8},(_,i)=>new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()-7*(7-i)));
  chart('c-wvol',{labels:wk.map(d=>d.getDate()+' '+MON[d.getMonth()]),values:wk.map(d=>{const a=fmt(d),b=fmt(new Date(d.getFullYear(),d.getMonth(),d.getDate()+7));return W.filter(w=>w.date>=a&&w.date<b).reduce((s,w)=>s+num(w.volume),0)}),color:'var(--train)',unit:'kg',hi:7});
  drawPx();planChart();
  const wts=all('weight').sort((a,b)=>a.date.localeCompare(b.date)).slice(-60);if(wts.length)chart('c-wt',{kind:'line',zoom:true,join:true,labels:wts.map(w=>dm(w.date)),values:wts.map(w=>num(w.kg)),color:'var(--water)',unit:'kg'})}
};
function drawPx(){const b=$('px-body');if(!b||!pxSel)return;const h=exHistory(pxSel);const bw=h.every(x=>!x.best);
  const best=Math.max(0,...h.map(x=>bw?x.reps:x.best)),top=h.reduce((a,x)=>num(x.top?.w)>num(a?.w)?x.top:a,null);
  b.innerHTML=`<div class="stats" style="margin-top:8px">${stat(bw?'Most reps':'Best est. 1RM',bw?best:r1(best)+' kg')}${bw?'':stat('Heaviest set',top?r1(num(top.w))+' kg × '+num(top.r):'–')}${stat('Sessions',h.length)}</div><svg class="chart" id="c-px"></svg><p class="legend">${bw?'Best set reps per session':'Estimated one-rep max per session (Epley formula)'}</p>`;
  ro.unobserve?.($('c-px'));chart('c-px',{kind:'line',zoom:true,join:true,labels:h.map(x=>dm(x.date)),values:h.map(x=>bw?x.reps:r1(x.best)),color:'var(--train)',unit:bw?'reps':'kg'})}

/* ================= render & routing ================= */
const scr=$('scr');
function render(){
  const a=document.activeElement;
  if(a&&scr.contains(a)&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)){pending=true;return}
  pending=false;
  const g=E.get('goals');if(g)goals={...goals,...g};if(num(goals.water)<=30)goals.water=Math.max(1,num(goals.water))*250;
  ['steps','burn','km'].forEach(k=>{if(!(num(goals[k])>0))goals[k]={steps:8000,burn:500,km:5}[k]});applyTheme();
  ro.disconnect();charts.clear();
  if(!S[view])view='home';scr.innerHTML=S[view]();
  AFTER[view]?.();
  document.querySelectorAll('#tabs a').forEach(x=>x.toggleAttribute('aria-current',x.getAttribute('href')==='#'+view));
  mini();
}
scr.addEventListener('focusout',()=>setTimeout(()=>{if(pending)render()},0));
scr.addEventListener('change',e=>{if(e.target.id==='px-sel'){pxSel=e.target.value;drawPx()}});
const VIEWS=['home','train','food','supps','sleep','mind','health','progress'],OLD={overview:'home',workouts:'train',diet:'food'};
function route(){let v=location.hash.slice(1);v=OLD[v]||v;const nv=VIEWS.includes(v)?v:'home';const ch=nv!==view;view=nv;pending=false;document.activeElement?.blur?.();render();if(ch)scrollTo(0,0)}
addEventListener('hashchange',route);

/* ================= sheets ================= */
function sheet(html,mount){$('sheet-in').innerHTML=html;$('sheet').hidden=false;$('sheet-bg').hidden=false;$('sheet').scrollTop=0;document.body.classList.add('lock');mount?.()}
function closeSheet(){$('sheet').hidden=true;$('sheet-bg').hidden=true;$('sheet-in').innerHTML='';if($('live').hidden)document.body.classList.remove('lock');if(pending)render()}
function ask(text,ok){return new Promise(res=>{sheet(`<h2>${esc(text)}</h2><div class="btns"><button class="go" id="ask-ok" style="background:var(--bad)">${esc(ok)}</button><button class="ghost" id="ask-no">Cancel</button></div>`,()=>{$('ask-ok').onclick=()=>{closeSheet();res(true)};$('ask-no').onclick=()=>{closeSheet();res(false)}})})}
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('sheet').hidden)closeSheet();if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[role=button][data-act]')){e.preventDefault();e.target.click()}});

let recent=[];
function openMeal(m){
  if(!store)return;const seen=new Set();recent=[];
  all('meal').sort((a,b)=>(b.t||'').localeCompare(a.t||'')).forEach(x=>{const k=String(x.food).toLowerCase();if(!seen.has(k)&&recent.length<12){seen.add(k);recent.push(x)}});
  const gn=m?mealNo(m):nextMeal(foodDate),guess='Meal '+gn,top=Math.max(6,gn+1,...mealsOn(foodDate).map(x=>mealNo(x.meal)+1));
  sheet(`<h2>Add food</h2><p class="mute">${nice(foodDate)}</p>
  ${typeof mpBtn==='function'?mpBtn(guess):''}
  ${recent.length?`<p class="lbl">Tap a recent food to fill it in</p><div class="chips">${recent.map((x,i)=>`<button class="chip" data-act="chip" data-i="${i}">${esc(x.food)}</button>`).join('')}</div>`:''}
  <form id="f-meal" class="form">
  <label>Meal<select id="m-meal">${Array.from({length:top},(_,i)=>'Meal '+(i+1)).map(x=>`<option ${x===guess?'selected':''}>${x}</option>`).join('')}</select></label>
  <label>Calories<input id="m-kcal" type="number" min="0" inputmode="numeric" required></label>
  <label class="full">Food<input id="m-food" required placeholder="e.g. 2 roti with dal" autocomplete="off"></label>
  <label>Protein (g)<input id="m-p" type="number" min="0" step="any" inputmode="decimal"></label>
  <label>Carbs (g)<input id="m-c" type="number" min="0" step="any" inputmode="decimal"></label>
  <label>Fat (g)<input id="m-f" type="number" min="0" step="any" inputmode="decimal"></label>
  <button class="go full">Add food</button></form>`,()=>{$('f-meal').onsubmit=e=>{e.preventDefault();
    store.put(uid(),{type:'meal',date:foodDate,meal:$('m-meal').value,food:$('m-food').value.trim(),kcal:num($('m-kcal').value),protein:num($('m-p').value),carbs:num($('m-c').value),fat:num($('m-f').value),t:stamp()});closeSheet()}});
}
function fillChip(i){const x=recent[i];if(!x)return;$('m-food').value=x.food;$('m-kcal').value=num(x.kcal)||'';$('m-p').value=num(x.protein)||'';$('m-c').value=num(x.carbs)||'';$('m-f').value=num(x.fat)||''}
function openSleep(){
  if(!store)return;const last=sleeps().at(-1);
  sheet(`<h2>Log sleep</h2><form id="f-sleep" class="form">
  <label class="full">Woke up on<input id="s-date" type="date" value="${today()}" max="${today()}" required></label>
  <label>Went to bed<input id="s-bed" type="time" value="${esc(last?.bed||'23:00')}" required></label>
  <label>Woke up<input id="s-wake" type="time" value="${esc(last?.wake||'07:00')}" required></label>
  <div class="full"><p class="lbl">How did you sleep?</p><div class="seg">${QL.slice(1).map((q,i)=>`<label><input type="radio" name="sq" value="${i+1}" ${i===3?'checked':''}><span>${q}</span></label>`).join('')}</div></div>
  <p class="full mute" id="s-hrs"></p><button class="go full" style="background:var(--sleep)">Save</button></form>`,()=>{
    const up=()=>{const b=$('s-bed').value,w=$('s-wake').value;$('s-hrs').textContent=b&&w?'That’s '+fmtH(sleepHrs(b,w))+' of sleep.':''};['s-bed','s-wake'].forEach(i=>$(i).addEventListener('input',up));up();
    $('f-sleep').onsubmit=e=>{e.preventDefault();const date=$('s-date').value,bed=$('s-bed').value,wake=$('s-wake').value,old=all('sleep').find(x=>x.date===date);
      store.put(old?old.id:'sleep-'+date,{type:'sleep',date,bed,wake,hours:sleepHrs(bed,wake),q:+(document.querySelector('input[name=sq]:checked')?.value||4),t:stamp()});closeSheet()}});
}
/* Cardio activities: built-in list by group, plus the user's own (saved in the 'customcardio' entry). */
const CARDIO_LIB=[
 ['Running & walking',['Run','Treadmill Run','Trail Run','Sprints','Walk','Brisk Walk','Treadmill Walk','Incline Walk','Hike','Stair Climbing']],
 ['Cycling',['Cycling','Indoor Cycling','Spin Class','Mountain Biking','Stationary Bike']],
 ['Water',['Swim','Open Water Swim','Water Aerobics','Rowing','Kayaking','Stand-up Paddle','Surfing']],
 ['Machines',['Elliptical','Rowing Machine','Stair Climber','Ski Erg','Assault Bike']],
 ['Classes & intervals',['HIIT','Circuit Training','Skipping','Aerobics','Zumba','Dance','Kickboxing','Boxing','Martial Arts','Yoga','Pilates']],
 ['Sports',['Football','Cricket','Basketball','Badminton','Tennis','Table Tennis','Squash','Volleyball','Sports']],
 ['Other',['Skating','Skiing','Climbing','Other']]];
const myCardio=()=>E.get('customcardio')?.list||[];
const cardioKinds=()=>[...CARDIO_LIB.flatMap(g=>g[1]),...myCardio()];
function openCardio(pre){
  if(!store)return;
  const mine=myCardio(),last=cardio().filter(c=>c.kind).sort((a,b)=>wkey(b).localeCompare(wkey(a)))[0]?.kind,sel=pre||last||'Run';
  const opt=x=>`<option ${x===sel?'selected':''}>${esc(x)}</option>`;
  sheet(`<h2>Log cardio</h2><form id="f-cardio" class="form">
  <label>Activity<select id="c-kind">${mine.length?`<optgroup label="My activities">${mine.map(opt).join('')}</optgroup>`:''}${CARDIO_LIB.map(([g,l])=>`<optgroup label="${esc(g)}">${l.map(opt).join('')}</optgroup>`).join('')}<option value="__new">+ Add your own…</option></select></label>
  <label>Date<input id="c-date" type="date" value="${today()}" max="${today()}" required></label>
  <label class="full" id="c-new-l" hidden>New activity name<input id="c-new" placeholder="e.g. Rock climbing" autocomplete="off" maxlength="40"></label>
  <label>Minutes<input id="c-mins" type="number" min="1" inputmode="numeric" required></label>
  <label>Distance (km)<input id="c-km" type="number" min="0" step="any" inputmode="decimal"></label>
  <label class="full">Calories burned<input id="c-kcal" type="number" min="0" inputmode="numeric"></label>
  <p class="full mute" id="c-msg"></p>
  <button class="go full">Save</button></form>`,()=>{
    const k=$('c-kind'),nl=$('c-new-l'),ni=$('c-new');
    const up=()=>{const n=k.value==='__new';nl.hidden=!n;ni.required=n;if(n)ni.focus()};k.addEventListener('change',up);up();
    $('f-cardio').onsubmit=e=>{e.preventDefault();let kind=k.value;
      if(kind==='__new'){kind=ni.value.trim().replace(/\s+/g,' ');if(!kind)return;
        const hit=cardioKinds().find(x=>x.toLowerCase()===kind.toLowerCase());
        if(hit)kind=hit;else store.put('customcardio',{type:'customcardio',list:[...myCardio(),kind]})}
      store.put(uid(),{type:'cardio',date:$('c-date').value,kind,mins:num($('c-mins').value),km:num($('c-km').value),kcal:num($('c-kcal').value),t:stamp()});closeSheet()}});
}
function newCardio(){
  if(!store)return;
  sheet(`<h2>Add cardio activity</h2><form id="f-nc" class="form"><label class="full">Activity name<input id="nc-n" required placeholder="e.g. Rock climbing" autocomplete="off" maxlength="40"></label><p class="full mute" id="nc-msg"></p><button class="go full">Save activity</button></form>`,()=>{
    $('nc-n').focus();
    $('f-nc').onsubmit=e=>{e.preventDefault();const n=$('nc-n').value.trim().replace(/\s+/g,' ');if(!n)return;
      if(cardioKinds().some(x=>x.toLowerCase()===n.toLowerCase())){$('nc-msg').textContent='“'+n+'” is already in the list.';return}
      store.put('customcardio',{type:'customcardio',list:[...myCardio(),n]});closeSheet();toast('Added '+n+' to your cardio')}});
}
function openWeight(){
  if(!store)return;const lw=all('weight').sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
  sheet(`<h2>Log body weight</h2><form id="f-wt" class="form"><label>Date<input id="wt-date" type="date" value="${today()}" max="${today()}" required></label><label>Weight (kg)<input id="wt-kg" type="number" min="20" max="400" step="0.1" inputmode="decimal" required value="${lw?r1(num(lw.kg)):''}"></label><button class="go full">Save</button></form>`,()=>{
    $('f-wt').onsubmit=e=>{e.preventDefault();const d=$('wt-date').value;store.put('weight-'+d,{type:'weight',date:d,kg:num($('wt-kg').value),t:stamp()});closeSheet()}});
}
function openGoals(sec){
  const D=[['kcal','Daily calories','kcal'],['protein','Protein','g'],['carbs','Carbs','g'],['fat','Fat','g']],O=[['sleep','Sleep','hours'],['steps','Steps','a day'],['burn','Calories to burn','kcal a day'],['km','Distance','km a day'],['rest','Rest timer','seconds'],['height','Height','cm']];
  const diet=sec==='diet',hasSample=[...E.values()].some(e=>e.sample);
  const fld=([k,l,u])=>`<label>${l} (${u})<input id="g-${k}" type="number" min="0" step="any" inputmode="decimal" value="${num(goals[k])}"></label>`;
  sheet(`<h2>${diet?'Food and water goals':'Goals and settings'}</h2>${diet?'':`<p class="lbl">Today so far</p>${goalSet([{l:'Session',v:ratingBy()[today()]||0,g:10,c:'var(--train)',val:ratingBy()[today()]?r1(ratingBy()[today()])+'/10':'–',of:'your rating'},{l:'Calories',v:sumMeals(today()).kcal,g:goals.kcal,c:'var(--food)',val:kfmt(sumMeals(today()).kcal),of:`of ${kfmt(goals.kcal)}`},{l:'Water',v:water(today()),g:goals.water,c:'var(--water)',val:lit(water(today())),of:`of ${lit(goals.water)}`}],true)}`}<form id="f-goals" class="form">
  <p class="lbl full">Food</p>${D.map(fld).join('')}
  <p class="full note" id="g-split"></p>
  <p class="lbl full">Water to drink each day</p>
  <label class="full">Water (litres)<input id="g-water" type="number" min="0.1" max="10" step="0.1" inputmode="decimal" value="${r1(num(goals.water)/1000)}"></label>
  <div class="chips full">${[2,2.5,3,3.5,4].map(v=>`<button type="button" class="chip" data-act="wpreset" data-v="${v}">${v} L</button>`).join('')}</div>
  ${diet?'':`<p class="lbl full">Training goal</p><div class="full"><p class="note">Set it by</p>${segC('tmode',[['sessions','Workouts a week'],['rest','Rest days a week']],tGoal().rest?'rest':'sessions')}</div><label class="full"><span id="g-tl">${tGoal().rest?'Rest days a week':'Workouts a week'}</span><input id="g-tnum" type="number" min="0" max="14" step="1" inputmode="numeric" value="${tGoal().n}"></label><p class="full note" id="g-tn"></p>
  <p class="lbl full">Sleep, activity and body</p>${O.map(fld).join('')}`}
  ${diet?'':`<p class="lbl full">Look</p><div class="full"><p class="note">Theme</p>${segC('theme',[['light','Light'],['dark','Dark'],['auto','Match iPhone']],['light','dark','auto'].includes(goals.theme)?goals.theme:'light')}</div>${bgSettingsHTML()}<div class="full"><p class="note">Goals, rings and breakdowns (muscles, macros, sleep quality…)</p>${segStyle()}</div><div class="full"><p class="note">Day-by-day charts (calories, volume, hours slept, weight…)</p>${segC('tstyle',[['auto','Mixed'],['bar','Bars'],['line','Lines']],TS())}</div><p class="full note">Chart choices are saved straight away.</p>`}
  <button class="go full">Save goals</button></form>
  ${diet?'':'<div id="acct-box"></div>'}
  ${hasSample&&!diet?'<div class="btns"><button class="ghost" data-act="clear-sample">Remove sample data</button></div>':''}`,()=>{
    const split=()=>{const p=num($('g-protein').value)*4,c=num($('g-carbs').value)*4,f=num($('g-fat').value)*9,t=p+c+f;$('g-split').textContent=t?`Your macros add up to ${Math.round(t).toLocaleString('en-IN')} kcal (protein ${Math.round(p/t*100)}%, carbs ${Math.round(c/t*100)}%, fat ${Math.round(f/t*100)}%).`:''};
    ['g-protein','g-carbs','g-fat'].forEach(i=>$(i).addEventListener('input',split));split();if(!diet){
      const tn=()=>{const r=goals.tmode==='rest',v=Math.round(num($('g-tnum').value));$('g-tl').textContent=r?'Rest days a week':'Workouts a week';$('g-tnum').max=r?7:14;$('g-tn').textContent=r?`Train on ${Math.max(0,7-v)} day${7-v===1?'':'s'} a week and rest on ${v}.`:`Do ${v} workout${v===1?'':'s'} a week (gym or cardio).`};
      $('g-tnum').addEventListener('input',tn);document.querySelectorAll('[data-k="tmode"]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>{$('g-tnum').value=tGoal().n;tn()})));tn();bgSettingsMount();window.BeyondCloud?.mountSettings?.($('acct-box'))}
    $('f-goals').onsubmit=e=>{e.preventDefault();const v={type:'goals'};[...D,...(diet?[]:O)].forEach(([k])=>v[k]=num($('g-'+k).value)||goals[k]);v.water=Math.round(num($('g-water').value)*1000)||goals.water;if(!diet){const n=Math.round(num($('g-tnum').value));if(goals.tmode==='rest')v.trest=Math.min(7,Math.max(0,n));else v.tsess=Math.min(14,Math.max(1,n||1))}goals={...goals,...v};store?.put('goals',{...goals,...v});closeSheet()}});
}
function waterCustom(d){
  if(!store)return;
  sheet(`<h2>Add water</h2><p class="mute">${nice(d)} · ${lit(water(d))} drank so far</p><form id="f-w" class="form"><label class="full">Amount (ml)<input id="w-ml" type="number" min="1" max="5000" inputmode="numeric" required placeholder="e.g. 330"></label><button class="go full" style="background:var(--water)">Add to total</button><button type="button" class="ghost full" id="w-set">Set the day’s total to this</button></form>`,()=>{
    const v=()=>num($('w-ml').value);
    $('f-w').onsubmit=e=>{e.preventDefault();setWater(d,water(d)+v());closeSheet()};
    $('w-set').onclick=()=>{if($('w-ml').value!==''){setWater(d,v());closeSheet()}}});
}
function newExercise(name,fromPick){
  if(!store)return;
  sheet(`<h2>Create exercise</h2><form id="f-ex" class="form"><label class="full">Exercise name<input id="nx-n" required value="${esc(name||'')}" placeholder="e.g. Cable Wrist Curl" autocomplete="off"></label>
  <label>Muscle group<select id="nx-m">${GROUPS.map(g=>`<option ${g==='Other'?'selected':''}>${g}</option>`).join('')}</select></label>
  <label>Equipment<select id="nx-e">${EQUIP.map(x=>`<option>${x}</option>`).join('')}</select></label>
  <div class="full nx-ph"><button type="button" class="exph" id="nx-ph" aria-label="Add photo">${IC.plus}</button><span class="mute" id="nx-pht">Photo (optional): tap to take or choose one</span></div>
  <p class="full danger" id="nx-msg" role="alert"></p>
  <button class="go full">Save exercise</button>${fromPick?'<button type="button" class="ghost full" data-act="nx-back">Back to exercise list</button>':''}</form>`,()=>{
    let ph='';
    $('nx-ph').onclick=async()=>{const p=await choosePhoto();if(p){ph=p;$('nx-ph').innerHTML=`<img class="exthumb" src="${p}" alt="">`;$('nx-pht').textContent='Photo added. Tap it to change.'}};
    $('f-ex').onsubmit=e=>{e.preventDefault();const n=$('nx-n').value.trim();if(!n)return;
      if(allEx().some(x=>x.n.toLowerCase()===n.toLowerCase())){$('nx-msg').textContent='There’s already an exercise called “'+n+'”.';return}
      const c=E.get('customex')?.list||[];store.put('customex',{type:'customex',list:[...c,{n,m:$('nx-m').value,e:$('nx-e').value}]},fromPick);if(ph)setExPhoto(n,ph);
      if(fromPick)pickExercises(n);else{closeSheet();toast('Added '+n+' to your exercises')}}});
}
function nameRoutine(def,exercises){
  sheet(`<h2>Save as routine</h2><p class="mute">${exercises.map(x=>esc(x.n)).join(' · ')}</p><form id="f-rt" class="form"><label class="full">Routine name<input id="rt-name" required value="${esc(def)}"></label><button class="go full">Save routine</button></form>`,()=>{
    $('f-rt').onsubmit=e=>{e.preventDefault();store?.put(uid(),{type:'routine',name:$('rt-name').value.trim()||def,ex:exercises.map(x=>({n:x.n,sets:Math.max(1,x.sets.length||x.sets||3),mode:x.mode,load:x.load,ss:x.ss})),t:stamp()});closeSheet()}});
}
function openWorkout(id){
  const w=E.get(id);if(!w)return;const prn=new Set((w.prs||[]).map(p=>p.n));
  sheet(`<h2>${esc(w.name)}</h2><p class="mute">${nice(w.date)} · ${durWords(w.mins)} · ${kfmt(w.volume)} kg · ${w.sets||0} sets</p>
  ${w.exercises.map(x=>{const b=Math.max(0,...x.sets.map(e1));return `<div class="dex"><div class="row"><h3>${esc(x.n)}${ssTag(w.exercises,x)}</h3>${prn.has(x.n)?'<span class="pr">PR</span>':''}</div>${x.note?`<p class="mute">${esc(x.note)}</p>`:''}<ol>${x.sets.map((s,i)=>`<li><span class="stype t-${s.t||'N'}">${setLabel(x.sets,i)}</span>${x.load==='bw'?'Body weight × ':''}${setTxt(s)}${b&&e1(s)===b?' <span class="mute">· best set</span>':''}</li>`).join('')}</ol></div>`}).join('')}
  ${rateHTML(id)}
  <div class="btns"><button class="go" data-act="w-repeat" data-id="${esc(id)}">Repeat this workout</button><button class="ghost" data-act="w-routine" data-id="${esc(id)}">Save as routine</button><button class="ghost danger" data-act="w-del" data-id="${esc(id)}">Delete workout</button></div>`);
}


