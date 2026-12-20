/* Beyond: supplements.
   Your list ('supplist'): [{id,name,dose,when:[slots],time,freq:{k:'daily'|'days'|'every'|'train',days:[0..6 Mon..Sun],n,start},note,paused}]
   What you took ('supp-YYYY-MM-DD'): {type:'supplog',date,taken:{'<id>|<slot>':time}} */
const SLOTS=[['wake','On waking'],['morning','Morning'],['breakfast','With breakfast'],['pre','Before workout'],['post','After workout'],['lunch','With lunch'],['afternoon','Afternoon'],['dinner','With dinner'],['evening','Evening'],['bed','Before bed'],['any','Any time']];
const SLOTN=Object.fromEntries(SLOTS);
const SUGG=['Creatine','Whey protein','Multivitamin','Vitamin D3','Omega-3 fish oil','Magnesium','Zinc','Vitamin B12','Iron','Caffeine','Electrolytes','Ashwagandha','Pre-workout','Casein'];
const FREQ=[['daily','Every day'],['days','Some days'],['every','Every few days'],['train','Training days']];
let suppDate=null,sd=null;
const supps=()=>E.get('supplist')?.list||[];
const suppLog=d=>E.get('supp-'+d)?.taken||{};
const isTrainDay=d=>{if([...strength(),...cardio()].some(e=>e.date===d))return true;if(typeof planFor!=='function')return false;const p=planFor(monOf(d))?.[(parse(d).getDay()+6)%7];return !!(p&&p.k!=='rest')};
/* is supplement s due on date d? */
/* stats=true leaves out days before you added it, so they don't count as missed */
function suppDue(s,d,stats){if(s.paused)return false;const f=s.freq||{k:'daily'};if(stats&&s.added&&d<s.added)return false;if(f.k==='every'&&f.start&&d<f.start)return false;
  if(f.k==='days')return (f.days||[]).includes((parse(d).getDay()+6)%7);
  if(f.k==='every'){const n=Math.max(1,num(f.n)||2),st=f.start||today();return Math.round((parse(d)-parse(st))/864e5)%n===0}
  if(f.k==='train')return isTrainDay(d);return true}
/* everything due on a date, one row per timing, in order through the day */
function suppRows(d,stats){const R=[];supps().forEach(s=>{if(!suppDue(s,d,stats))return;(s.when?.length?s.when:['any']).forEach(w=>R.push({s,w,k:s.id+'|'+w}))});
  const ord=Object.fromEntries(SLOTS.map(([k],i)=>[k,i]));return R.sort((a,b)=>(ord[a.w]??99)-(ord[b.w]??99)||(a.s.time||'').localeCompare(b.s.time||''))}
const suppPct=d=>{const R=suppRows(d,true);if(!R.length)return null;const L=suppLog(d);return R.filter(r=>L[r.k]).length/R.length};
const freqTxt=f=>!f||f.k==='daily'?'Every day':f.k==='days'?((f.days||[]).length?(f.days||[]).slice().sort().map(i=>PDAY[i]).join(', '):'No days picked'):f.k==='every'?`Every ${f.n||2} days`:'Training days';
function suppToggle(d,k){const L={...suppLog(d)};if(L[k])delete L[k];else L[k]=new Date().toISOString();store?.put('supp-'+d,{type:'supplog',date:d,taken:L})}

