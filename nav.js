/* Beyond: going back.
   - Every pop-up sheet has a close (X) button and can be dragged down to close.
   - Back closes whatever is open first: a sheet, then the live workout (it keeps running
     in the bar at the bottom), then goes to the tab you were on before.
   - "Back" means the browser or Android back button, or, in the iPhone home-screen app,
     swiping in from the left edge of the screen. */
(()=>{
const sh=$('sheet'),lv=$('live');
const _sheet=sheet,_close=closeSheet,_openLive=openLive,_min=minimizeLive,_discard=discardLive;
const gateUp=()=>{const g=$('acct-gate');return !!g&&!g.hidden};
const anyOpen=()=>!sh.hidden||!lv.hidden;

/* Close button, pinned to the top of every sheet */
const top=document.createElement('div');top.className='sheet-top';
top.innerHTML=`<button type="button" class="x sheet-x" data-act="sheet-close" aria-label="Close">${IC.x}</button>`;
sh.insertBefore(top,sh.firstChild);

/* One history step while anything is open, so Back closes it instead of leaving the screen */
try{history.scrollRestoration='manual'}catch(e){}
let entry=false,skip=false;
function mark(){if(entry)return;try{history.pushState({beyondOv:1},'',location.href);entry=true}catch(e){}}
function unmark(){setTimeout(()=>{if(entry&&!anyOpen()){entry=false;skip=true;history.back()}},0)}
function closeOne(){if(!sh.hidden){_close();return true}if(!lv.hidden){_min();return true}return false}
addEventListener('popstate',()=>{
  if(skip){skip=false;if(anyOpen())mark();return}
  if(!entry)return;              /* moving between tabs: the app's own hash routing handles it */
  entry=false;closeOne();if(anyOpen())mark();
});
/* A link inside a sheet that changes tab closes the sheet */
addEventListener('hashchange',()=>{entry=false;if(!sh.hidden)_close()});
if(history.state?.beyondOv){skip=true;try{history.back()}catch(e){skip=false}}

sheet=function(h,m){sh.style.transform='';sh.style.transition='';const r=_sheet(h,m);mark();return r};
closeSheet=function(){_close();sh.style.transform='';sh.style.transition='';unmark()};
openLive=function(){_openLive();if(live)mark()};
minimizeLive=function(){_min();unmark()};
discardLive=function(){_discard();unmark()};

/* Tabs visited, so swiping back goes to the previous tab */
const tabs=[view];
addEventListener('hashchange',()=>setTimeout(()=>{
  if(tabs[tabs.length-1]===view)return;
  if(tabs[tabs.length-2]===view)tabs.pop();else{tabs.push(view);if(tabs.length>30)tabs.shift()}
},0));
function goBack(){
  if(gateUp())return;
  if(!sh.hidden){closeSheet();return}
  if(!lv.hidden){minimizeLive();return}
  if(view==='home')return;
  if(tabs.length>1)history.back();else location.hash='#home';
}

/* Drag a sheet down to close it */
let y0=null,drag=false;
sh.addEventListener('touchstart',e=>{
  y0=null;drag=false;
  if(e.touches.length!==1||sh.scrollTop>0)return;
  if(e.target.closest('input,select,textarea,[contenteditable],.mcards,.cseg'))return;
  y0=e.touches[0].clientY;
},{passive:true});
sh.addEventListener('touchmove',e=>{
  if(y0==null)return;
  const d=e.touches[0].clientY-y0;
  if(!drag&&(d<=0||sh.scrollTop>0)){y0=null;return}   /* scrolling the sheet, not closing it */
  drag=true;sh.style.transition='none';sh.style.transform=`translateY(${Math.max(0,d)}px)`;
  if(e.cancelable)e.preventDefault();
},{passive:false});
const endDrag=e=>{
  if(y0==null)return;
  const d=(e.changedTouches?.[0]?.clientY??y0)-y0;y0=null;
  if(!drag)return;drag=false;
  sh.style.transition='transform .18s ease-out';
  if(d>100){sh.style.transform='translateY(100%)';setTimeout(closeSheet,170)}
  else sh.style.transform='';
};
sh.addEventListener('touchend',endDrag);sh.addEventListener('touchcancel',endDrag);

/* Swipe in from the left edge to go back (home-screen app only: Safari already does this itself) */
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
if(standalone){
  const tip=document.createElement('div');tip.className='edge-back';tip.innerHTML=IC.back||'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  document.body.appendChild(tip);
  let sx=null,sy=0,on=false;
  addEventListener('touchstart',e=>{
    sx=null;on=false;const t=e.touches[0];
    if(e.touches.length!==1||t.clientX>24||gateUp())return;
    if(!anyOpen()&&view==='home')return;
    sx=t.clientX;sy=t.clientY;
  },{passive:true});
  addEventListener('touchmove',e=>{
    if(sx==null)return;const t=e.touches[0],dx=t.clientX-sx,dy=Math.abs(t.clientY-sy);
    if(!on&&dy>dx){sx=null;return}
    if(dx>10){on=true;tip.style.opacity=Math.min(1,dx/80);tip.style.transform=`translate(${Math.min(dx,90)/2}px,-50%)`;tip.classList.toggle('go',dx>80)}
  },{passive:true});
  const end=e=>{
    if(sx==null)return;const dx=(e.changedTouches?.[0]?.clientX??sx)-sx;sx=null;
    tip.style.opacity=0;tip.style.transform='';tip.classList.remove('go');
    if(on&&dx>80)goBack();on=false;
  };
  addEventListener('touchend',end,{passive:true});addEventListener('touchcancel',end,{passive:true});
}
})();
