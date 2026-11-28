import {makeRenderer} from './cinema-renderer.js';
(()=>{'use strict';
const world=document.querySelector('[data-cinema-world]');if(!world)return;
const stage=world.querySelector('.cinema-stage'),canvas=world.querySelector('canvas'),fallback=world.querySelector('[data-cinema-fallback]');
const scenes=[
['EVERY MEMORY MATTERS','A little care.','A brighter day.','Cognitive support, daily care, and stronger family connection for a life with more clarity, comfort, and meaning.','Get started','✳'],
['PLAY AT YOUR PACE','Make every','connection count.','Discover gentle memory and thinking games. Every little effort matters.','Explore brain games','◇'],
['FAMILIAR FACES','Memories','worth keeping.','Keep familiar faces close and revisit meaningful moments with your family.','Explore memories','▧'],
['ONE STEP AT A TIME','A gentle rhythm.','A little routine.','Keep track of daily routines and reminders, at your own pace.','Explore reminders','◷'],
['CARE TOGETHER','Closer,','even from afar.','Stay connected with the caregivers you choose to trust.','Explore caregivers','♡'],
['MAKE TIME TO CONNECT','A familiar face.','A moment of joy.','Connect through private video calls with approved loved ones.','Explore video calls','▹']];
const art=world.querySelector('[data-cinema-reference]'),dots=[...world.querySelectorAll('[data-cinema-dot]')];
let index=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,renderer=null;
const motion=world.querySelector('[data-cinema-motion]'), buttons=[...world.querySelectorAll('[data-cinema-index]')],copy=world.querySelector('.cinema-copy'),cta=world.querySelector('[data-cinema-cta]'),login=world.querySelector('.cinema-sign').href,register=cta.href;
function select(i){index=(i+scenes.length)%scenes.length;let s=scenes[index];world.dataset.theme=String(index);stage.dataset.scene=String(index);
world.querySelector('[data-cinema-kicker]').textContent=String(index+1).padStart(2,'0')+' / '+s[0];const h=world.querySelector('[data-cinema-title]');const em=document.createElement('em');em.textContent=s[2];h.replaceChildren(document.createTextNode(s[1]),document.createElement('br'),em);world.querySelector('[data-cinema-description]').textContent=s[3];cta.href=index?login:register;cta.replaceChildren(document.createTextNode(s[4]+' '),Object.assign(document.createElement('span'),{textContent:'→'}));fallback.textContent=s[5];world.querySelector('[data-cinema-count]').textContent=String(index+1).padStart(2,'0')+' / 06';buttons.forEach((b,n)=>n===index?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));dots.forEach((b,n)=>n===index?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
if(index===0&&world.dataset.art==='reference'){renderer?.setPaused(true);canvas.hidden=true;fallback.hidden=true;}else{mountRenderer();if(renderer){canvas.hidden=false;fallback.hidden=true;renderer.setScene(index);renderer.setPaused(paused)}};world.style.setProperty('--scene-index',String(index));if(!paused&&copy.animate)copy.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'})}
function pause(p){paused=p;world.dataset.paused=String(p);motion.setAttribute('aria-pressed',String(p));motion.textContent=p?'Resume motion':'Pause motion';if(renderer)renderer.setPaused(p||(index===0&&world.dataset.art==='reference'))}
buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));dots.forEach((b,i)=>b.addEventListener('click',()=>select(i)));world.querySelector('[data-cinema-prev]').addEventListener('click',()=>select(index-1));world.querySelector('[data-cinema-next]').addEventListener('click',()=>select(index+1));motion.addEventListener('click',()=>pause(!paused));
world.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();select(index+(e.key==='ArrowRight'?1:-1))}});
let touch=null;stage.addEventListener('touchstart',e=>{touch=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});stage.addEventListener('touchend',e=>{if(!touch)return;const dx=e.changedTouches[0].clientX-touch[0],dy=e.changedTouches[0].clientY-touch[1];if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)select(index+(dx<0?1:-1));touch=null},{passive:true});
const mq=matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener?.('change',e=>pause(e.matches));
function mountRenderer(){if(renderer)return;try{canvas.hidden=false;renderer=makeRenderer(canvas);fallback.hidden=true}catch(e){canvas.hidden=true;fallback.hidden=false}}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer?.stop();renderer=null;canvas.hidden=true;fallback.hidden=false});canvas.addEventListener('webglcontextrestored',()=>select(index));
art?.addEventListener('error',()=>{world.dataset.art='fallback';select(index)});if(art?.complete&&!art.naturalWidth)world.dataset.art='fallback';
world.addEventListener('pointermove',e=>{if(paused||index!==0||e.pointerType==='touch')return;const r=world.getBoundingClientRect();world.style.setProperty('--art-x',((e.clientX-r.left)/r.width-.5)*8+'px');world.style.setProperty('--art-y',((e.clientY-r.top)/r.height-.5)*6+'px')});world.addEventListener('pointerleave',()=>{world.style.setProperty('--art-x','0px');world.style.setProperty('--art-y','0px')});
select(0);pause(paused);
let scrollSum=0,lastSwitch=0;stage.addEventListener('wheel',e=>{if(e.ctrlKey||window.innerWidth<900||document.documentElement.scrollHeight>innerHeight+8)return;e.preventDefault();scrollSum+=e.deltaY||e.deltaX;if(Math.abs(scrollSum)>80&&performance.now()-lastSwitch>700){select(index+(scrollSum>0?1:-1));scrollSum=0;lastSwitch=performance.now()}},{passive:false});
})();