S.supps=function(){
  const d=suppDate||today(),R=suppRows(d),L=suppLog(d),done=R.filter(r=>L[r.k]).length,list=supps();
  const d30=days(30),per=list.map(s=>{let due=0,got=0;d30.forEach(x=>{if(!suppDue(s,x,true))return;(s.when?.length?s.when:['any']).forEach(w=>{due++;if(suppLog(x)[s.id+'|'+w])got++})});return {s,due,got}});
  let streak=0;for(let i=0;i<365;i++){const x=fmt(new Date(Date.now()-i*864e5)),p=suppPct(x);if(p==null)continue;if(p>=.999)streak++;else if(i>0)break}
  const groups=[];R.forEach(r=>{const g=groups.find(x=>x.w===r.w);g?g.rows.push(r):groups.push({w:r.w,rows:[r]})});
  return `<div class="top"><div><p class="sub">${new Date().toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Supplements</h1></div><button class="ghost" data-act="sup-new">${IC.plus} Add</button></div>
  <div class="datebar"><button class="icon" data-act="sup-d" data-v="-1" aria-label="Previous day">${IC.left}</button><b>${nice(d)}</b><button class="icon" data-act="sup-d" data-v="1" aria-label="Next day" ${d>=today()?'disabled':''}>${IC.right}</button></div>
  ${list.length?`<div class="card"><h2 style="margin:0">${!R.length?'Nothing due':done===R.length?'All taken 🎉':`${R.length-done} left to take`}</h2><p class="mute" style="margin:4px 0 0">${streak?`${streak} day streak of taking everything`:'Tick each one off as you take it'}</p>${R.length?goalSet([{l:'Taken',v:done,g:R.length,c:'var(--water)',val:`${done}/${R.length}`,of:d===today()?'today':nice(d)}],true):''}</div>
  ${groups.length?groups.map(g=>`<h2 class="sec">${SLOTN[g.w]||'Any time'}</h2><div class="card slist">${g.rows.map(r=>`<button type="button" class="srow2 ${L[r.k]?'on':''}" data-act="sup-take" data-k="${esc(r.k)}" aria-pressed="${!!L[r.k]}"><i class="sck">${IC.check}</i><span><b>${esc(r.s.name)}</b><small>${[r.s.dose,r.s.time?'at '+r.s.time:'',L[r.k]?'taken '+new Date(L[r.k]).toLocaleTimeString('en',{hour:'numeric',minute:'2-digit'}):''].filter(Boolean).map(esc).join(' · ')}</small></span></button>`).join('')}</div>`).join(''):'<div class="card"><p class="mute">Nothing is due on this day.</p></div>'}
  <h2 class="sec">Your supplements</h2><div class="card">${list.map(s=>`<button type="button" class="pdrow sitem" data-act="sup-edit" data-id="${esc(s.id)}"><span><b>${esc(s.name)}${s.paused?' <em class="tag">Paused</em>':''}</b><small>${[s.dose,(s.when||[]).map(w=>SLOTN[w]).join(', ')+(s.time?' ('+s.time+')':''),freqTxt(s.freq)].filter(Boolean).map(esc).join(' · ')}</small></span><i>›</i></button>`).join('')}<button class="add" data-act="sup-new" style="color:var(--water)">${IC.plus} Add supplement</button></div>
  <h2 class="sec">How regularly you take them</h2>
  <div class="card"><h2>Last 14 days</h2><svg class="chart" id="c-supp"></svg><p class="legend">Share of the day's supplements you took</p></div>
  <div class="card"><h2>Each supplement, last 30 days</h2>${per.filter(x=>x.due).map(x=>`<div class="hb"><span>${esc(x.s.name)}</span><div class="bar"><i style="width:${x.got/x.due*100}%;background:var(--water)"></i></div><b>${Math.round(x.got/x.due*100)}%</b></div>`).join('')||'<p class="mute">Nothing yet.</p>'}</div>`
  :`<div class="card empty-card"><h2>Track your supplements</h2><p class="mute">Add what you take, how much, when in the day and how often. Then tick each one off as you take it and see how regularly you stick to it.</p><button class="go full" data-act="sup-new" style="margin-top:12px">Add a supplement</button></div>`}`;
};
AFTER.supps=function(){const d=days(14);if($('c-supp'))chart('c-supp',{labels:d.map(dm),values:d.map(x=>{const p=suppPct(x);return p==null?null:Math.round(p*100)}),color:'var(--water)',unit:'%',goal:100,max:100})};

/* editor */
function suppEdit(id){
  if(!store)return;const s=supps().find(x=>x.id===id);
  sd=s?JSON.parse(JSON.stringify(s)):{id:'sp'+uid(),added:today(),name:'',dose:'',when:['morning'],time:'',freq:{k:'daily',days:[0,1,2,3,4,5,6],n:2,start:today()},note:'',paused:false};
  sd.freq={k:'daily',days:[0,1,2,3,4,5,6],n:2,start:today(),...(sd.freq||{})};suppSheet(!!s)}
