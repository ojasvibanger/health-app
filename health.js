/* Fit log, Health tab: fitness score with radar chart, heart rate and vitals, weight and BMI, steps and activity.
   Loaded after app.js and before app2.js. Buttons with data-act="h-..." are handled by HA below. */
const HA={};
const HEART='<svg class="i hi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-9.2-9.4C1.6 7.2 3.8 4 7.1 4c2 0 3.6 1.1 4.9 2.9C13.3 5.1 14.9 4 16.9 4c3.3 0 5.5 3.2 4.3 6.6C19.5 15.4 12 20 12 20z"/></svg>';
const SCALE='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8.5 9.5a5 5 0 0 1 7 0L13 12"/></svg>';
const vitals=()=>all('vital').sort((a,b)=>(a.at||a.date).localeCompare(b.at||b.date));
const stepsOn=d=>num(E.get('steps-'+d)?.n);
const weights=()=>all('weight').sort((a,b)=>a.date.localeCompare(b.date));
const bmiOf=kg=>{const h=num(goals.height)/100;return h>0.8&&kg>0?kg/(h*h):null};
const bmiInfo=b=>b==null?null:b<18.5?{t:'Below the healthy range',c:'var(--water)'}:b<25?{t:'You are in the healthy range',c:'#2bb673'}:b<27.5?{t:'You are slightly overweight',c:'var(--food)'}:b<30?{t:'You are overweight',c:'var(--train)'}:{t:'Well above the healthy range',c:'var(--bad)'};
const avgOf=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const pct100=v=>v==null?null:Math.round(Math.max(0,Math.min(1,v))*100);
const atLabel=v=>{const [d,t]=(v.at||v.date).split('T');return nice(d)+(t?' · '+t.slice(0,5):'')};

/* Six areas, each scored 0–100 for a set of days (null = nothing logged) */
function axes(ds){
  const sl={};sleeps().forEach(s=>sl[s.date]=num(s.hours));const last=ds.at(-1);
  const sleep=avgOf(ds.filter(d=>sl[d]).map(d=>sl[d]/num(goals.sleep)));
  const hyd=avgOf(ds.filter(d=>water(d)>0).map(d=>water(d)/num(goals.water)));
  const stp=avgOf(ds.filter(d=>stepsOn(d)>0).map(d=>stepsOn(d)/num(goals.steps)));
  /* training against your goal: workouts a week, or training days a week when you set rest days */
  const tg=tGoal(),trn=tg.target>0?trainDone(ds)/(tg.target*ds.length/7):1;
  const hr=avgOf(vitals().filter(v=>ds.includes(v.date)&&num(v.hr)&&(v.ctx||'Resting')==='Resting').map(v=>num(v.hr)));
  const hrS=hr==null?null:hr<=60?1:hr<=100?1-(hr-60)/80:Math.max(0,.5-(hr-100)/40);
  const w=weights().filter(x=>x.date<=last).at(-1),b=w?bmiOf(num(w.kg)):null;
  const bS=b==null?null:b>=18.5&&b<25?1:Math.max(0,1-(b<18.5?18.5-b:b-24.9)*.1);
  return [['Sleep',pct100(sleep),'var(--sleep)'],['Hydration',pct100(hyd),'var(--water)'],['Steps',pct100(stp),'#2bb673'],['BMI',pct100(bS),'var(--food)'],['Heart',pct100(hrS),'var(--bad)'],['Training',pct100(trn),'var(--train)']];
}
const scoreOf=A=>{const v=A.map(a=>a[1]).filter(x=>x!=null);return v.length>=2?Math.round(avgOf(v)):null};
const verdict=s=>s==null?'Log a few days of sleep, water, steps or vitals to get your score.':s>=85?'You’re in great shape this week.':s>=70?'Healthy habits on track.':s>=50?'Good start, a few areas to work on.':'Let’s build some healthy habits.';

