// Original botanical brain sculpture, stylised for a wellness product, not anatomy teaching.
export function botanicalBrain(surface,sphere){
 const ivory=[.98,.89,.73], stem=[.23,.34,.12], leaf=[.39,.54,.13], gold=[.97,.69,.24];
 const phi=(1+Math.sqrt(5))/2;
 const seeds=Array.from({length:37},(_,n)=>{const y=1-2*(n+.5)/37,a=2*Math.PI*n/phi;const h=Math.sqrt(1-y*y);return [h*Math.cos(a),y,h*Math.sin(a)]});
 function fold(u,v){
  const a=u+.12*Math.sin(5*v+2*u)+.06*Math.sin(11*v-3*u);
  const b=v+.095*Math.sin(6*u+3*v)*Math.sin(v);
  const x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a);
  let first=-2,second=-2;
  for(const p of seeds){const k=p[0]*x+p[1]*y+p[2]*z;if(k>first){second=first;first=k}else if(k>second)second=k}
  const crease=Math.exp(-Math.pow((first-second)/.020,2));
  const minor=.5+.5*Math.sin(17*u+3*Math.sin(5*v)+2*Math.sin(3*u));
  return 1-.105*crease-.025*Math.pow(minor,6)*Math.sin(v)**2;
 }
 // Two long hemispheres with a shallow midline, lower cerebellum and stem.
 for(const side of [-1,1]){
  surface((u,v)=>{const a=Math.sin(v)*Math.cos(u),b=Math.cos(v),c=Math.sin(v)*Math.sin(u);const k=fold(u+(side===1?.21:0),v),lobes=1+.055*Math.sin(3*u+v)*Math.sin(v)**2;return [1.12*a*k*lobes,.14+.76*b*k-.07*a,side*.28+.48*c*k]},ivory,132,88);
 }
 sphere(.55,-.42,-.04,.44,.29,.47,[.87,.75,.54],true);
 sphere(.36,-.67,-.04,.13,.24,.16,[.91,.78,.56]);
 // A real swept vine, with tapered pointed leaves and five-petal blossoms.
 const vinePath=t=>{const a=t*2*Math.PI;return [1.10*Math.cos(a),.10+.46*Math.sin(a-.45),.80*Math.sin(a)]};
 surface((u,v)=>{const a=v/Math.PI,p=vinePath(a);return [p[0]+.026*Math.cos(u)*Math.cos(v*2),p[1]+.026*Math.sin(u),p[2]+.026*Math.cos(u)*Math.sin(v*2)]},stem,12,88);
 function blade(p,angle,length,width,col){
  surface((u,v)=>{const t=v/Math.PI,l=length*t,w=width*Math.sin(Math.PI*t),a=w*Math.cos(u),h=.035*Math.sin(u)*Math.sin(Math.PI*t)+.055*Math.sin(Math.PI*t);return [p[0]+l*Math.cos(angle)-a*Math.sin(angle),p[1]+l*Math.sin(angle)+a*Math.cos(angle),p[2]+h]},col,20,20);
 }
 for(let n=0;n<11;n++){const a=(n+.18)/11,p=vinePath(a),rot=n*2.39;blade(p,rot,.29+(n%3)*.045,.09,leaf.map((x,k)=>x*(.88+(n%3)*.08)));if(n%3===0){const q=[p[0],p[1]+.04,p[2]+.13];for(let k=0;k<5;k++){const a=k*2*Math.PI/5;blade(q,a,.18,.062,[.99,.96,.83]);}sphere(...q,.047,.047,.047,gold)}}
}
