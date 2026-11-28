import {makeRenderer} from './cinema-renderer.js';
const html=document.documentElement,body=document.body,desktop=matchMedia('(min-width: 900px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const toggle=document.querySelector('[data-cinema-toggle]');
const enabled=()=>html.classList.contains('mc-cinema')&&desktop.matches&&!body.matches('.simple-view,.high-contrast,.large-text');
if(toggle){toggle.hidden=!desktop.matches;toggle.textContent=html.classList.contains('mc-cinema')?'Classic view':'Cinema view';toggle.addEventListener('click',()=>{let url=new URL(location.href);url.searchParams.set('cinema',html.classList.contains('mc-cinema')?'0':'1');location.assign(url.href)});desktop.addEventListener?.('change',()=>{toggle.hidden=!desktop.matches})}
const route=body.dataset.cinemaRoute;
const map={dashboard:body.classList.contains('mc-app-caregiver')?4:0,games:1,play_game:1,family_page:2,reminders_page:3,caregiver_detail:4,patient_help:4,patient_settings:0,login:0,register:0,auth_complete:0,video_call_page:5};
let scene=null,art=null,previous=null,cleanup=null;
function setup(){
 if(!enabled()||route==='home'||!Object.hasOwn(map,route))return;
 body.dataset.cinemaPalette=String(map[route]);
 // Calls must retain every pixel for the video itself; never add a GPU scene there.
 if(route==='video_call_page'||route==='patient_help'||route==='patient_settings')return;
 const hero=document.querySelector('.auth-v2-story,.welcome-banner,.caregiver-hero,.play-header,.caregiver-detail-heading,.page-heading');
 if(!hero)return;
 art=document.createElement('div');art.className='interior-sculpture';art.setAttribute('aria-hidden','true');
 const canvas=document.createElement('canvas');canvas.hidden=true;const fallback=document.createElement('span');fallback.className='interior-fallback';fallback.textContent=['✳','◇','▧','◷','♡','▹'][map[route]];
 art.append(fallback,canvas);hero.append(art);hero.classList.add('interior-hero');previous=hero.querySelector('.mc-app-hero-art');
 const pause=()=>reduced.matches||body.classList.contains('reduced-motion')||html.dataset.cinemaMotion==='off';
 function mount(){try{canvas.hidden=false;scene=makeRenderer(canvas);scene.setScene(map[route]);scene.setPaused(pause());fallback.hidden=true;art.dataset.render='webgl';if(previous)previous.hidden=true}catch(e){canvas.hidden=true;fallback.hidden=false;art.dataset.render='static'}}
 mount();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene?.stop();scene=null;canvas.hidden=true;fallback.hidden=false;art.dataset.render='static'});
 canvas.addEventListener('webglcontextrestored',mount);
 const onMotion=()=>scene?.setPaused(pause());reduced.addEventListener?.('change',onMotion);document.addEventListener('cinema-motion',onMotion);cleanup=()=>{reduced.removeEventListener?.('change',onMotion);document.removeEventListener('cinema-motion',onMotion)};
 if(!pause()&&art.animate)art.animate([{opacity:0,transform:'translateX(22px) scale(.96)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.75,.2,1)'});
}
function refresh(){if(!enabled()){cleanup?.();cleanup=null;scene?.stop();scene=null;art?.parentElement?.classList.remove('interior-hero');art?.remove();art=null;if(previous)previous.hidden=false;delete body.dataset.cinemaPalette}else if(!art)setup()}
refresh();desktop.addEventListener?.('change',refresh);