function radar(sets){
  const W=330,H=290,cx=165,cy=145,R=98,n=6,ang=i=>-Math.PI/2+i*2*Math.PI/n,pt=(i,r)=>[cx+r*Math.cos(ang(i)),cy+r*Math.sin(ang(i))];
  let g='<defs><radialGradient id="rg"><stop offset="0" stop-color="var(--train)" stop-opacity=".05"/><stop offset="1" stop-color="var(--train)" stop-opacity=".32"/></radialGradient></defs>';
  [1,.75,.5,.25].forEach(f=>{g+=`<polygon points="${Array.from({length:n},(_,i)=>pt(i,R*f).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${f===1?'var(--card2)':'none'}" stroke="var(--line)" stroke-width="1.2"/>`});
  for(let i=0;i<n;i++){const [x,y]=pt(i,R);g+=`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)"/>`}
  sets.forEach(s=>{const P=s.a.map((a,i)=>pt(i,R*Math.max(.06,(a[1]||0)/100)).map(v=>v.toFixed(1)).join(','));g+=`<polygon points="${P.join(' ')}" fill="${s.fill}" stroke="${s.stroke}" stroke-width="${s.w}" stroke-linejoin="round"/>`});
  sets.at(-1).a.forEach((a,i)=>{const [x,y]=pt(i,R+24),anc=Math.abs(x-cx)<5?'middle':x>cx?'start':'end';g+=`<text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="${anc}" class="${a[1]==null?'na':''}">${a[0]}</text>`});
  return `<svg class="radar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(sets.at(-1).a.map(a=>a[0]+' '+(a[1]==null?'not logged':a[1])).join(', '))}">${g}</svg>`;
}

