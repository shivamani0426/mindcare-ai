(()=>{const root=document.documentElement;root.classList.add('mc-ascend');try{sessionStorage.removeItem('mcAscendOff');sessionStorage.removeItem('mcCinema');sessionStorage.setItem('mcAscend','1');document.cookie='mcLayout=; Max-Age=0; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}catch(e){}const font=document.createElement('link');font.rel='stylesheet';font.href='/static/ascend/assets/inter.css';document.head.append(font)})();
/* Set the gate synchronously in the head, before the first content paint.
   This independent watchdog also covers failed module imports or stalled assets. */
(()=>{
 const root=document.documentElement;
 if(matchMedia('(forced-colors:active)').matches)return;
 root.classList.add('ascend-earth-first');
 root.dataset.ascendIntro='waiting';
 let timer;
 window.mindcareReleaseEarthIntro=(reason)=>{
   if(!root.classList.contains('ascend-earth-first'))return;
   clearTimeout(timer);root.dataset.ascendIntro=reason;
   root.classList.remove('ascend-earth-first');
 };
 timer=setTimeout(()=>window.mindcareReleaseEarthIntro('fallback-timeout'),15000);
})();
