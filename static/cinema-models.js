// Original sculpted wellness hero. Smooth rounded gyri, ornamental botanical details.
export function botanicalBrain(surface,sphere){
const ivory=[.99,.87,.70], stem=[.22,.35,.08], leaf=[.43,.59,.13], gold=[.98,.71,.22];
const seeds=Array.from({length:44},(_,i)=>{const y=1-2*(i+.5)/44,a=2*Math.PI*i/1.61803399,h=Math.sqrt(1-y*y);return [h*Math.cos(a),y,h*Math.sin(a)]});
function folds(u,v){
 const a=u+.18*Math.sin(4*v+2*u)+.095*Math.sin(8*v-3*u),b=v+.11*Math.sin(6*u+2*v)*Math.sin(v);
 const x=Math.sin(b)*Math.cos(a),y=Math.cos(b),z=Math.sin(b)*Math.sin(a);
 let f=-2,g=-2;for(const p of seeds){let k=p[0]*x+p[1]*y+p[2]*z;if(k>f){g=f;f=k}else if(k>g)g=k}
 // Broad convex rounded lobes, not thin cracks in a stone shell.
 const ridge=1-Math.exp(-Math.pow((f-g)/.038,2));
 return .90+.15*Math.pow(ridge,.52)+.027*Math.sin(13*u+3*Math.sin(5*v))*Math.sin(v)**2;
}
for(const side of [-1,1])surface((u,v)=>{const x=Math.sin(v)*Math.cos(u),y=Math.cos(v),z=Math.sin(v)*Math.sin(u);const k=folds(u+(side===1?.36:0),v);return[1.17*x*k,.21+.72*y*k-.11*x,side*.30+.50*z*k]},ivory,152,104);
sphere(.56,-.44,.02,.46,.31,.47,[.94,.74,.50],true);
sphere(.35,-.72,.03,.16,.27,.19,[.95,.78,.57]);
const vine=t=>{let a=t*2*Math.PI;return [1.17*Math.cos(a),.09+.39*Math.sin(a-.45),.83*Math.sin(a)]};
surface((u,v)=>{let a=v*2,p=vine(v/Math.PI);return[p[0]+.035*Math.cos(u)*Math.cos(a),p[1]+.035*Math.sin(u),p[2]+.035*Math.cos(u)*Math.sin(a)]},stem,16,100);
function blade(p,angle,length,width,col){
 surface((u,v)=>{let t=v/Math.PI,l=length*t,w=width*Math.sin(Math.PI*t)**.8,a=w*Math.cos(u),h=.035*Math.sin(u)*Math.sin(Math.PI*t)+.10*Math.sin(Math.PI*t);return[p[0]+l*Math.cos(angle)-a*Math.sin(angle),p[1]+l*Math.sin(angle)+a*Math.cos(angle),p[2]+h]},col,24,24);
}
for(let n=0;n<13;n++){let p=vine((n+.2)/13),rot=n*2.399;blade(p,rot,.31+(n%3)*.075,.12,leaf.map(x=>x*(.82+(n%3)*.12)));if(n%3===0){let q=[p[0],p[1]+.07,p[2]+.13];for(let k=0;k<6;k++)blade(q,k*Math.PI/3,.19,.073,[1,.97,.83]);sphere(...q,.056,.056,.05,gold);}}
}