S.health=function(){
  const t=today(),d7=days(7),p7=days(14).slice(0,7),A=axes(d7),B=axes(p7),sc=scoreOf(A),sb=scoreOf(B);
  const V=vitals(),lv=V.at(-1),lhr=[...V].reverse().find(v=>num(v.hr)),lbp=[...V].reverse().find(v=>num(v.sys)&&num(v.dia)),lo2=[...V].reverse().find(v=>num(v.spo2));
  const Wt=weights(),lw=Wt.at(-1),b=lw?bmiOf(num(lw.kg)):null,bi=bmiInfo(b);
  const C=cardio().filter(c=>c.date===t),G=strength().filter(w=>w.date===t),st=stepsOn(t);
  const ckm=C.reduce((a,c)=>a+num(c.km),0),km=Math.max(ckm,st*0.00075),cmin=C.filter(c=>num(c.km)).reduce((a,c)=>a+num(c.mins),0);
  const burn=C.reduce((a,c)=>a+num(c.kcal),0)+G.reduce((a,w)=>a+num(w.mins)*5,0);
  const lastRun=cardio().filter(c=>num(c.km)&&num(c.mins)).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);
  const pace=ckm&&cmin?cmin/ckm:lastRun?num(lastRun.mins)/num(lastRun.km):null,paceTxt=pace?Math.floor(pace)+':'+pad(Math.round(pace%1*60)%60):'–';
  const ringT=(p,c,ic)=>`<div class="ar"><div class="rw">${ring(p,c)}<b style="color:${c}">${ic}</b></div>`;
  return `<div class="top"><div><p class="sub">${new Date().toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'})}</p><h1>Health</h1></div><button class="icon" data-act="goals" aria-label="Goals and settings">${IC.sliders}</button></div>
  <div class="card score-card">
    ${radar([{a:B,fill:'none',stroke:'var(--ink)',w:2.5},{a:A,fill:'url(#rg)',stroke:'var(--train)',w:3.5}])}
    <b class="score-n">${sc??'–'}</b>
    <p class="center score-v">${verdict(sc)}</p>
    ${sc!=null&&sb!=null?`<p class="center note">${sc>=sb?'Up':'Down'} ${Math.abs(sc-sb)} from last week (${sb})</p>`:''}
    <div class="slg"><span><i style="background:var(--train)"></i>This week</span><span><i style="background:var(--ink)"></i>Last week</span></div>
    <div class="axg">${A.map(a=>`<div><span>${a[0]}</span><b style="color:${a[1]==null?'var(--mute)':a[2]}">${a[1]??'–'}</b></div>`).join('')}</div>
    <p class="note center" style="margin-top:10px">Each area is scored out of 100 against your goals over the last 7 days. Heart uses resting readings; BMI needs your height.</p>
  </div>

  <div class="card"><div class="row"><h2>Heart rate</h2><button class="icon sm" data-act="h-vital" aria-label="Log heart rate and vitals">${IC.plus}</button></div>
    ${lhr?`<div class="bigval">${HEART}<b>${Math.round(num(lhr.hr))}</b><span>bpm</span></div><p class="center mute">${esc(lhr.ctx||'Resting')} · ${atLabel(lhr)}</p>`:'<p class="mute" style="margin:10px 0">No readings yet. Take your pulse (or read it from a watch) and log it here.</p>'}
    <div class="vt">
      <div class="vtile"><div class="row"><b>Pressure</b><svg class="i" viewBox="0 0 24 24" style="color:var(--train)"><path d="M2 12h4l2-5 4 10 2-5h8"/></svg></div><p><strong>${lbp?Math.round(num(lbp.sys))+'/'+Math.round(num(lbp.dia)):'–'}</strong> <small>mmHg</small></p></div>
      <div class="vtile"><div class="row"><b>Oxygen</b><svg class="i" viewBox="0 0 24 24" style="color:var(--water)"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg></div><p><strong>${lo2?Math.round(num(lo2.spo2)):'–'}</strong> <small>SpO2 %</small></p></div>
    </div>
    ${V.some(v=>num(v.hr))?'<svg class="chart" id="c-hr"></svg><p class="legend">Heart rate, last 20 readings</p>':''}
    ${V.length?`<details class="rec"><summary>Recent readings</summary>${[...V].reverse().slice(0,12).map(v=>`<div class="item"><div><b>${[num(v.hr)?Math.round(num(v.hr))+' bpm':'',num(v.sys)?Math.round(num(v.sys))+'/'+Math.round(num(v.dia))+' mmHg':'',num(v.spo2)?Math.round(num(v.spo2))+'% SpO2':''].filter(Boolean).join(' · ')}</b><small>${esc(v.ctx||'Resting')} · ${atLabel(v)}</small></div><button class="x" data-act="del" data-id="${esc(v.id)}" aria-label="Delete reading">${IC.x}</button></div>`).join('')}</details>`:''}
    <button class="go wide" style="margin-top:12px" data-act="h-vital">${IC.plus} Log a reading</button>
  </div>

  <div class="card"><div class="row"><h2>Weight</h2><button class="icon sm" data-act="weight" aria-label="Log weight">${IC.plus}</button></div>
    ${lw?`<div class="bigval"><span class="wico">${SCALE}</span><b>${r1(num(lw.kg))}</b><span>kg</span></div>
    ${b!=null?`<p class="center mute">${bi.t}</p><div class="bmi"><div class="bmibar"><i style="left:${Math.max(0,Math.min(100,(b-15)/(35-15)*100))}%"></i></div><div class="bmil"><span>15</span><span>18.5</span><span>25</span><span>30</span><span>35</span></div><p class="center"><b>BMI ${r1(b)}</b> <span class="mute">· height ${num(goals.height)} cm</span></p></div>`
      :'<button class="ghost wide" data-act="goals" style="margin-top:8px">Add your height to see your BMI</button>'}
    <svg class="chart" id="c-wt2"></svg><p class="legend">${nice(lw.date)} · BMI can’t tell muscle from fat, so strength athletes often read high.</p>`
    :'<p class="mute" style="margin:10px 0">Log your weight to see it here with your BMI.</p>'}
  </div>

  <div class="card"><div class="row"><h2>Activity today</h2><button class="ghost" data-act="h-steps">${IC.plus} Steps</button></div>
    <div class="acts">
      ${ringT(burn/num(goals.burn),'var(--water)','<svg class="i" viewBox="0 0 24 24"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>')}<b>${Math.round(burn)}</b><small>kcal burned</small></div>
      ${ringT(km/num(goals.km),'var(--ink)','<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/></svg>')}<b>${km>=1?r1(km)+' km':Math.round(km*1000)+' m'}</b><small>distance</small></div>
      ${ringT(st/num(goals.steps),'var(--train)',IC.run)}<b>${kfmt(st)}</b><small>steps</small></div>
    </div>
    <div class="stats" style="margin:14px 0 0">${stat('Pace'+(ckm?' today':lastRun?' · last run':''),pace?paceTxt+' /km':'–')}${stat('Steps goal',kfmt(goals.steps))}</div>
    <p class="note" style="margin-top:8px">Burned = cardio you logged plus about 5 kcal a minute of gym training. Distance uses your cardio or steps, whichever is more.</p>
    <svg class="chart" id="c-steps"></svg><p class="legend">Steps, last 14 days · dashed line is your goal</p>
    <div class="btns" style="grid-template-columns:1fr 1fr"><button class="ghost" data-act="h-steps">Log steps</button><button class="ghost" data-act="cardio">Log cardio</button></div>
  </div>`;
};
AFTER.health=function(){
  const hv=vitals().filter(v=>num(v.hr)).slice(-20);if(hv.length&&$('c-hr'))chart('c-hr',{kind:'line',zoom:true,join:true,labels:hv.map(v=>dm(v.date)),values:hv.map(v=>num(v.hr)),color:'var(--bad)',unit:'bpm'});
  const w=weights().slice(-60);if(w.length&&$('c-wt2'))chart('c-wt2',{kind:'line',zoom:true,join:true,labels:w.map(x=>dm(x.date)),values:w.map(x=>num(x.kg)),color:'var(--water)',unit:'kg'});
  const d=days(14);chart('c-steps',{labels:d.map(x=>String(parse(x).getDate())),values:d.map(stepsOn),goal:num(goals.steps),color:'var(--train)',unit:'steps',hi:13});
};

