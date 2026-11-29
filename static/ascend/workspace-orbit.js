/* Native Jinja-compatible adaptation of OrbitImages by Dominik Koch (React Bits).
   Elliptical motion, depth, introductory spread, hover/focus pause and drag.
   Actual anchors preserve keyboard, touch, modifier-click and no-JS navigation. */
for(const root of document.querySelectorAll('[data-workspace-orbit]')){
 const stage=root.querySelector('[data-orbit-stage]'),items=[...root.querySelectorAll('[data-orbit-item]')],track=root.querySelector('[data-orbit-track]'),button=root.querySelector('[data-orbit-pause]'),hint=root.querySelector('[data-orbit-hint]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
 let raf=0,last=0,phase=Math.PI/2,elapsed=0,visible=true,hover=false,focus=false,manual=false,drag=null,suppress=0,glide=0,dead=false;
 const tau=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const storedOff=()=>{try{return sessionStorage.getItem('mcAscendMotion')==='off'}catch{return false}};
 const staticMode=()=>reduced.matches||forced.matches||document.body.matches('.reduced-motion,.high-contrast,.large-text')||stage.clientWidth<250;
 const stopped=()=>manual||hover||focus||storedOff()||document.hidden;
 function render(){
  if(root.dataset.orbitLayout!=='animated')return;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  const iw=items[0].offsetWidth,ih=items[0].offsetHeight,rx=Math.max(20,(w-iw)/2-12),ry=Math.max(20,(h-ih)/2-15),tilt=w>600?-.07:0,cos=Math.cos(tilt),sin=Math.sin(tilt);
  track.setAttribute('cx',w/2);track.setAttribute('cy',h/2);track.setAttribute('rx',rx);track.setAttribute('ry',ry);track.setAttribute('transform','rotate('+tilt*180/Math.PI+' '+w/2+' '+h/2+')');
  const spread=1-Math.pow(1-clamp(elapsed/1.3,0,1),5);
  items.forEach((el,i)=>{
   let a=phase+tau*i/items.length,delta=((a-Math.PI/2+Math.PI)%tau+tau)%tau-Math.PI;
   a=Math.PI/2+delta*spread;
   const x=rx*Math.cos(a),y=ry*Math.sin(a),front=(Math.sin(a)+1)/2;
   const scale=.92+.18*front;
   el.style.transform='translate3d('+ (w/2+x*cos-y*sin-el.offsetWidth/2).toFixed(2)+'px,'+(h/2+x*sin+y*cos-el.offsetHeight/2).toFixed(2)+'px,0) scale('+scale.toFixed(3)+')';
   el.style.opacity=String(Math.max(.15,Math.min(1,elapsed/.35))*(.88+.12*front));
   el.style.zIndex=String(front>.5?110+Math.round(front*50):10+Math.round(front*50));
  });
 }
 function wake(){if(dead||raf||!visible||root.dataset.orbitLayout!=='animated'||document.hidden)return;last=0;raf=requestAnimationFrame(frame)}
 function frame(now){raf=0;if(dead||!visible||root.dataset.orbitLayout!=='animated'||document.hidden)return;
  const dt=last?clamp((now-last)/1000,0,.05):0;last=now;
  if(elapsed<1.3)elapsed=Math.min(1.3,elapsed+dt);
  else if(!stopped()&&!drag)phase+=dt*tau/36;
  if(!drag&&!stopped()&&Math.abs(glide)>.005){phase+=glide*dt;glide*=Math.exp(-dt*4)}
  render();root.dataset.orbitState=stopped()?'paused':'running';
  if(elapsed<1.3||(!stopped()&&!drag))raf=requestAnimationFrame(frame);
 }
 function sync(){
  if(staticMode()){if(raf)cancelAnimationFrame(raf);raf=0;root.dataset.orbitLayout='static';root.dataset.orbitState='paused';items.forEach(el=>{el.style.removeProperty('transform');el.style.removeProperty('opacity');el.style.removeProperty('z-index')});button.hidden=true;hint.hidden=true;elapsed=1.3;return}
  root.dataset.orbitLayout='animated';if(storedOff())elapsed=1.3;button.hidden=false;hint.hidden=false;button.textContent=manual?'Resume orbit':'Pause orbit';button.setAttribute('aria-pressed',String(manual));render();wake();
 }
 button.addEventListener('click',()=>{manual=!manual;sync()});
 stage.addEventListener('pointerenter',()=>{hover=true;wake()});
 stage.addEventListener('pointerleave',()=>{hover=false;wake()});
 root.addEventListener('focusin',()=>{focus=true;elapsed=1.3;render();wake()});
 root.addEventListener('focusout',()=>queueMicrotask(()=>{focus=root.contains(document.activeElement);wake()}));
 stage.addEventListener('pointerdown',e=>{if(root.dataset.orbitLayout!=='animated'||!e.isPrimary||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,phase,active:false,lastX:e.clientX,lastTime:performance.now()};glide=0});
 stage.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.active){if(Math.abs(dx)<8)return;if(Math.abs(dy)>Math.abs(dx)){drag=null;return}drag.active=true;elapsed=1.3;stage.setPointerCapture(e.pointerId);stage.dataset.orbitDragging='';}const rate=tau/Math.max(250,stage.clientWidth*1.7);phase=drag.phase+dx*rate;const now=performance.now();glide=clamp((e.clientX-drag.lastX)*rate/Math.max(.016,(now-drag.lastTime)/1000),-2,2);drag.lastX=e.clientX;drag.lastTime=now;render()});
 function end(e){if(!drag||e.pointerId!==drag.id)return;const active=drag.active;drag=null;delete stage.dataset.orbitDragging;if(active){suppress=performance.now()+450;if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId)}wake()}
 stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);
 stage.addEventListener('click',e=>{if(e.detail&&performance.now()<suppress){e.preventDefault();e.stopPropagation()}},true);
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(sync):null;ro?.observe(stage);window.addEventListener('resize',sync);
 const io=typeof IntersectionObserver==='function'?new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible&&raf){cancelAnimationFrame(raf);raf=0}if(visible)wake()}):null;io?.observe(root);
 const mo=new MutationObserver(sync);mo.observe(document.body,{attributes:true,attributeFilter:['class']});
 reduced.addEventListener('change',sync);forced.addEventListener('change',sync);
 document.addEventListener('visibilitychange',wake);
 document.querySelectorAll('[data-ascend-motion]').forEach(el=>el.addEventListener('click',()=>queueMicrotask(sync)));
 window.addEventListener('pagehide',e=>{if(raf)cancelAnimationFrame(raf);raf=0;if(!e.persisted){dead=true;ro?.disconnect();io?.disconnect();mo.disconnect();window.removeEventListener('resize',sync)}});
 window.addEventListener('pageshow',sync);sync();
}
