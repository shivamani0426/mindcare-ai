/* No route interception or replacement of form/game logic. */
const root=document.documentElement,body=document.body;
const mq=matchMedia('(prefers-reduced-motion: reduce)');
const desktop=matchMedia('(min-width:900px)');
function active(){return root.classList.contains('mc-cinema')&&desktop.matches&&!body.matches('.simple-view,.high-contrast,.large-text')}
function motionOff(){return mq.matches||body.classList.contains('reduced-motion')||root.dataset.cinemaMotion==='off'}
const motion=document.querySelector('[data-cinema-interior-motion]');
try{if(sessionStorage.getItem('mcCinemaMotion')==='off')root.dataset.cinemaMotion='off'}catch(e){}
function updateMotion(){if(!motion)return;motion.hidden=!active();motion.textContent=motionOff()?'Motion off':'Motion on';motion.setAttribute('aria-pressed',String(!motionOff()));motion.disabled=mq.matches||body.classList.contains('reduced-motion')}
motion?.addEventListener('click',()=>{root.dataset.cinemaMotion=motionOff()?'on':'off';try{sessionStorage.setItem('mcCinemaMotion',root.dataset.cinemaMotion)}catch(e){}updateMotion();document.dispatchEvent(new Event('cinema-motion'))});
mq.addEventListener?.('change',updateMotion);desktop.addEventListener?.('change',updateMotion);updateMotion();document.dispatchEvent(new Event('cinema-motion'));
// Native same-origin navigation remains intact. Only the decorative page shell animates.
function enter(){if(!active()||motionOff()||!Element.prototype.animate)return;const hero=document.querySelector('.interior-hero,.call-heading');if(hero&&!document.startViewTransition){hero.animate([{filter:'brightness(.92)'},{filter:'brightness(1)'}],{duration:520,easing:'ease-out'});}const breadcrumb=document.querySelector('.mc-app-breadcrumb');breadcrumb?.animate([{transform:'translateX(-12px)'},{transform:'none'}],{duration:420,easing:'ease-out'})}
document.addEventListener('cinema-motion',()=>{if(motionOff())document.getAnimations().filter(a=>a.effect?.target?.closest?.('.interior-sculpture,.cinema-depth-board')).forEach(a=>a.cancel())});
enter();
// Physical-looking controls respond to pointer position without changing hit targets or answers.
const game=document.querySelector('#game-root');
if(game){game.classList.add('cinema-depth-board');game.addEventListener('pointermove',e=>{if(!active()||motionOff()||e.pointerType==='touch')return;const card=e.target.closest('.memory-card,.puzzle-tile,.choice');if(!card||card.disabled)return;const r=card.getBoundingClientRect();card.style.setProperty('--mc-rx',((.5-(e.clientY-r.top)/Math.max(1,r.height))*12).toFixed(2)+'deg');card.style.setProperty('--mc-ry',(((e.clientX-r.left)/Math.max(1,r.width)-.5)*12).toFixed(2)+'deg')});game.addEventListener('pointerout',e=>{const card=e.target.closest('.memory-card,.puzzle-tile,.choice');if(card&&!card.contains(e.relatedTarget)){card.style.removeProperty('--mc-rx');card.style.removeProperty('--mc-ry')}})}