/* Home: colourful metric cards (tap to open Health) */
function metricCards(){
  const t=today(),A=axes(days(7)),sc=scoreOf(A),d7=days(7),wv=d7.map(water),mx=Math.max(1,...wv),st=d7.map(stepsOn),smx=Math.max(1,...st,num(goals.steps));
  const lhr=[...vitals()].reverse().find(v=>num(v.hr));
  const line=wv.map((v,i)=>`${(i*100/6).toFixed(1)},${(52-v/mx*44).toFixed(1)}`).join(' ');
  return `<div class="row" style="margin:20px 0 10px"><h2>Fitness metrics</h2><a class="seeall" href="#health">See all</a></div>
  <div class="mcards">
    <a class="mcard m-score" href="#health"><div class="row"><span>Score</span><svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div><div class="mbars">${A.map(a=>`<i style="height:${Math.max(8,a[1]||0)}%"></i>`).join('')}</div><b>${sc??'–'}${sc!=null?'<small>/100</small>':''}</b></a>
    <a class="mcard m-water" href="#food"><div class="row"><span>Hydration</span><svg class="i" viewBox="0 0 24 24"><path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11z"/></svg></div><svg class="mline" viewBox="0 0 100 56" preserveAspectRatio="none"><polyline points="${line}" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><b>${Math.round(water(t))}<small>ml</small></b></a>
    <a class="mcard m-steps" href="#health"><div class="row"><span>Steps</span>${IC.run}</div><div class="mbars">${st.map(v=>`<i style="height:${Math.max(6,v/smx*100)}%"></i>`).join('')}</div><b>${kfmt(stepsOn(t))}</b></a>
    <a class="mcard m-heart" href="#health"><div class="row"><span>Heart</span>${HEART}</div><div class="mpulse"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 22h30l6-14 8 26 7-18 4 6h45" fill="none" stroke="var(--bad)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div><b>${lhr?Math.round(num(lhr.hr)):'–'}<small>bpm</small></b></a>
  </div>`;
}

