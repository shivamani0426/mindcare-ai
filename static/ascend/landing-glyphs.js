/* Landing-only NeonGlyphs adaptation. A single depth-tested draw call in the
   Earth renderer replaces a second full-screen WebGL context. The atlas uses
   the same characters and bright palette as the application's NeonGlyphs. */
export function createLandingGlyphs(THREE,renderer){
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>?!';
 const columns=8,rows=Math.ceil(chars.length/columns),cell=64;
 const atlas=document.createElement('canvas');atlas.width=columns*cell;atlas.height=rows*cell;
 const ctx=atlas.getContext('2d');
 if(!ctx)return null;
 ctx.font='600 35px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle='#ffffff';ctx.shadowColor='#ffffff';ctx.shadowBlur=9;
 [...chars].forEach((ch,i)=>{const x=(i%columns+.5)*cell,y=(Math.floor(i/columns)+.5)*cell;ctx.fillText(ch,x,y);ctx.shadowBlur=0;ctx.fillText(ch,x,y);ctx.shadowBlur=9});
 const tex=new THREE.CanvasTexture(atlas);tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=false;
 const capacity=200,positions=[],seeds=[],depths=[];
 let rng=62813;const random=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296};
 for(let i=0;i<capacity;i++){positions.push(random()*2-1,random()*2-1,0);seeds.push(random());depths.push(random())}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,1));geometry.setAttribute('aDepth',new THREE.Float32BufferAttribute(depths,1));
 const uniforms={uTime:{value:0},uDpr:{value:1},uAtlas:{value:tex},uGrid:{value:new THREE.Vector2(columns,rows)},uCount:{value:chars.length},uPalette:{value:['#c6ffff','#ff9def','#83eaff','#ff79d9','#84bbff'].map(c=>new THREE.Color(c))}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:`
 attribute float aSeed,aDepth;
 uniform float uTime,uDpr;
 varying float vSeed,vDepth;
 varying vec2 vPosition;
 void main(){
  float drift=.013+.020*aDepth;
  vec2 p=position.xy;
  p.x+=.055*sin(uTime*.22+aSeed*6.283);
  p.y=mod(p.y+1.+uTime*drift,2.)-1.;
  vSeed=aSeed;vDepth=aDepth;vPosition=p;
  gl_Position=vec4(p,.998,1.);
  gl_PointSize=(16.+20.*aDepth)*uDpr;
 }`,
 fragmentShader:`
 uniform sampler2D uAtlas;
 uniform vec2 uGrid;
 uniform float uTime,uCount;
 uniform vec3 uPalette[5];
 varying float vSeed,vDepth;
 varying vec2 vPosition;
 void main(){
  float glyph=mod(floor(vSeed*997.)+floor(uTime*.26+vSeed*7.),uCount);
  vec2 tile=vec2(mod(glyph,uGrid.x),floor(glyph/uGrid.x));
  vec2 uv=(tile+vec2(gl_PointCoord.x,gl_PointCoord.y))/uGrid;
  uv.y=1.-uv.y;
  float ink=texture2D(uAtlas,uv).a;
  float colorIndex=mod(floor(vSeed*701.),5.);
  vec3 color=uPalette[0];
  if(colorIndex>=1.&&colorIndex<2.)color=uPalette[1];
  else if(colorIndex>=2.&&colorIndex<3.)color=uPalette[2];
  else if(colorIndex>=3.&&colorIndex<4.)color=uPalette[3];
  else if(colorIndex>=4.)color=uPalette[4];
  float pulse=.72+.28*sin(uTime*.32+vSeed*37.);
  float edge=1.-smoothstep(.77,1.05,abs(vPosition.x));
  float top=1.-smoothstep(.87,1.02,abs(vPosition.y));
  float focus=1.-.42*exp(-5.*vPosition.x*vPosition.x-7.*pow(vPosition.y-.35,2.));
  float alpha=ink*(.16+.36*vDepth)*pulse*edge*top*focus;
  gl_FragColor=vec4(color,alpha);
 }`});
 const field=new THREE.Points(geometry,material);field.frustumCulled=false;field.renderOrder=3;
 function resize(w,h){geometry.setDrawRange(0,Math.min(capacity,Math.max(64,Math.round(w*h/8500))));uniforms.uDpr.value=renderer.getPixelRatio();}
 return {field,uniforms,resize,dispose(){geometry.dispose();material.dispose();tex.dispose()}};
}
