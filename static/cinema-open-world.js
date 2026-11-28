/* Focused scene navigation. Existing DOM, event handlers and forms retained. */
const root=document.documentElement,body=document.body,main=document.querySelector('#main');
const desktop=matchMedia('(min-width:900px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
const enabled=()=>root.classList.contains('mc-cinema')&&desktop.matches&&!body.matches('.simple-view,.high-contrast,.large-text');
let nav=null,groups=[],selected=0,original=new Map(),counter=null;
const inertBefore=new Map();
const query=s=>[...main.querySelectorAll(s)];
const group=(label,selectors)=>({label,nodes:selectors.flatMap(query)});
function show(el,visible){if(!original.has(el)){original.set(el,el.hasAttribute('data-open-inactive'));inertBefore.set(el,el.hasAttribute('inert'))}el.toggleAttribute('data-open-inactive',!visible);if(!visible){el.setAttribute('inert','');}else if(!inertBefore.get(el)){el.removeAttribute('inert')}}
function restore(){for(const [el,value] of original){el.toggleAttribute('data-open-inactive',value);el.toggleAttribute('inert',inertBefore.get(el))}original.clear();inertBefore.clear();if(body.dataset.cinemaRoute==='dashboard')body.dataset.cinemaPalette=body.classList.contains('mc-app-caregiver')?'4':'0';nav?.remove();nav=null;counter=null;groups=[];delete body.dataset.openWorld;delete body.dataset.openScene}
function select(i,focus=false){
 if(!groups.length)return;selected=(i+groups.length)%groups.length;
 groups.forEach((g,n)=>g.nodes.forEach(el=>show(el,n===selected)));
 body.dataset.openScene=String(selected);
 const route=body.dataset.cinemaRoute;if(route==='dashboard'&&body.classList.contains('mc-app-patient'))body.dataset.cinemaPalette=String([0,3,0,1,3,2][selected]);
 document.dispatchEvent(new CustomEvent('mindcare:open-scene',{detail:{route,index:selected}}));
 [...nav.querySelectorAll('[data-open-select]')].forEach((btn,n)=>{btn.setAttribute('aria-pressed',String(n===selected));if(focus&&n===selected)btn.focus()});
 counter.textContent=String(selected+1).padStart(2,'0')+' / '+String(groups.length).padStart(2,'0');
 if(!reduced.matches&&!body.classList.contains('reduced-motion')&&root.dataset.cinemaMotion!=='off')groups[selected].nodes.forEach(el=>el.animate?.([{opacity:.65,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'}));
}
function mount(){
 if(!main||!enabled()){restore();return}if(body.dataset.openWorld)return;
 const route=body.dataset.cinemaRoute;let defs=[];
 if(route==='dashboard'&&body.classList.contains('mc-app-patient'))defs=[group('Home',['.welcome-banner']),group('Today',['.patient-today']),group('Wellbeing',['.patient-checkin']),group('Play & activity',['.dashboard-main']),group('Daily routine',['.routine-panel']),group('Family & calls',['.call-contact-panel','.connection-card'])];
 else if(route==='dashboard'&&body.classList.contains('mc-app-caregiver'))defs=[group('Care circle',['.caregiver-hero','.caregiver-stats']),group('Connect',['.caregiver-middle-grid']),group('My people',['.caregiver-directory'])];
 else if(route==='games')defs=query('.catalog-card').map(el=>({label:el.querySelector('h2')?.textContent?.trim()||'Game',nodes:[el]}));
 body.dataset.openWorld=route;groups=defs.filter(g=>g.nodes.length);if(!groups.length)return;
 nav=document.createElement('nav');nav.className='open-world-navigation';nav.setAttribute('aria-label',route==='games'?'Choose a brain game':'Choose a care scene');
 counter=document.createElement('span');counter.className='open-world-count';counter.setAttribute('aria-live','polite');nav.append(counter);
 groups.forEach((g,n)=>{const btn=document.createElement('button');btn.type='button';btn.dataset.openSelect=String(n);btn.textContent=g.label;btn.addEventListener('click',()=>select(n));nav.append(btn)});
 nav.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!e.target.matches('[data-open-select]'))return;e.preventDefault();select(e.key==='Home'?0:e.key==='End'?groups.length-1:selected+(e.key==='ArrowRight'?1:-1),true)});
 const host=route==='games'?main.querySelector('.games-catalog'):main.querySelector('.caregiver-v2,.welcome-banner');host?.before(nav);if(!nav.isConnected){restore();return}
 const target=document.getElementById(location.hash.slice(1));const n=target?groups.findIndex(g=>g.nodes.some(el=>el===target||el.contains(target))):-1;select(n>=0?n:0);
}
if(main){mount();desktop.addEventListener?.('change',()=>enabled()?mount():restore());new MutationObserver(()=>enabled()?mount():restore()).observe(body,{attributes:true,attributeFilter:['class']});window.addEventListener('hashchange',()=>{const target=document.getElementById(location.hash.slice(1));if(target){const n=groups.findIndex(g=>g.nodes.some(el=>el===target||el.contains(target)));if(n>=0)select(n)}})}