/* Log heart rate, SpO2, blood pressure */
HA['h-vital']=()=>{
  if(!store)return;const n=new Date(),def=fmt(n)+'T'+pad(n.getHours())+':'+pad(n.getMinutes());
  const CTX=['Resting','Just woke up','After workout','Boxing','Armwrestling','Walking'];
  sheet(`<h2>Log heart rate and vitals</h2><p class="mute">Fill in any of these. Your phone’s sensors can’t be read by this app, so type the numbers from your watch, a BP monitor or a pulse check.</p><form id="f-vital" class="form">
  <label class="full">When<input id="v-at" type="datetime-local" value="${def}" max="${def}" required></label>
  <label>Heart rate (bpm)<input id="v-hr" type="number" min="25" max="230" inputmode="numeric" placeholder="e.g. 68"></label>
  <label>Oxygen, SpO2 (%)<input id="v-o2" type="number" min="70" max="100" inputmode="numeric" placeholder="e.g. 98"></label>
  <label>Blood pressure, top<input id="v-sys" type="number" min="60" max="250" inputmode="numeric" placeholder="e.g. 120"></label>
  <label>Blood pressure, bottom<input id="v-dia" type="number" min="30" max="160" inputmode="numeric" placeholder="e.g. 80"></label>
  <div class="full"><p class="lbl">What were you doing?</p><div class="chips" id="v-chips">${CTX.map((c,i)=>`<button type="button" class="chip ${i?'':'on'}" data-v="${c}">${c}</button>`).join('')}</div><input id="v-ctx" value="Resting" aria-label="What were you doing" autocomplete="off"></div>
  <p class="full danger" id="v-msg" role="alert"></p>
  <button class="go full" style="background:var(--bad);color:#fff">Save reading</button></form>
  <p class="note">For your records only, not medical advice. Resting heart rate is best measured sitting quietly, before getting up.</p>`,()=>{
    $('v-chips').onclick=e=>{const c=e.target.closest('.chip');if(!c)return;$('v-chips').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===c));$('v-ctx').value=c.dataset.v};
    $('v-ctx').oninput=()=>$('v-chips').querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x.dataset.v===$('v-ctx').value));
    $('f-vital').onsubmit=e=>{e.preventDefault();const g=i=>num($(i).value),hr=g('v-hr'),o2=g('v-o2'),sys=g('v-sys'),dia=g('v-dia');
      if(!hr&&!o2&&!(sys&&dia)){$('v-msg').textContent=sys||dia?'Enter both blood pressure numbers.':'Enter at least one number.';return}
      if((sys||dia)&&!(sys&&dia)){$('v-msg').textContent='Enter both blood pressure numbers, or neither.';return}
      const at=$('v-at').value;store.put(uid(),{type:'vital',date:at.slice(0,10),at,hr:hr||null,spo2:o2||null,sys:sys||null,dia:dia||null,ctx:$('v-ctx').value.trim()||'Resting',t:stamp()});closeSheet();toast('Reading saved')}});
};
/* Log steps for a day */
HA['h-steps']=()=>{
  if(!store)return;
  sheet(`<h2>Log steps</h2><p class="mute">Copy the number from your iPhone’s Health app or your watch.</p><form id="f-st" class="form">
  <label>Date<input id="st-date" type="date" value="${today()}" max="${today()}" required></label>
  <label>Steps that day<input id="st-n" type="number" min="0" max="150000" inputmode="numeric" required value="${stepsOn(today())||''}"></label>
  <button class="go full">Save steps</button></form>`,()=>{
    $('st-date').onchange=()=>{$('st-n').value=stepsOn($('st-date').value)||''};
    $('f-st').onsubmit=e=>{e.preventDefault();const d=$('st-date').value,n=Math.round(num($('st-n').value));store.put('steps-'+d,{type:'steps',date:d,n,t:stamp()});closeSheet()}});
};

/* Theme: light (default), dark or follow the iPhone */
function applyTheme(){const th=['light','dark','auto'].includes(goals.theme)?goals.theme:'light',r=document.documentElement;if(th==='auto')delete r.dataset.theme;else r.dataset.theme=th;try{localStorage.setItem('beyond-theme',th)}catch(e){}
  applyBg();const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(document.body).backgroundColor||'#f2f2f4'}

