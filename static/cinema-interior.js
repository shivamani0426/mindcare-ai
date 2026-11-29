import {makeRenderer} from './cinema-renderer.js';
const html=document.documentElement,body=document.body,desktop=matchMedia('(min-width: 900px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const toggle=document.querySelector('[data-cinema-toggle]');
const enabled=()=>html.classList.contains('mc-cinema')&&desktop.matches&&!body.matches('.simple-view,.high-contrast,.large-text');
if(toggle){toggle.hidden=!desktop.matches;toggle.textContent=html.classList.contains('mc-cinema')?'Classic view':'Cinema view';toggle.addEventListener('click',()=>{let url=new URL(location.href);url.searchParams.set('cinema',html.classList.contains('mc-cinema')?'0':'1');location.assign(url.href)});desktop.addEventListener?.('change',()=>{toggle.hidden=!desktop.matches})}
const route=body.dataset.cinemaRoute;
const map={dashboard:body.classList.contains('mc-app-caregiver')?4:0,games:1,play_game:1,family_page:2,reminders_page:3,caregiver_detail:4,patient_help:4,patient_settings:0,login:0,register:0,auth_complete:0,video_call_page:5};
let scene=null,art=null,previous=null,cleanup=null,currentIndex=0,homeHero=null;
const photoPaths={0:'brain.webp',1:'games.webp',2:'memories.webp'};
const assetUrl=name=>new URL('cinema-assets/'+name,import.meta.url).href;
function setup(){
 if(!enabled()||route==='home'||!Object.hasOwn(map,route))return;
 body.dataset.cinemaPalette=String(map[route]);
 // Calls must retain every pixel for the video itself; never add a GPU scene there.
 if(route==='video_call_page'||route==='patient_help'||route==='patient_settings')return;
 const hero=document.querySelector('.auth-v2-story,.welcome-banner,.caregiver-hero,.play-header,.caregiver-detail-heading,.page-heading');
 if(!hero)return;
 homeHero=hero;currentIndex=map[route];
 art=document.createElement('div');art.className='interior-sculpture';art.setAttribute('aria-hidden','true');
 const canvas=document.createElement('canvas');canvas.hidden=true;const fallback=document.createElement('span');fallback.className='interior-fallback';fallback.textContent=['✳','◇','▧','◷','♡','▹'][map[route]];
 const photo=document.createElement('img');photo.className='interior-photo';photo.alt='';photo.decoding='async';photo.hidden=true;
 art.append(photo,fallback,canvas);hero.append(art);hero.classList.add('interior-hero');previous=hero.querySelector('.mc-app-hero-art');
 const pause=()=>reduced.matches||body.classList.contains('reduced-motion')||html.dataset.cinemaMotion==='off';
 function mount(){if(!art?.isConnected)return;try{canvas.hidden=false;scene??=makeRenderer(canvas);scene.setScene(currentIndex);scene.setPaused(pause());fallback.hidden=true;art.dataset.render='webgl';if(previous)previous.hidden=true}catch(e){canvas.hidden=true;fallback.hidden=false;art.dataset.render='static'}}
 function updateArt(){const file=photoPaths[currentIndex];if(file){scene?.setPaused(true);canvas.hidden=true;fallback.hidden=true;photo.hidden=false;art.dataset.render='photo';if(photo.src!==assetUrl(file))photo.src=assetUrl(file);if(previous)previous.hidden=true;}else{photo.hidden=true;mount()}}
 photo.addEventListener('error',()=>{if(!art?.isConnected||photo.hidden)return;photo.hidden=true;mount()});
 updateArt();canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scene?.stop();scene=null;canvas.hidden=true;if(photo.hidden){fallback.hidden=false;art.dataset.render='static'}});
 canvas.addEventListener('webglcontextrestored',()=>{if(photo.hidden)mount()});
 function sceneChange(e){if(e.detail.route!==route)return;const n=e.detail.index;if(route==='games'){const slot=document.querySelectorAll('.catalog-card .catalog-art')[n];if(!slot)return;slot.append(art);art.classList.add('catalog-sculpture');currentIndex=6+n;updateArt()}else if(route==='dashboard'&&body.classList.contains('mc-app-patient')){const targets=['.welcome-banner','.patient-today','.patient-checkin','.dashboard-main','.routine-panel','.call-contact-panel'];const slot=document.querySelector(targets[n]);if(!slot)return;if(n===0){hero.append(art);art.classList.remove('focus-sculpture')}else{slot.append(art);art.classList.add('focus-sculpture')}currentIndex=[0,3,0,1,3,5][n];updateArt()}}
 document.addEventListener('mindcare:open-scene',sceneChange);
 const onMotion=()=>scene?.setPaused(pause()||!photo.hidden);reduced.addEventListener?.('change',onMotion);document.addEventListener('cinema-motion',onMotion);cleanup=()=>{reduced.removeEventListener?.('change',onMotion);document.removeEventListener('cinema-motion',onMotion);document.removeEventListener('mindcare:open-scene',sceneChange)};
 if(!pause()&&art.animate)art.animate([{opacity:0,transform:'translateX(22px) scale(.96)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.75,.2,1)'});
}
function refresh(){if(!enabled()){cleanup?.();cleanup=null;scene?.stop();scene=null;homeHero?.classList.remove('interior-hero');art?.remove();art=null;if(previous)previous.hidden=false;delete body.dataset.cinemaPalette}else if(!art&&!body.dataset.cinemaPalette)setup()}
refresh();desktop.addEventListener?.('change',refresh);new MutationObserver(()=>refresh()).observe(body,{attributes:true,attributeFilter:['class']});
