/* Elliptical orbit engine adapted from React Bits OrbitImages by Dominik Koch
   (https://reactbits.dev/animations/orbit-images, https://x.com/dominikkoch).
   Native DOM port for Flask/Jinja: evenly spaced path items, depth, hover pause,
   drag, reduced motion, keyboard navigation and real anchor fallbacks. */
(() => {
  'use strict';
  const root=document.querySelector('[data-cosmos-orbit]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const staticMode=()=>reduced.matches||document.body.matches('.reduced-motion,.high-contrast,.large-text,.simple-view');
  if (!root) {
    try { if(sessionStorage.getItem('mc-orbit-arrival')===location.pathname){
      sessionStorage.removeItem('mc-orbit-arrival');
      if(!staticMode()) document.querySelector('.site-shell')?.classList.add('cosmos-revealing');
    }} catch {}
    return;
  }
  const items=[...root.querySelectorAll('[data-orbit-item]')];
  if(items.length!==4)return;
  const ellipse=root.querySelector('ellipse');
  const pauseButton=document.querySelector('[data-orbit-pause]');
  let lap=.125,last=0,frame=0,hover=false,focus=false,paused=false,opening=false,drag=null,suppress=0,size=132,rx=1,ry=1,cx=0,cy=0;
  try{paused=sessionStorage.getItem('mc-orbit-pause')==='1'}catch{}
  const render=()=>{
    items.forEach((el,i)=>{
      const a=(lap+i/items.length)*2*Math.PI;
      const depth=(Math.sin(a)+1)/2;
      const scale=.89+.20*depth;
      const x=cx+rx*Math.cos(a)-size/2,y=cy+ry*Math.sin(a)-size/2;
      el.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
      el.style.zIndex=String(10+Math.round(depth*90));
      el.style.opacity=String(.86+.14*depth);
    });
  };
  const tick=t=>{
    frame=0;
    const dt=last?Math.min((t-last)/1000,.05):0;last=t;
    if(!staticMode()&&!paused&&!hover&&!focus&&!drag&&!opening&&!document.hidden)lap=(lap+dt/34)%1;
    render();
    if(!staticMode()&&!paused&&!hover&&!focus&&!opening&&!document.hidden)frame=requestAnimationFrame(tick);
  };
  const wake=()=>{if(!frame&&!staticMode()&&!paused&&!hover&&!focus&&!opening&&!document.hidden){last=0;frame=requestAnimationFrame(tick)}};
  const layout=()=>{
    if(staticMode()){
      root.removeAttribute('data-ready');items.forEach(el=>{el.style.removeProperty('transform');el.style.removeProperty('z-index');el.style.removeProperty('opacity')});return;
    }
    root.setAttribute('data-ready','');
    const w=root.clientWidth,h=root.clientHeight;
    size=Math.max(92,Math.min(154,w*.23,h*.33));
    rx=Math.max(1,(w-size*1.22)/2);ry=Math.max(1,(h-size*1.22)/2);cx=w/2;cy=h/2;
    root.style.setProperty('--orbit-size',size+'px');
    const svg=ellipse?.ownerSVGElement;
    svg?.setAttribute('viewBox','0 0 '+w+' '+h);
    ellipse?.setAttribute('cx',String(cx));ellipse?.setAttribute('cy',String(cy));ellipse?.setAttribute('rx',String(rx));ellipse?.setAttribute('ry',String(ry));
    render();wake();
  };
  if(pauseButton){pauseButton.hidden=staticMode();const sync=()=>{pauseButton.textContent=paused?'Resume orbit':'Pause orbit';pauseButton.setAttribute('aria-pressed',String(paused));document.querySelector('.cosmos-home')?.toggleAttribute('data-atmosphere-paused',paused)};sync();pauseButton.addEventListener('click',()=>{paused=!paused;try{sessionStorage.setItem('mc-orbit-pause',paused?'1':'0')}catch{}sync();wake()});}
  root.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true});
  root.addEventListener('pointerleave',()=>{hover=false;wake()});
  root.addEventListener('focusin',()=>{focus=true});
  root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focus=false;wake()}});
  root.addEventListener('pointerdown',e=>{if(staticMode()||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lap,active:false}});
  root.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x;if(!drag.active&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(e.clientY-drag.y)){drag.active=true;try{root.setPointerCapture(e.pointerId)}catch{}}if(drag.active){lap=drag.lap+dx/Math.max(300,root.clientWidth*1.5);render()}});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.active)suppress=performance.now()+350;drag=null;wake()};
  root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);root.addEventListener('lostpointercapture',end);
  root.addEventListener('click',e=>{
    const item=e.target.closest('[data-orbit-item]');if(!item||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    if(performance.now()<suppress){e.preventDefault();return}
    if(staticMode()||!Element.prototype.animate)return;
    e.preventDefault();if(opening)return;opening=true;
    window.dispatchEvent(new Event('mc-orbit-opening'));
    const b=item.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+30;
    const layer=document.createElement('div');layer.className='cosmos-expansion';layer.setAttribute('aria-hidden','true');
    const label=document.createElement('strong');label.textContent=item.textContent.trim();layer.append(label);document.body.append(layer);
    const destination=item.href;
    const targetURL=new URL(destination);
    const localTarget=root.hasAttribute('data-caregiver-orbit')&&targetURL.origin===location.origin&&targetURL.pathname===location.pathname&&targetURL.search===location.search&&targetURL.hash?document.getElementById(targetURL.hash.slice(1)):null;
    if(!localTarget){try{sessionStorage.setItem('mc-orbit-arrival',targetURL.pathname)}catch{}}
    const animation=layer.animate([{clipPath:'circle('+b.width/2+'px at '+x+'px '+y+'px)'},{clipPath:'circle('+radius+'px at '+x+'px '+y+'px)'}],{duration:570,easing:'cubic-bezier(.22,.76,.21,1)',fill:'forwards'});
    let navigated=false;const go=()=>{if(navigated)return;navigated=true;
      if(localTarget){location.hash=targetURL.hash;localTarget.focus({preventScroll:true});localTarget.scrollIntoView({block:'start',behavior:'instant'});layer.remove();opening=false;wake()}
      else location.assign(destination);
    };
    animation.finished.then(go,go);setTimeout(go,750);
  });
  window.addEventListener('pageshow',()=>{opening=false;document.querySelectorAll('.cosmos-expansion').forEach(e=>e.remove());wake()});
  window.addEventListener('resize',layout);
  reduced.addEventListener?.('change',()=>{layout();if(pauseButton)pauseButton.hidden=staticMode()});
  document.addEventListener('visibilitychange',wake);
  layout();
})();
