/* NeonGlyphs-inspired glyph atlas, cyan/pink/blue palette and drifting depth,
   adapted to the existing Earth scene. Uses one depth-tested point draw,
   not a second fullscreen WebGL context. Earth remains the foreground. */
import * as THREE from './assets/three/build/three.module.js';

export function createLandingGlyphs({scene,layer,canvas}){
  const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>?!';
  const columns=8,rows=Math.ceil(chars.length/columns),cell=64;
  const atlasCanvas=document.createElement('canvas');
  atlasCanvas.width=columns*cell;atlasCanvas.height=rows*cell;
  const ctx=atlasCanvas.getContext('2d');
  if(!ctx)return null;
  ctx.font='500 37px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';
  for(let i=0;i<chars.length;i++)ctx.fillText(chars[i],(i%columns+.5)*cell,(Math.floor(i/columns)+.5)*cell);
  const atlas=new THREE.CanvasTexture(atlasCanvas);
  atlas.generateMipmaps=false;atlas.minFilter=THREE.LinearFilter;atlas.magFilter=THREE.LinearFilter;
  const positions=[],seeds=[],colors=[],sizes=[];
  const palette=['#c6ffff','#ff9def','#83eaff','#ff79d9','#84bbff'];
  let rng=8917;
  const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
  const count=112;
  for(let i=0;i<count;i++){
    positions.push(random()*2.3-1.15,random()*2.3-1.15,18+random()*18);
    seeds.push(random());sizes.push(.65+random()*.7);
    const c=new THREE.Color(palette[Math.floor(random()*palette.length)]);
    colors.push(c.r,c.g,c.b);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
  geometry.setAttribute('glyphColor',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('glyphSize',new THREE.Float32BufferAttribute(sizes,1));
  const uniforms={uAtlas:{value:atlas},uTime:{value:0},uAspect:{value:1},uHeight:{value:800},uReveal:{value:0},uGrid:{value:new THREE.Vector2(columns,rows)},uCount:{value:chars.length}};
  const material=new THREE.ShaderMaterial({
    uniforms,transparent:true,depthTest:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`
      attribute float seed;attribute vec3 glyphColor;attribute float glyphSize;
      uniform float uTime,uAspect,uHeight,uReveal;
      varying float vSeed,vAlpha;varying vec3 vColor;
      void main(){
        float z=position.z;
        vec2 p=position.xy;
        p.x+=.075*sin(uTime*.14+seed*6.283);
        p.y=mod(p.y+1.15+uTime*(.012+seed*.013),2.3)-1.15;
        float extent=z*.3639702;
        vec4 mv=vec4(p.x*extent*uAspect,p.y*extent,-z,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((28.-z*.36)*glyphSize*uHeight/800.,7.,34.);
        float edge=1.-smoothstep(.76,1.14,max(abs(p.x),abs(p.y)));
        vAlpha=uReveal*edge*(.55+.45*seed)*(.8+.2*sin(uTime*.45+seed*6.283));
        vSeed=seed;vColor=glyphColor;
      }`,
    fragmentShader:`
      uniform sampler2D uAtlas;uniform float uTime,uCount;uniform vec2 uGrid;
      varying float vSeed,vAlpha;varying vec3 vColor;
      float glyph(vec2 p,vec2 index){
        if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)return 0.;
        return texture2D(uAtlas,(index+vec2(p.x,1.-p.y))/uGrid).a;
      }
      void main(){
        float id=mod(floor(vSeed*617.)+floor(uTime*.22+vSeed*4.),uCount);
        vec2 index=vec2(mod(id,uGrid.x),uGrid.y-1.-floor(id/uGrid.x));
        vec2 p=gl_PointCoord;
        float ink=glyph(p,index);
        float glow=(glyph(p+vec2(.055,0.),index)+glyph(p-vec2(.055,0.),index)+glyph(p+vec2(0.,.055),index)+glyph(p-vec2(0.,.055),index))*.25;
        float a=(ink*.60+glow*.30)*vAlpha;
        if(a<.002)discard;
        gl_FragColor=vec4(mix(vColor,vec3(.9,1.,1.),ink*.15),a);
      }`
  });
  const points=new THREE.Points(geometry,material);
  points.layers.set(layer);points.frustumCulled=false;points.visible=false;points.renderOrder=1;
  scene.add(points);
  canvas.dataset.landingGlyphCount=String(count);
  canvas.dataset.landingGlyphDrawn='false';
  let drawn=0;
  points.onAfterRender=()=>{if(uniforms.uReveal.value>0){canvas.dataset.landingGlyphDrawn='true';canvas.dataset.landingGlyphFrames=String(++drawn);}};
  return {
    update({time,visible,aspect,height,pixelRatio}){
      points.visible=visible;uniforms.uTime.value=time;uniforms.uAspect.value=aspect;
      uniforms.uHeight.value=height*pixelRatio;uniforms.uReveal.value=Math.min(1,Math.max(0,time/.65));
      if(!visible)canvas.dataset.landingGlyphDrawn='false';
    },
    dispose(){scene.remove(points);geometry.dispose();material.dispose();atlas.dispose();}
  };
}
