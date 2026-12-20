/* Beyond: mental health check-ins.
   Everything lives in its own Mind tab: a daily check-in, trends and insights, plus quick check-ins before, during and after each workout.
   Each check-in is an entry {type:'mind',date,phase:'day'|'pre'|'mid'|'post',wid?,mood,energy,stress,note,t}, scores 1 to 5.
   Loaded after app2.js so it can add to the live workout screen and the workout summary. */
const MOODS=[['😣','Awful'],['😕','Low'],['😐','Okay'],['🙂','Good'],['😄','Great']];
const MSCALE={mood:{l:'Mood',lo:'Awful',hi:'Great'},energy:{l:'Energy',lo:'Drained',hi:'Charged'},stress:{l:'Stress',lo:'Calm',hi:'Very stressed'}};
const MPH={pre:'Before',mid:'During',post:'After',day:'Daily'};
const minds=()=>all('mind');
const mindId=(phase,wid,d)=>phase==='day'?'mind-day-'+(d||today()):'mind-'+wid+'-'+phase;
/* average of the check-ins of a day (daily ones count first, otherwise any) */
const mindDay=d=>{const a=minds().filter(m=>m.date===d&&num(m.mood));if(!a.length)return null;const dl=a.filter(m=>m.phase==='day'),u=dl.length?dl:a;const av=k=>{const v=u.filter(m=>num(m[k]));return v.length?v.reduce((s,m)=>s+num(m[k]),0)/v.length:null};return {mood:av('mood'),energy:av('energy'),stress:av('stress')}};
/* one row of five buttons for a scale */
function mRow(key,val,phase,wid){const S=MSCALE[key];
  return `<div class="mrow"><span class="mlab">${S.l}</span><div class="mopts mo-${key}">${[1,2,3,4,5].map(v=>`<button type="button" class="${num(val)===v?'on':''}" data-act="mind-set" data-k="${key}" data-v="${v}" data-ph="${phase}" data-w="${esc(wid||'')}" aria-label="${S.l} ${v} of 5${v===1?', '+S.lo:v===5?', '+S.hi:''}" aria-pressed="${num(val)===v}">${key==='mood'?MOODS[v-1][0]:v}</button>`).join('')}</div><div class="mends"><small>${S.lo}</small><small>${S.hi}</small></div></div>`}
/* a whole check-in: keys to ask for, and an optional note */
function mForm(phase,wid,keys,note){const m=E.get(mindId(phase,wid))||{};
  return keys.map(k=>mRow(k,m[k],phase,wid)).join('')+(note?`<input class="mnote" data-ph="${phase}" data-w="${esc(wid||'')}" value="${esc(m.note||'')}" placeholder="Anything on your mind? (optional)" aria-label="Note" autocomplete="off">`:'')}
const mSummary=m=>`${MOODS[num(m.mood)-1]?.[0]||''} <b>${MOODS[num(m.mood)-1]?.[1]||'–'}</b>${num(m.energy)?` · energy ${m.energy}/5`:''}${num(m.stress)?` · stress ${m.stress}/5`:''}`;
function mSave(phase,wid,patch){
  const id=mindId(phase,wid),o=E.get(id)||{type:'mind',date:phase==='day'?today():fmt(new Date(live?.start||Date.now())),phase,...(wid?{wid}:{})};
  /* quiet save while a workout or sheet is open, so typing isn't interrupted */
  store?.put(id,{...o,...patch,t:stamp()},!!(live&&!$('live').hidden)||!$('sheet').hidden);
}

/* ---------- daily check-in card ---------- */
function mindDailyCard(compact){
  const m=E.get(mindId('day')),done=m&&num(m.mood)&&num(m.energy)&&num(m.stress);
  if(compact&&done)return `<div class="card mindc mdone"><div class="row"><div><small class="mcap">Today's check-in</small><p>${mSummary(m)}</p></div><button class="ghost" data-act="mind-edit">Edit</button></div></div>`;
  return `<div class="card mindc" id="m-daily"><div class="row"><div><small class="mcap">${compact?'Mental health':'Today'}</small><h2>How are you today?</h2></div></div>${mForm('day',null,['mood','energy','stress'],!compact)}${compact?'':'<p class="note">One check-in a day. You can change it any time today.</p>'}</div>`;
}
function mEditDaily(){sheet(`<h2>Today's check-in</h2>${mForm('day',null,['mood','energy','stress'],true)}<div class="btns"><button class="go" data-act="sheet-close">Done</button></div>`)}