/* ===== Background photo (Settings → Look). The photo is shrunk and kept on this phone only. ===== */
const BGK='fitlog-bg';let bgCache=null;
const bgGet=()=>{if(bgCache===null){try{bgCache=localStorage.getItem(BGK)||''}catch(e){bgCache=''}}return bgCache};
function bgSet(u){try{u?localStorage.setItem(BGK,u):localStorage.removeItem(BGK);bgCache=u||'';return true}catch(e){return false}}
function applyBg(show){
  const u=bgGet(),r=document.documentElement,on=!!u;r.classList.toggle('has-bg',on);
  if(on){r.style.setProperty('--bgimg',`url("${u}")`);r.style.setProperty('--bgdim',String(1-(show??num(goals.bgshow||60))/100));r.style.setProperty('--bgblur',num(goals.bgblur)+'px')}
  else ['--bgimg','--bgdim','--bgblur'].forEach(p=>r.style.removeProperty(p));
  if(on&&goals.bgaccent==='photo'&&goals.bgcolor)r.style.setProperty('--train',goals.bgcolor);else r.style.removeProperty('--train');
}
/* shrink the photo and find its strongest colour */
function readPhoto(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{try{const M=1400,k=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.round(im.naturalWidth*k),h=Math.round(im.naturalHeight*k);
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0,w,h);
    let data=c.toDataURL('image/jpeg',.82);if(data.length>1.6e6)data=c.toDataURL('image/jpeg',.6);
    const s=document.createElement('canvas');s.width=s.height=40;const sx=s.getContext('2d');sx.drawImage(im,0,0,40,40);const px=sx.getImageData(0,0,40,40).data;
    const B=Array.from({length:12},()=>({w:0,h:0,s:0}));
    for(let i=0;i<px.length;i+=4){const r=px[i]/255,g=px[i+1]/255,b=px[i+2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(d<.08)continue;
      const sa=d/(1-Math.abs(2*l-1));let hu=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hu=(hu*60+360)%360;const wt=sa*(1-Math.abs(l-.5)*1.6);if(wt<=0)continue;
      const k2=Math.floor(hu/30);B[k2].w+=wt;B[k2].h+=hu*wt;B[k2].s+=sa*wt}
    const best=B.reduce((a,b)=>b.w>a.w?b:a);const col=best.w>3?`hsl(${Math.round(best.h/best.w)} ${Math.round(Math.max(.62,Math.min(.9,best.s/best.w))*100)}% 50%)`:'';
    URL.revokeObjectURL(url);res({data,col})}catch(e){rej(e)}};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('bad image'))};im.src=url})}
const bgSettingsHTML=()=>`<div class="full" id="bg-set"></div>`;
function bgSettingsMount(){
  const el=$('bg-set');if(!el)return;const u=bgGet(),show=num(goals.bgshow||60);
  el.innerHTML=`<p class="note">Background photo</p>
  <div class="bgrow">${u?`<div class="bgthumb" style="background-image:url('${u}')"></div>`:'<div class="bgthumb empty">No photo</div>'}
   <div class="bgbtns"><label class="ghost bgpick">${u?'Change photo':'Choose a photo'}<input type="file" id="bg-file" accept="image/*" hidden></label>${u?'<button type="button" class="ghost danger" id="bg-rm">Remove photo</button>':''}</div></div>
  <p class="full danger" id="bg-msg" role="alert"></p>
  ${u?`<label class="bgsl">Photo visibility <span id="bg-sv">${show}%</span><input type="range" id="bg-show" min="10" max="95" step="5" value="${show}"></label>
  <p class="note">Blur</p>${segC('bgblur',[['0','None'],['8','Soft'],['20','Strong']],String(num(goals.bgblur)))}
  <p class="note" style="margin-top:8px">App colour</p>${segC('bgaccent',[['orange','Orange'],['photo','From photo']],goals.bgaccent==='photo'?'photo':'orange')}${goals.bgcolor?'':'<p class="note">This photo has no strong colour, so the app stays orange.</p>'}`:''}`;
  $('bg-file').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;$('bg-msg').textContent='';
    try{const {data,col}=await readPhoto(f);if(!bgSet(data)){$('bg-msg').textContent='That photo is too big to keep on this phone. Try another one.';return}
      goals={...goals,bgcolor:col,bgshow:goals.bgshow||60};store?.put('goals',{...goals,type:'goals'});applyBg();bgSettingsMount();toast('Background photo set')}
    catch(err){$('bg-msg').textContent='Couldn’t open that photo. Try a different one.'}};
  const rm=$('bg-rm');if(rm)rm.onclick=()=>{bgSet('');goals={...goals,bgcolor:''};store?.put('goals',{...goals,type:'goals'});applyBg();bgSettingsMount()};
  const sl=$('bg-show');if(sl){sl.oninput=()=>{$('bg-sv').textContent=sl.value+'%';applyBg(+sl.value)};sl.onchange=()=>{goals={...goals,bgshow:+sl.value};store?.put('goals',{...goals,type:'goals'})}}
}