function suppSync(){if(!$('sp-name'))return;sd.name=$('sp-name').value.trim();sd.dose=$('sp-dose').value.trim();sd.time=$('sp-time').value;sd.note=$('sp-note').value.trim();const n=$('sp-n');if(n)sd.freq.n=Math.max(2,Math.round(num(n.value))||2);const st=$('sp-start');if(st&&st.value)sd.freq.start=st.value}
function suppSheet(saved){const f=sd.freq;
  sheet(`<h2>${saved?'Edit supplement':'Add supplement'}</h2>
  <label style="margin-top:10px">Name<input id="sp-name" value="${esc(sd.name)}" placeholder="e.g. Creatine" autocomplete="off" list="sp-list"></label>
  ${saved?'':`<div class="chips">${SUGG.map(n=>`<button type="button" class="chip" data-act="sup-sug" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>`}
  <label style="margin-top:10px">Dose<input id="sp-dose" value="${esc(sd.dose)}" placeholder="e.g. 5 g, 1 capsule, 1 scoop" autocomplete="off"></label>
  <p class="lbl" style="margin-top:14px">When to take it <span class="mute">(pick one or more)</span></p>
  <div class="chips">${SLOTS.map(([k,l])=>`<button type="button" class="chip ${sd.when.includes(k)?'on':''}" data-act="sup-when" data-v="${k}" aria-pressed="${sd.when.includes(k)}">${l}</button>`).join('')}</div>
  <label style="margin-top:6px">Exact time <span class="mute">(optional)</span><input id="sp-time" type="time" value="${esc(sd.time||'')}"></label>
  <p class="lbl" style="margin-top:14px">How often</p>
  <div class="dseg">${FREQ.map(([k,l])=>`<button type="button" class="${f.k===k?'on':''}" data-act="sup-freq" data-v="${k}">${l}</button>`).join('')}</div>
  ${f.k==='days'?`<div class="chips">${PDAY.map((d,i)=>`<button type="button" class="chip ${f.days.includes(i)?'on':''}" data-act="sup-day" data-v="${i}">${d}</button>`).join('')}</div>`:''}
  ${f.k==='every'?`<div class="form"><label>Every how many days<input id="sp-n" type="number" min="2" inputmode="numeric" value="${f.n||2}"></label><label>Starting<input id="sp-start" type="date" value="${esc(f.start||today())}"></label></div>`:''}
  ${f.k==='train'?'<p class="note">Due on days you work out, or that your active split plans a workout.</p>':''}
  <label style="margin-top:12px">Note <span class="mute">(optional)</span><input id="sp-note" value="${esc(sd.note||'')}" placeholder="e.g. take with water, stop before bed" autocomplete="off"></label>
  <div class="btns"><button class="go" data-act="sup-save">${saved?'Save':'Add supplement'}</button>${saved?`<button class="ghost" data-act="sup-pause">${sd.paused?'Start taking again':'Pause (keep it, but nothing is due)'}</button><button class="ghost" data-act="sup-del" style="color:var(--bad)">Delete</button>`:''}</div>
  <p class="note">This is a tracker, not medical advice. Check doses with a doctor or pharmacist, especially if you take medicines.</p>`)}
function suppSave(){suppSync();if(!sd.name){$('sp-name').focus();toast?.('Give it a name');return}if(!sd.when.length)sd.when=['any'];
  const L=supps().filter(x=>x.id!==sd.id),old=supps().findIndex(x=>x.id===sd.id);old>=0?L.splice(old,0,sd):L.push(sd);
  closeSheet();store.put('supplist',{type:'supplist',list:L});toast?.(old>=0?'Saved':`${sd.name} added`)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="sup-"]');if(!b)return;const a=b.dataset.act,v=b.dataset.v;
  switch(a){
    case 'sup-new':suppEdit(null);break;
    case 'sup-edit':suppEdit(b.dataset.id);break;
    case 'sup-d':{const d=suppDate||today(),x=parse(d);const n=fmt(new Date(x.getFullYear(),x.getMonth(),x.getDate()+ +v));suppDate=n>=today()?null:n;render();break}
    case 'sup-take':suppToggle(suppDate||today(),b.dataset.k);break;
    case 'sup-sug':$('sp-name').value=v;if(!$('sp-dose').value){const D={'Creatine':'5 g','Whey protein':'1 scoop','Vitamin D3':'1 capsule','Omega-3 fish oil':'1 capsule','Multivitamin':'1 tablet','Magnesium':'1 capsule','Electrolytes':'1 sachet'};if(D[v])$('sp-dose').value=D[v]}
      if(v==='Pre-workout'||v==='Caffeine'){suppSync();sd.when=['pre'];suppSheet(false)}else if(v==='Casein'||v==='Magnesium'||v==='Ashwagandha'){suppSync();sd.when=['bed'];suppSheet(false)}else if(v==='Whey protein'){suppSync();sd.when=['post'];suppSheet(false)}break;
    case 'sup-when':{suppSync();const i=sd.when.indexOf(v);i>=0?sd.when.splice(i,1):sd.when.push(v);if(v!=='any')sd.when=sd.when.filter(x=>x!=='any');else sd.when=['any'];suppSheet(supps().some(x=>x.id===sd.id));break}
    case 'sup-freq':suppSync();sd.freq.k=v;if(v==='days'&&sd.freq.days.length===7)sd.freq.days=[];suppSheet(supps().some(x=>x.id===sd.id));break;
    case 'sup-day':{suppSync();const i=+v,D=sd.freq.days,j=D.indexOf(i);j>=0?D.splice(j,1):D.push(i);suppSheet(supps().some(x=>x.id===sd.id));break}
    case 'sup-save':suppSave();break;
    case 'sup-pause':suppSync();sd.paused=!sd.paused;suppSave();break;
    case 'sup-del':ask(`Delete ${sd.name||'this supplement'}? The days you ticked it off stay in your history.`,'Delete').then(ok=>{if(!ok)return;store.put('supplist',{type:'supplist',list:supps().filter(x=>x.id!==sd.id)})});break;
  }});