/* ---------- workout check-ins ---------- */
const mHas=(ph,wid)=>{const m=E.get(mindId(ph,wid));return !!(m&&num(m.mood))};
function mLiveHTML(){
  if(!live)return '';live.mskip=live.mskip||{};const wid=live.id;
  const sets=live.ex.reduce((a,x)=>a+x.sets.length,0),done=live.ex.reduce((a,x)=>a+x.sets.filter(s=>s.d).length,0),mins=(Date.now()-live.start)/60000;
  if(!mHas('pre',wid)&&!live.mskip.pre&&done===0)
    return `<div class="card mindc mlive"><div class="row"><div><small class="mcap">Before you start</small><h3>How do you feel right now?</h3></div><button class="ghost" data-act="mind-skip" data-ph="pre">Skip</button></div>${mForm('pre',wid,['mood','energy','stress'])}</div>`;
  const midDue=(sets>=4&&done>=Math.ceil(sets/2))||mins>=25;
  if(midDue&&!mHas('mid',wid)&&!live.mskip.mid)
    return `<div class="card mindc mlive"><div class="row"><div><small class="mcap">Halfway check</small><h3>How's it going?</h3></div><button class="ghost" data-act="mind-skip" data-ph="mid">Skip</button></div>${mForm('mid',wid,['mood','energy'])}</div>`;
  const got=['pre','mid'].filter(p=>mHas(p,wid));
  return got.length?`<div class="mchips">${got.map(p=>{const m=E.get(mindId(p,wid));return `<button type="button" class="chip" data-act="mind-redo" data-ph="${p}">${MPH[p]}: ${MOODS[num(m.mood)-1][0]} ${MOODS[num(m.mood)-1][1]}</button>`}).join('')}</div>`:'';
}
function mLiveUpdate(){if(!live)return;const el=$('l-mind');if(el){const h=mLiveHTML();if(el.dataset.h!==h){el.innerHTML=h;el.dataset.h=h}}}
const _renderLive=renderLive;
renderLive=function(){_renderLive();const nm=$('l-name');if(nm&&!$('l-mind'))nm.insertAdjacentHTML('afterend','<div id="l-mind"></div>');mLiveUpdate()};
const _toggleDone=toggleDone;
toggleDone=function(i,j,row){_toggleDone(i,j,row);mLiveUpdate()};
setInterval(()=>{if(live&&!$('live').hidden)mLiveUpdate()},30000);
const _showSummary=showSummary;
showSummary=function(w){_showSummary(w);const b=document.querySelector('#sheet-in .btns');if(!b)return;
  const pre=E.get(mindId('pre',w.id));
  b.insertAdjacentHTML('beforebegin',`<div class="card mindc mpost"><small class="mcap">After your workout</small><h3>How do you feel now?</h3>${pre&&num(pre.mood)?`<p class="mute">Before you started: ${mSummary(pre)}</p>`:''}${mForm('post',w.id,['mood','energy','stress'],true)}<p class="mute" id="m-lift"></p></div>`);mLift(w.id)};
/* show the change from before to after, right after answering */
function mLift(wid){const el=$('m-lift');if(!el)return;const a=E.get(mindId('pre',wid)),b=E.get(mindId('post',wid));if(!a||!b||!num(a.mood)||!num(b.mood)){el.textContent='';return}
  const parts=[['mood',1],['energy',1],['stress',-1]].filter(([k])=>num(a[k])&&num(b[k])).map(([k,s])=>{const d=num(b[k])-num(a[k]);return d===0?`${MSCALE[k].l} same`:`${MSCALE[k].l} ${d>0?'+':''}${d}${(d*s>0)?' 👍':''}`});el.textContent='Change since you started: '+parts.join(' · ')}

