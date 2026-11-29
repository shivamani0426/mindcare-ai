// Original sculpted wellness hero. Smooth rounded gyri, ornamental botanical details.
export function botanicalBrain(surface,sphere){
const ivory=[.99,.87,.70], stem=[.22,.35,.08], leaf=[.43,.59,.13], gold=[.98,.71,.22];
// Smooth meandering cortical ridges rather than polygonal cell boundaries.
function folds(u,v){
 const warp=u+.19*Math.sin(4*v+2*u)+.075*Math.sin(7*v-3*u);
 const phase=12*warp+3.2*Math.sin(3*v+2*u)+1.8*Math.sin(5*v-2*u)+.9*Math.sin(4*u+3*v);
 const a=.5+.5*Math.cos(phase);
 const b=.5+.5*Math.sin(9*v+2.4*Math.sin(5*u)+.5*Math.cos(7*u));
 const pole=Math.pow(Math.sin(v),.7);
 const crease=Math.pow(a,3.0),cross=Math.pow(b,5.0);
 return 1.03-pole*(.15*crease+.032*cross)+.022*Math.sin(4*u+5*v)*pole;
}
for(const side of [-1,1])surface((u,v)=>{const x=Math.sin(v)*Math.cos(u),y=Math.cos(v),z=Math.sin(v)*Math.sin(u);const k=folds(u+(side===1?.36:0),v);return[1.17*x*k,.21+.72*y*k-.11*x,side*.30+.50*z*k]},ivory,192,128);
sphere(.50,-.43,.02,.44,.27,.43,[.94,.74,.50],true);
sphere(.34,-.68,.03,.14,.18,.17,[.95,.78,.57]);
const vine=t=>{let a=t*2*Math.PI;return [1.14*Math.cos(a),.02+.52*Math.sin(a+.5),.77*Math.sin(a)]};
surface((u,v)=>{let a=v*2,p=vine(v/Math.PI);return[p[0]+.035*Math.cos(u)*Math.cos(a),p[1]+.035*Math.sin(u),p[2]+.035*Math.cos(u)*Math.sin(a)]},stem,16,100);
function blade(p,angle,length,width,col){
 surface((u,v)=>{let t=v/Math.PI,l=length*t,w=width*Math.sin(Math.PI*t)**.8,a=w*Math.cos(u),h=.035*Math.sin(u)*Math.sin(Math.PI*t)+.10*Math.sin(Math.PI*t);return[p[0]+l*Math.cos(angle)-a*Math.sin(angle),p[1]+l*Math.sin(angle)+a*Math.cos(angle),p[2]+h]},col,24,24);
}
for(let n=0;n<13;n++){let p=vine((n+.2)/13),rot=n*2.399;blade(p,rot,.31+(n%3)*.075,.12,leaf.map(x=>x*(.82+(n%3)*.12)));if(n%3===0){let q=[p[0],p[1]+.07,p[2]+.13];for(let k=0;k<6;k++)blade(q,k*Math.PI/3,.19,.073,[1,.97,.83]);sphere(...q,.056,.056,.05,gold);}}
}