/* ---------- Apple Health import (via an iPhone Shortcut) ----------
   Web apps can't read Apple Health directly, so a Shortcut reads it and opens a link like
   ?health=1&date=2026-12-21&steps=8432&bed=23:10&wake=06:55&kg=72.4&rhr=58
   Beyond saves whatever numbers are in the link, one entry per day (running it again just updates that day). */
(function(){
  const q=new URLSearchParams(location.search);if(q.get('health')!=='1')return;
  const int=v=>{const n=parseInt(String(v||'').replace(/[^0-9]/g,''),10);return isNaN(n)?null:n};
  const dec=v=>{let s=String(v||'').replace(/[^0-9.,]/g,'');if(s.includes(',')&&!s.includes('.'))s=s.replace(',','.');s=s.replace(/,/g,'');const n=parseFloat(s);return isNaN(n)?null:n};
  const tm=v=>{const m=String(v||'').match(/(\d{1,2})[:.](\d{2})\s*([ap]\.?m\.?)?/i);if(!m)return null;let h=+m[1];const ap=(m[3]||'').toLowerCase();if(ap.startsWith('p')&&h<12)h+=12;if(ap.startsWith('a')&&h===12)h=0;return h<24&&+m[2]<60?String(h).padStart(2,'0')+':'+m[2]:null};
  const dIn=String(q.get('date')||'').match(/^\d{4}-\d{2}-\d{2}$/)?q.get('date'):today();
  const steps=int(q.get('steps')),kg=dec(q.get('kg')),rhr=int(q.get('rhr')),bed=tm(q.get('bed')),wake=tm(q.get('wake'));
  const clean=()=>{try{history.replaceState(null,'',location.pathname+location.hash)}catch(e){}};
  let tries=0,warned=false;
  const go=()=>{
    if(!store){tries++;if(tries===8&&!warned){warned=true;toast('Sign in to Beyond here to bring in your Apple Health data')}if(tries<600)return setTimeout(go,500);return}
    setTimeout(()=>{
      const got=[];
      if(steps!=null&&steps>=0&&steps<=150000){store.put('steps-'+dIn,{type:'steps',date:dIn,n:steps,t:stamp(),src:'health'},true);got.push(steps.toLocaleString('en-IN')+' steps')}
      if(bed&&wake){const h=sleepHrs(bed,wake);if(h>=0.5&&h<=16){const old=all('sleep').find(x=>x.date===dIn);store.put(old?old.id:'sleep-'+dIn,{type:'sleep',date:dIn,bed,wake,hours:h,q:old?.q||4,t:stamp(),src:'health'},true);got.push(fmtH(h)+' sleep')}}
      if(kg!=null&&kg>=20&&kg<=400){store.put('weight-'+dIn,{type:'weight',date:dIn,kg:Math.round(kg*10)/10,t:stamp(),src:'health'},true);got.push(Math.round(kg*10)/10+' kg')}
      if(rhr!=null&&rhr>=25&&rhr<=220){store.put('hr-'+dIn,{type:'vital',date:dIn,at:dIn+'T'+(wake||'08:00'),hr:rhr,spo2:null,sys:null,dia:null,ctx:'Resting',t:stamp(),src:'health'},true);got.push('resting heart rate '+rhr)}
      clean();render();
      toast(got.length?'From Apple Health: '+got.join(' · '):'Apple Health link opened, but it had no numbers in it');
    },1200);
  };
  setTimeout(go,300);
})();