/* ---------- insights (Health tab) ---------- */
function mindInsights(){
  const t=today(),d14=days(14),cut=days(30)[0],M=minds().filter(m=>m.date>=cut);
  const pairs=[...new Set(M.filter(m=>m.phase==='post').map(m=>m.wid))].map(w=>[E.get(mindId('pre',w)),E.get(mindId('post',w))]).filter(([a,b])=>a&&b&&num(a.mood)&&num(b.mood));
  const avg=(L,k)=>{const v=L.filter(x=>num(x[k]));return v.length?v.reduce((s,x)=>s+num(x[k]),0)/v.length:null};
  const cmp=k=>{const a=avg(pairs.map(p=>p[0]),k),b=avg(pairs.map(p=>p[1]),k);return [a,b]};
  const r=v=>v==null?'–':r1(v);
  const lift=k=>{const [a,b]=cmp(k);if(a==null||b==null)return '';const d=b-a,good=k==='stress'?d<0:d>0;return `<span class="pd ${Math.abs(d)<.05?'':good?'up':'down'}">${d>0?'▲ +':d<0?'▼ ':''}${Math.abs(d)<.05?'same':r1(d)}</span>`};
  const tr=trained(),dd=days(30).map(d=>({d,m:mindDay(d)})).filter(x=>x.m&&x.m.mood!=null);
  const tDays=dd.filter(x=>tr[x.d]),rDays=dd.filter(x=>!tr[x.d]),am=L=>L.length?L.reduce((s,x)=>s+x.m.mood,0)/L.length:null;
  const low=days(7).filter(d=>{const m=mindDay(d);return m&&m.mood!=null&&m.mood<=2}).length;
  const notes=minds().filter(m=>m.note).sort((a,b)=>(b.t||'').localeCompare(a.t||'')).slice(0,4);
  return `${low>=3?`<div class="card msupport"><h3>It's been a tough week</h3><p>You've felt low on ${low} of the last 7 days. That's worth taking seriously. Talking to someone you trust can help, and so can a professional.</p><p>In India you can call <a href="tel:14416"><b>Tele-MANAS on 14416</b></a> (free, 24×7, many languages). If you're in danger right now, call <a href="tel:112"><b>112</b></a>.</p></div>`:''}
  <div class="card"><h2>Last 14 days</h2><div class="chips">${['mood','energy','stress'].map(k=>`<button type="button" class="chip ${mindK===k?'on':''}" data-act="mind-k" data-v="${k}">${MSCALE[k].l}</button>`).join('')}</div><svg class="chart" id="c-mood"></svg><p class="legend">Daily average, 1 (${MSCALE[mindK].lo.toLowerCase()}) to 5 (${MSCALE[mindK].hi.toLowerCase()})</p></div>
  <div class="card"><h2>Training and your mind</h2><p class="mute">Before vs after your workouts, last 30 days (${pairs.length} workout${pairs.length===1?'':'s'} with both check-ins)</p>
  ${pairs.length?`<div class="pcmp">${['mood','energy','stress'].map(k=>{const [a,b]=cmp(k);return `<div><small>${MSCALE[k].l}</small><b>${r(a)} → ${r(b)}</b>${lift(k)}</div>`}).join('')}<div><small>Mood on training vs rest days</small><b>${r(am(tDays))} / ${r(am(rDays))}</b></div></div><p class="note">Out of 5. For stress, lower is better.</p>`:'<p class="mute" style="margin-top:8px">Answer the quick check-ins before and after a workout to see how training changes your mood, energy and stress.</p>'}</div>
  ${notes.length?`<div class="card"><h2>Recent notes</h2>${notes.map(n=>`<div class="item"><div><b>${esc(n.note)}</b><small>${MOODS[num(n.mood)-1]?.[0]||''} ${nice(n.date)} · ${MPH[n.phase]||''}</small></div></div>`).join('')}</div>`:''}`;
}
/* ---------- the Mind tab ---------- */
let mindK='mood';
S.mind=function(){
  const t=today(),ws=monOf(t),lw=addD(ws,-7),dn=(parse(t).getDay()+6)%7,wk=(a,b)=>{const L=[];for(let d=a;d<=b;d=addD(d,1)){const m=mindDay(d);if(m)L.push(m)}const av=k=>{const v=L.map(x=>x[k]).filter(x=>x!=null);return v.length?v.reduce((s,x)=>s+x,0)/v.length:null};return {mood:av('mood'),energy:av('energy'),stress:av('stress'),n:L.length}};
  const a=wk(ws,t),b=wk(lw,addD(lw,dn)),dl=(k,lb)=>{if(a[k]==null||b[k]==null)return '<span class="pd">–</span>';const d=a[k]-b[k];if(Math.abs(d)<.05)return '<span class="pd">same</span>';return `<span class="pd ${(lb?d<0:d>0)?'up':'down'}">${d>0?'▲':'▼'} ${r1(Math.abs(d))}</span>`};
  const wo=live?['pre','mid'].map(p=>[p,E.get(mindId(p,live.id))]).filter(x=>x[1]&&num(x[1].mood)):[];
  const todayW=all('mind').filter(m=>m.date===t&&m.phase!=='day'&&num(m.mood)).sort((x,y)=>(x.t||'').localeCompare(y.t||''));
  return `<div class="top"><div><p class="sub">${new Date().toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Mind</h1></div></div>
  ${mindDailyCard(false)}
  ${todayW.length?`<div class="card"><h2>Today's workout check-ins</h2>${todayW.map(m=>`<div class="item"><div><b>${MPH[m.phase]} · ${MOODS[num(m.mood)-1][0]} ${MOODS[num(m.mood)-1][1]}</b><small>${[num(m.energy)?'energy '+m.energy+'/5':'',num(m.stress)?'stress '+m.stress+'/5':'',m.note||''].filter(Boolean).map(esc).join(' · ')}</small></div></div>`).join('')}</div>`:''}
  <div class="card"><h2>This week vs last week</h2><p class="mute">Average of your check-ins, compared with the same point last week</p>
  <div class="pcmp">${['mood','energy','stress'].map(k=>`<div><small>${MSCALE[k].l}</small><b>${a[k]==null?'–':(k==='mood'?MOODS[Math.round(a[k])-1][0]+' ':'')+r1(a[k])}<small class="mute"> /5</small></b>${dl(k,k==='stress')}</div>`).join('')}<div><small>Days checked in</small><b>${a.n}<small class="mute"> / ${dn+1}</small></b></div></div></div>
  ${mindInsights()}
  <p class="note">Beyond is a tracker, not a replacement for care. If things feel heavy, talk to someone you trust or a professional.</p>`;
};
AFTER.mind=function(){const d=days(14),C={mood:'var(--sleep)',energy:'var(--train)',stress:'var(--water)'};if($('c-mood'))chart('c-mood',{kind:'line',join:true,labels:d.map(dm),values:d.map(x=>{const m=mindDay(x);return m&&m[mindK]!=null?r1(m[mindK]):null}),color:C[mindK],unit:'/5',max:5})};

/* ---------- taps ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="mind-"]');if(!b)return;const a=b.dataset.act;
  if(a==='mind-set'){const ph=b.dataset.ph,w=b.dataset.w||null,k=b.dataset.k,v=+b.dataset.v;
    b.parentElement.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});
    mSave(ph,w,{[k]:v});
    if(ph==='pre'||ph==='mid'){const m=E.get(mindId(ph,w)),need=ph==='pre'?['mood','energy','stress']:['mood','energy'];if(need.every(x=>num(m[x]))){setTimeout(()=>{mLiveUpdate();toast?.('Thanks, noted')},350)}}
    if(ph==='post')mLift(w);
    if(ph==='day'&&$('sheet').hidden){const m=E.get(mindId('day'));if(['mood','energy','stress'].every(x=>num(m[x])))setTimeout(render,400)}}
  else if(a==='mind-skip'){if(live){live.mskip=live.mskip||{};live.mskip[b.dataset.ph]=true;saveLive();mLiveUpdate()}}
  else if(a==='mind-redo'){const ph=b.dataset.ph;if(live)sheet(`<h2>${MPH[ph]} your workout</h2>${mForm(ph,live.id,ph==='mid'?['mood','energy']:['mood','energy','stress'])}<div class="btns"><button class="go" data-act="sheet-close">Done</button></div>`)}
  else if(a==='mind-edit')mEditDaily();
  else if(a==='mind-k'){mindK=b.dataset.v;const y=scrollY;render();scrollTo(0,y)}});
document.addEventListener('change',e=>{const n=e.target.closest('.mnote');if(n)mSave(n.dataset.ph,n.dataset.w||null,{note:n.value.trim()})});
/* first screen was drawn before this file loaded: draw again so the check-ins show */
try{render();if(live&&!$('live').hidden)renderLive()}catch(e){}
