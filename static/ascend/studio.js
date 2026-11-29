/* Original native Web Animations adaptations of blur/slide and staggered-list motion patterns.
No React runtime, no external tracking, no manipulation of forms or navigation. */
const root=document.documentElement,body=document.body;
if(root.classList.contains('mc-ascend')&&body.classList.contains('mc-studio-interior')){
 const media=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
 const disabled=()=>{let off=false;try{off=sessionStorage.getItem('mcAscendMotion')==='off'}catch{}return off||media.matches||forced.matches||body.matches('.simple-view,.high-contrast,.large-text,.reduced-motion')||body.dataset.cinemaRoute==='video_call_page'};
 const safe=el=>!el.closest('[hidden],dialog,.patient-support-quick,.patient-quick,.sos-callout,.incoming-call,.flash-area,.support-help-box,.caregiver-support-section,.family-photo-viewer')&&!el.matches('input,select,textarea,button,a');
 const active=new Set();
 const animate=(el,index=0)=>{if(disabled()||!el.animate||!safe(el)||!el.getClientRects().length)return;const anim=el.animate([{opacity:.78,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,delay:Math.min(index*36,144),easing:'cubic-bezier(.22,.75,.24,1)',fill:'backwards'});active.add(anim);anim.onfinish=anim.oncancel=()=>active.delete(anim);el.dataset.studioMotion='entered'};
 const stop=()=>{for(const a of active)a.cancel();active.clear()};
 if(!disabled()){
 const heading=document.querySelector('main h1');if(heading)animate(heading);
 const list=[...document.querySelectorAll('main .catalog-card,main .routine-item,main .reminder-row,main .caregiver-patient-card,main .account-security-method,main .game-shortcut')].filter(safe);
 if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.forEach((entry,i)=>{if(entry.isIntersecting){animate(entry.target,i);observer.unobserve(entry.target)}})},{threshold:.10});list.forEach(el=>observer.observe(el));window.addEventListener('pagehide',()=>observer.disconnect(),{once:true})}
 }
 document.querySelectorAll('.main-nav a.active').forEach(a=>a.setAttribute('aria-current','page'));
 media.addEventListener?.('change',stop);forced.addEventListener?.('change',stop);
 new MutationObserver(()=>{if(disabled())stop()}).observe(body,{attributes:true,attributeFilter:['class']});
 document.querySelectorAll('[data-ascend-motion]').forEach(el=>el.addEventListener('click',()=>queueMicrotask(()=>{if(disabled())stop()})));
 window.addEventListener('pagehide',stop);
}
