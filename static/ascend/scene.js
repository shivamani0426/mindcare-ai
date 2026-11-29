import * as THREE from './assets/three/build/three.module.js';
import {EffectComposer} from './assets/three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from './assets/three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from './assets/three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from './assets/three/examples/jsm/postprocessing/ShaderPass.js';
import {GammaCorrectionShader} from './assets/three/examples/jsm/shaders/GammaCorrectionShader.js';
import {CopyShader} from './assets/three/examples/jsm/shaders/CopyShader.js';
import {GLTFLoader} from './assets/three/examples/jsm/loaders/GLTFLoader.js';
import {DRACOLoader} from './assets/three/examples/jsm/loaders/DRACOLoader.js';
import {OrbitControls} from './assets/three/examples/jsm/controls/OrbitControls.js';
import {createLandingGlyphs} from './landing-glyphs.js?v=1';

const CONFIG={rimColor:'#89bdff',rimPower:3.2,nightLights:4.8,terrainDepth:0.25,terrainShade:0.95,oceanGlint:0.25,oceanDeep:0.16,oceanFlow:0.38,oceanFlowSpeed:0.8,oceanFlowScale:2.1,glowColor:'#3a6cff',glowIntensity:3.35,planetRadius:1.95,spin:0.03,initRotation:2.07,tilt:0.37,autoRotate:0,cloud1Height:1.005,cloud1Opacity:0.64,cloud1Spin:0.06,cloud2Height:1.014,cloud2Opacity:0.24,cloud2Spin:0.14,cloud3Height:1.025,cloud3Opacity:0.12,cloud3Spin:0.1,bgColor:'#040a1e',flameColor:'#3a6cff',flameColor2:'#c1faff',flameAmt:0.15,atmoColor:'#9fc4ff',atmoCount:320,atmoSize:22,atmoSpeed:0.8,starColor:'#cfe0ff',starCount:1400,starSize:1.6,starFlicker:1,markerColor:'#ffd27a',markerCount:60,markerSize:16,markerSpeed:0.5};
const LAYERS={NONE:0,TORUS_SCENE:1,BLOOM_SCENE:2,ENTIRE_SCENE:3};
const Lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const hexToVec3=hex=>new THREE.Vector3(...[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255));
const sample=(stops,p)=>{for(let i=1;i<stops.length;i++){if(p<=stops[i].p){let a=stops[i-1],b=stops[i],t=clamp((p-a.p)/(b.p-a.p),0,1);return Lerp(a.v,b.v,t*t*(3-2*t))}}return stops.at(-1).v};
const STOPS_X=[{p:0,v:0},{p:.32,v:-3.1},{p:.64,v:3.2},{p:1,v:0}];
const STOPS_Y=[{p:0,v:-4.5},{p:.32,v:.55},{p:.64,v:.45},{p:1,v:.15}];
const STOPS_S=[{p:0,v:2.15},{p:.32,v:1},{p:.64,v:.92},{p:1,v:1.12}];
const SNOISE=`
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
 const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
 vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;
 vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+1.0*C.xxx;vec3 x2=x0-i2+2.0*C.xxx;vec3 x3=x0-1.0+3.0*C.xxx;
 i=mod(i,289.0);
 vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
 float n_=1.0/7.0;vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.0*floor(p*ns.z*ns.z);
 vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
 vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
 vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
 vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
 return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;
const value=v=>({value:v}),canvas=document.querySelector('canvas');
const notify=(type,extra={})=>parent.postMessage({type,...extra},location.origin);
let renderer,frame=0,stopped=false;
async function main(){
 renderer=new THREE.WebGL1Renderer({canvas,antialias:true});
 renderer.setPixelRatio(devicePixelRatio);
 renderer.outputEncoding=THREE.sRGBEncoding;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x000000);
 const camera=new THREE.PerspectiveCamera(40,innerWidth/innerHeight,.1,200);camera.position.set(0,0,8);
 camera.layers.enable(LAYERS.TORUS_SCENE);camera.layers.enable(LAYERS.BLOOM_SCENE);camera.layers.enable(LAYERS.ENTIRE_SCENE);scene.add(camera);
 const ambient=new THREE.AmbientLight(0xdde8ff,.68),sun=new THREE.DirectionalLight(0xfff4e5,1.7);sun.position.set(-9,1.8,4);for(const o of [ambient,sun]){o.layers.set(LAYERS.ENTIRE_SCENE);scene.add(o)}
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.dampingFactor=.06;controls.enablePan=false;controls.enabled=false;controls.autoRotate=true;controls.autoRotateSpeed=CONFIG.autoRotate;controls.minDistance=3.5;controls.maxDistance=16;controls.target.set(0,0,0);
 const res=new THREE.Vector2(innerWidth,innerHeight),planetTime=value(0),cloudTime=value(0),starTime=value(0),markerTime=value(0);
 const torus=new EffectComposer(renderer);torus.renderToScreen=false;torus.addPass(new RenderPass(scene,camera));torus.addPass(new ShaderPass(GammaCorrectionShader));torus.addPass(new UnrealBloomPass(res,.22,.2,0));torus.addPass(new ShaderPass(CopyShader));
 const bloom=new EffectComposer(renderer);bloom.renderToScreen=false;bloom.addPass(new RenderPass(scene,camera));bloom.addPass(new UnrealBloomPass(res,.5,.6,0));bloom.addPass(new ShaderPass(GammaCorrectionShader));
 const black=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);black.needsUpdate=true;
 const FinalPass={uniforms:{iTime:value(0),tDiffuse:value(null),torusTexture:value(torus.renderTarget1.texture),bloomTexture:value(bloom.renderTarget1.texture),haloTexture:value(black),uBg:value(hexToVec3(CONFIG.bgColor)),uFlameA:value(hexToVec3(CONFIG.flameColor)),uFlameB:value(hexToVec3(CONFIG.flameColor2)),uFlameAmt:value(CONFIG.flameAmt)},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.0);}`,fragmentShader:`
 uniform float iTime;uniform sampler2D tDiffuse;uniform sampler2D bloomTexture;uniform sampler2D torusTexture;uniform sampler2D haloTexture;
 uniform vec3 uBg;uniform vec3 uFlameA;uniform vec3 uFlameB;uniform float uFlameAmt;varying vec2 vUv;
 vec3 warp3d(vec3 pos,float t){float curv=.8,a=1.9,b=.7;pos*=2.;
 pos.x+=curv*sin(t+a*pos.y)+t*b;pos.y+=curv*cos(t+a*pos.x);
 pos.y+=curv*sin(t+a*pos.z)+t*b;pos.z+=curv*cos(t+a*pos.y);
 pos.z+=curv*sin(t+a*pos.x)+t*b;pos.x+=curv*cos(t+a*pos.z);
 return .5+.5*cos(pos.xyz+vec3(1,2,4));}
 void main(){vec2 uv=2.*vUv-1.;vec3 w=pow(warp3d(vec3(uv.x,sin(uv.y),uv.y),iTime*1.5),vec3(1.5));
 vec3 flame=1.5*uFlameA*w.x;flame*=w.y;flame+=uFlameB*w.z;
 flame*=smoothstep(.25,1.,abs(uv.y));float md=smoothstep(-.7,1.,-uv.y*uv.x);flame*=md*md;
 vec3 bg=uBg*(1.-.4*length(uv));vec3 halo=texture2D(haloTexture,vUv).xyz;
 gl_FragColor=vec4(bg+flame*uFlameAmt+texture2D(bloomTexture,vUv).xyz+texture2D(torusTexture,vUv).xyz*vec3(0.12,0.17,0.23)+texture2D(tDiffuse,vUv).xyz+halo,1.);}
 `};
 const final=new EffectComposer(renderer);final.addPass(new RenderPass(scene,camera));const finalPass=new ShaderPass(FinalPass);final.addPass(finalPass);finalPass.uniforms.torusTexture.value=torus.renderTarget1.texture;finalPass.uniforms.bloomTexture.value=bloom.renderTarget1.texture;finalPass.uniforms.haloTexture.value=black;
 const worldGroup=new THREE.Group(),planetGroup=new THREE.Group(),cloudGroup=new THREE.Group();scene.add(worldGroup);worldGroup.add(planetGroup,cloudGroup);planetGroup.rotation.z=cloudGroup.rotation.z=CONFIG.tilt;cloudGroup.visible=false;
 const assignLayer=(o,layer)=>{o.layers.set(layer);return o};
 const glowMesh=assignLayer(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uGlow:value(hexToVec3(CONFIG.glowColor)),uIntensity:value(CONFIG.glowIntensity)},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`uniform vec3 uGlow;uniform float uIntensity;varying vec2 vUv;void main(){float d=length(vUv-.5)*2.;float a=pow(clamp(1.-d,0.,1.),2.2);gl_FragColor=vec4(uGlow*a*uIntensity,a);}`})),LAYERS.TORUS_SCENE);
 glowMesh.scale.setScalar(CONFIG.planetRadius*2.3);worldGroup.add(glowMesh);
 function points(positions,attributes,uniforms,vertexShader,fragmentShader,depthTest,layer){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));for(const [k,v] of Object.entries(attributes))g.setAttribute(k,new THREE.Float32BufferAttribute(v,1));
  const p=assignLayer(new THREE.Points(g,new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest})),layer);p.frustumCulled=false;return p;
 }
 const stars=[],seeds=[],bright=[];for(let i=0;i<CONFIG.starCount;i++){const z=2*Math.random()-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-z*z);stars.push(90*r*Math.cos(a),90*z,90*r*Math.sin(a));seeds.push(Math.random()*Math.PI*2);bright.push(.35+Math.random()*.65)}
 scene.add(points(stars,{seed:seeds,bright},{uTime:starTime,uSize:value(CONFIG.starSize),uFlicker:value(CONFIG.starFlicker),uColor:value(hexToVec3(CONFIG.starColor)),uRes:value(res)},`
 attribute float seed;attribute float bright;uniform float uTime;uniform float uSize;uniform float uFlicker;uniform vec2 uRes;varying float vTw;
 void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float tw=.6+.4*sin(uTime*uFlicker+seed);vTw=bright*tw;gl_PointSize=max(uSize*uRes.y/900.*(90./max(-mv.z,1.)),1.);gl_Position=projectionMatrix*mv;}`,`
 uniform vec3 uColor;varying float vTw;void main(){vec2 p=gl_PointCoord-.5;float l=length(p);if(l>.5)discard;float core=smoothstep(.5,0.,l);gl_FragColor=vec4(uColor,core*vTw);}`,true,LAYERS.ENTIRE_SCENE));
 const motes=[],sizes=[],mSeeds=[];for(let i=0;i<CONFIG.atmoCount;i++){motes.push(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1);sizes.push(CONFIG.atmoSize*(.4+Math.random()));mSeeds.push(Math.random())}
 const atmoTime=value(0),mote=points(motes,{size:sizes,seed:mSeeds},{uTime:atmoTime,uRes:value(res),uColor:value(hexToVec3(CONFIG.atmoColor))},`
 attribute float size;attribute float seed;uniform float uTime;uniform vec2 uRes;varying float vA;
 vec3 warp(vec3 p,float t){float c=.9,a=1.9,b=.02,s=.05;p*=2.;p.x+=c*sin(s*t+a*p.y)+t*b;p.y+=c*cos(s*t+a*p.x);p.y+=c*sin(s*t+a*p.z)+t*b;p.z+=c*cos(s*t+a*p.y);p.z+=c*sin(s*t+a*p.x)+t*b;p.x+=c*cos(s*t+a*p.z);return cos(p+vec3(1,2,4));}
 void main(){vec3 v=position*4.+warp(position,uTime)*1.2;vec4 mv=modelViewMatrix*vec4(v,1.);float r=length(v);float farF=1.-smoothstep(5.,6.5,r);float nearF=smoothstep(0.,.5,-mv.z);vA=farF*nearF;gl_PointSize=max(size*uRes.y/900./-mv.z,1.);gl_Position=projectionMatrix*mv;}`,`
 uniform vec3 uColor;varying float vA;void main(){vec2 p=gl_PointCoord-.5;float l=length(p);if(l>.5)discard;float tex=smoothstep(.5,0.,l);gl_FragColor=vec4(uColor*tex,tex*vA*.55);}`,false,LAYERS.BLOOM_SCENE);scene.add(mote);
 const draco=new DRACOLoader();draco.setDecoderPath('./assets/draco/');draco.setDecoderConfig({type:'wasm'});const loader=new GLTFLoader();loader.setDRACOLoader(draco);
 const firstMesh=gltf=>{let m;gltf.scene.traverse(o=>{if(!m&&o.isMesh)m=o});if(!m)throw Error('Original Earth mesh missing');return m};
 draco.preload();
 const [nightGLTF,earthGLTF,cloudTexture]=await Promise.all([loader.loadAsync('./assets/planet-lights.glb'),loader.loadAsync('./assets/planet.glb'),new THREE.TextureLoader().loadAsync('./assets/planet-clouds.png')]);
 const night=firstMesh(nightGLTF),nightTex=night.material.map;
 const mesh=firstMesh(earthGLTF);if(!mesh.material.map||!nightTex)throw Error('Original Earth textures missing');
 mesh.geometry.computeBoundingSphere();const r=mesh.geometry.boundingSphere.radius;mesh.scale.setScalar(CONFIG.planetRadius/r);mesh.position.copy(mesh.geometry.boundingSphere.center).multiplyScalar(-CONFIG.planetRadius/r);
 mesh.material=mesh.material.clone();mesh.material.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());Object.assign(mesh.material,{metalness:0,roughness:1,envMapIntensity:0});mesh.material.extensions={derivatives:true};
 mesh.material.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,{time:planetTime,noiseScale:value(30),speedX:value(1.5),speedY:value(2),speedZ:value(2.5),rimColor:value(hexToVec3(CONFIG.rimColor)),rimPower:value(CONFIG.rimPower),nightBlendTexture:value(nightTex),nightLights:value(CONFIG.nightLights),terrainDepth:value(CONFIG.terrainDepth),terrainShade:value(CONFIG.terrainShade),oceanGlint:value(CONFIG.oceanGlint),oceanDeep:value(CONFIG.oceanDeep),oceanFlow:value(CONFIG.oceanFlow),oceanFlowSpeed:value(CONFIG.oceanFlowSpeed),oceanFlowScale:value(CONFIG.oceanFlowScale)});
 shader.vertexShader='varying vec2 vCustomUv;\n'+shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,'void main() { vCustomUv = uv;');
 shader.fragmentShader=`varying vec2 vCustomUv;uniform float time,noiseScale,speedX,speedY,speedZ,rimPower,nightLights,terrainDepth,terrainShade,oceanGlint,oceanDeep,oceanFlow,oceanFlowSpeed,oceanFlowScale;uniform vec3 rimColor;uniform sampler2D nightBlendTexture;
 ${SNOISE}\n`+shader.fragmentShader.replace('#include <dithering_fragment>',`
 #include <dithering_fragment>
 vec3 normalizedNormal=normalize(vNormal);vec3 viewDir=normalize(vViewPosition);
 float rim=pow(1.0-max(dot(viewDir,normalizedNormal),0.0),rimPower)*0.40;
 vec3 surfaceColor=texture2D(map,vCustomUv).rgb;float blueDom=surfaceColor.b-max(surfaceColor.r,surfaceColor.g);float waterMask=smoothstep(0.008,0.075,blueDom);vec3 currentColor=gl_FragColor.rgb;float lum=dot(currentColor,vec3(0.2126,0.7152,0.0722));gl_FragColor.rgb=mix(currentColor,vec3(lum*0.48,lum*0.86,lum*1.18),waterMask*0.48);
 float shimmer=snoise(vec3(vCustomUv.x*noiseScale+time*speedX,vCustomUv.y*noiseScale-time*speedY,time*speedZ));gl_FragColor.rgb+=waterMask*shimmer*0.005;
 float fT=time*oceanFlowSpeed*4.0;float fS=4.0*oceanFlowScale;
 float warp=snoise(vec3(vCustomUv.x*fS-fT*0.5,vCustomUv.y*fS+fT*0.4,fT*0.5));
 float flow=snoise(vec3(vCustomUv.x*fS*2.0+fT*0.6+warp,vCustomUv.y*fS*2.0-fT*0.5,fT*0.7));flow=warp*0.6+flow*0.4;
 gl_FragColor.rgb+=waterMask*flow*0.025*oceanFlow;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(0.01,0.06,0.16),waterMask*oceanDeep);
 vec3 finalColor=mix(gl_FragColor.rgb,rimColor,rim);gl_FragColor=vec4(finalColor,1.0);
 vec3 surfPos=-vViewPosition;float terrH=dot(texture2D(map,vCustomUv).rgb,vec3(0.299,0.587,0.114));
 vec3 sigX=dFdx(surfPos),sigY=dFdy(surfPos);vec3 vR1=cross(sigY,normalizedNormal),vR2=cross(normalizedNormal,sigX);
 float fDet=dot(sigX,vR1);vec3 vGrad=sign(fDet)*(dFdx(terrH)*vR1+dFdy(terrH)*vR2);vec3 bumpedNormal=normalize(abs(fDet)*normalizedNormal-terrainDepth*vGrad);vec3 shadeNormal=mix(bumpedNormal,normalizedNormal,waterMask);
 vec3 lightTex=texture2D(nightBlendTexture,vCustomUv).rgb;float lightLum=dot(lightTex,vec3(0.2126,0.7152,0.0722));vec3 cityLights=vec3(1.0,0.72,0.38)*pow(max(lightLum,0.0),1.4)*nightLights*0.32*(1.0-waterMask);vec3 viewSunDir=normalize(vec3(-0.9,0.18,0.4));float ndl=dot(normalizedNormal,viewSunDir);
 float dayAmt=smoothstep(-0.05,0.35,ndl);float relief=dot(shadeNormal,viewSunDir)-ndl;gl_FragColor.rgb*=clamp(1.0+relief*terrainShade*dayAmt,0.55,1.6);
 float nightFactor=1.0-smoothstep(-0.24,0.18,ndl);float lightsFactor=1.0-smoothstep(-0.32,0.10,ndl);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*0.16,nightFactor);gl_FragColor.rgb+=cityLights*lightsFactor;
 vec3 halfDir=normalize(viewSunDir+viewDir);float ripple=snoise(vec3(vCustomUv*240.0,time*4.0));float ndh=max(dot(normalizedNormal,halfDir)+ripple*0.02,0.0);float glint=pow(ndh,140.0);gl_FragColor.rgb+=glint*waterMask*dayAmt*oceanGlint*vec3(1.0,0.97,0.88);
 gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(0.0));gl_FragColor.rgb=gl_FragColor.rgb/(1.0+0.20*gl_FragColor.rgb);
 `)};
 assignLayer(mesh,LAYERS.ENTIRE_SCENE);planetGroup.add(mesh);
 // The torus/halo composer sees the same solid Earth silhouette. Without this depth occluder
 // the additive billboard covers the continents and ocean even in front of the planet.
 const haloOccluder=assignLayer(new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false,depthWrite:true})),LAYERS.TORUS_SCENE);
 mesh.add(haloOccluder);
 const tex=cloudTexture;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,3);tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const shells=[];
 for(const [h,o,s,ry,phase] of [[CONFIG.cloud1Height,CONFIG.cloud1Opacity,CONFIG.cloud1Spin,0,0],[CONFIG.cloud2Height,CONFIG.cloud2Opacity,CONFIG.cloud2Spin,2.2,13],[CONFIG.cloud3Height,CONFIG.cloud3Opacity,CONFIG.cloud3Spin,4.3,27]]){
 const m=new THREE.MeshStandardMaterial({map:tex,transparent:true,depthWrite:false});
 m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{uTime:cloudTime,noiseScale:value(20),uSpeedX:value(1),uSpeedY:value(2),uSpeedZ:value(2),uOpacity:value(o),uPhase:value(phase)});
 shader.vertexShader='varying vec2 vCloudUv;\n'+shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,'void main() {vCloudUv=uv;');
 shader.fragmentShader=`varying vec2 vCloudUv;uniform float uTime,noiseScale,uSpeedX,uSpeedY,uSpeedZ,uOpacity,uPhase;\n${SNOISE}\n`+shader.fragmentShader.replace('#include <dithering_fragment>',`
 #include <dithering_fragment>
 float cloudTex=dot(texture2D(map,vCloudUv*3.0).rgb,vec3(.299,.587,.114));
 float cloudNoise=snoise(vec3(vCloudUv.x*noiseScale+uTime*uSpeedX+uPhase,vCloudUv.y*noiseScale-uTime*uSpeedY+uPhase,uTime*uSpeedZ+uPhase));
 float cloudNdv=max(dot(normalize(vNormal),normalize(vViewPosition)),0.0);float cloudEdge=pow(1.0-cloudNdv,3.0);float cloudMod=mix(smoothstep(-0.25,0.65,cloudNoise),0.75,cloudEdge);
 float cloudNdl=dot(normalize(vNormal),normalize(vec3(-0.9,0.18,0.4)));float cloudDay=smoothstep(-0.30,0.30,cloudNdl);gl_FragColor.rgb=mix(vec3(.12,.18,.27),vec3(.94,.96,.99),cloudDay);gl_FragColor.a*=cloudMod*uOpacity*smoothstep(.08,.72,cloudTex)*mix(.28,1.0,cloudDay);
 `)};m.customProgramCacheKey=()=> 'ascend-cloud-'+phase;
 const shell=assignLayer(new THREE.Mesh(new THREE.SphereGeometry(CONFIG.planetRadius*h,64,64),m),LAYERS.ENTIRE_SCENE);shell.rotation.y=ry;shell.renderOrder=2;cloudGroup.add(shell);shells.push({shell,s});}
 cloudGroup.visible=true;
 // Area-weighted sampling on the actual Earth geometry, rejecting ocean pixels from its base texture.
 const geom=mesh.geometry,pos=geom.attributes.position,uv=geom.attributes.uv,ind=geom.index;
 const count=(ind?ind.count:pos.count)/3,cumulative=new Float64Array(count);let total=0;
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();
 const tri=(n,k)=>ind?ind.getX(n*3+k):n*3+k;
 for(let i=0;i<count;i++){a.fromBufferAttribute(pos,tri(i,0));b.fromBufferAttribute(pos,tri(i,1));c.fromBufferAttribute(pos,tri(i,2));total+=ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*.5;cumulative[i]=total}
 const img=mesh.material.map.image,read=document.createElement('canvas');read.width=img.width;read.height=img.height;const ctx=read.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,read.width,read.height).data;
 const marks=[],mseeds=[],p=new THREE.Vector3(),center=geom.boundingSphere.center;
 for(let tries=0;marks.length<CONFIG.markerCount*3&&tries<CONFIG.markerCount*1000;tries++){let target=Math.random()*total,lo=0,hi=count-1;while(lo<hi){const mid=(lo+hi)>>1;if(cumulative[mid]<target)lo=mid+1;else hi=mid}const ia=tri(lo,0),ib=tri(lo,1),ic=tri(lo,2);let u=Math.random(),v=Math.random();if(u+v>1){u=1-u;v=1-v}const w=1-u-v,tx=uv.getX(ia)*w+uv.getX(ib)*u+uv.getX(ic)*v,ty=uv.getY(ia)*w+uv.getY(ib)*u+uv.getY(ic)*v;const xx=clamp(Math.floor(tx*read.width),0,read.width-1),yy=clamp(Math.floor((mesh.material.map.flipY?1-ty:ty)*read.height),0,read.height-1),k=(yy*read.width+xx)*4;if(pixels[k+2]>pixels[k]+6&&pixels[k+2]>pixels[k+1]+6)continue;a.fromBufferAttribute(pos,ia);b.fromBufferAttribute(pos,ib);c.fromBufferAttribute(pos,ic);p.copy(a).multiplyScalar(w).addScaledVector(b,u).addScaledVector(c,v).sub(center).multiplyScalar(1.012).add(center);marks.push(p.x,p.y,p.z);mseeds.push(Math.random())}
 if(mseeds.length!==CONFIG.markerCount)throw Error('Could not sample original land texture');
 mesh.add(points(marks,{seed:mseeds},{uTime:markerTime,uColor:value(hexToVec3(CONFIG.markerColor)),uSize:value(CONFIG.markerSize),uSpeed:value(CONFIG.markerSpeed),uRes:value(res)},`
 attribute float seed;uniform float uSize;uniform vec2 uRes;varying float vSeed;varying float vFade;
 void main(){vSeed=seed;vec4 mv=modelViewMatrix*vec4(position,1.);vec3 vn=normalize(normalMatrix*normalize(position));vec3 vd=normalize(-mv.xyz);vFade=smoothstep(.15,.5,dot(vn,vd));gl_PointSize=max(uSize*uRes.y/900.*(7./max(-mv.z,1.)),2.);gl_Position=projectionMatrix*mv;}`,`
 uniform vec3 uColor;uniform float uTime;uniform float uSpeed;varying float vSeed;varying float vFade;
 void main(){if(vFade<=.001)discard;vec2 p=gl_PointCoord-.5;float d=length(p)*2.;if(d>1.)discard;float core=smoothstep(.30,0.,d)*1.2;float ph=fract(uTime*uSpeed+vSeed);float ring=smoothstep(.07,0.,abs(d-ph))*(1.-ph);gl_FragColor=vec4(uColor,clamp(core+ring,0.,1.)*vFade);}`,true,LAYERS.ENTIRE_SCENE));
 let earthDraws=0,introNotified=false;mesh.onAfterRender=()=>{earthDraws++};
 const mq=matchMedia('(prefers-reduced-motion: reduce)');let pTarget=0,curP=0,curX=0,curY=-4.5,curS=2.15,spinPhase=0,entry=0,previous=0,paused=mq.matches,visible=!document.hidden,first=true;
 let resolutionScale=1,frameWindow=[],lastQualityChange=0,renderedFrames=0,lastDrawTime=0;
 const params=new URLSearchParams(location.search),workspace=params.get('workspace')==='1',ENTRY_SECONDS=1.18;
 const neon=!workspace?createLandingGlyphs(THREE,renderer):null;let neonDraws=0,neonTime=0;
 if(neon){assignLayer(neon.field,LAYERS.ENTIRE_SCENE);neon.field.visible=false;neon.field.onAfterRender=()=>{neonDraws++};scene.add(neon.field);}
 if(workspace){pTarget=curP=clamp(Number(params.get('progress'))||.64,0,1);curX=sample(STOPS_X,curP)*clamp(innerWidth/1200,.5,1);curY=sample(STOPS_Y,curP);curS=sample(STOPS_S,curP);entry=ENTRY_SECONDS;}
 // Static screenshots and reduced motion retain full resolution. On slow hardware reduce only GPU buffers, not the CSS or geometry.
 const pixelRatio=()=>Math.max(.5,Math.min(devicePixelRatio,2)*resolutionScale);
 function setProgress(p){const next=clamp(p,0,1),changed=Math.abs(next-pTarget)>.000001;pTarget=next;if(paused&&(changed||first)){curP=pTarget;curX=sample(STOPS_X,curP)*clamp(innerWidth/1200,.5,1);curY=sample(STOPS_Y,curP);curS=sample(STOPS_S,curP);render(performance.now(),true)}}
 function render(t,force=false){if(stopped)return;const elapsed=previous?Math.max(0,(t-previous)/1000):0,dt=Math.min(elapsed,.25);previous=t;if(!paused){let remaining=dt;while(remaining>0.000001){const step=Math.min(remaining,.05);remaining-=step;curP+=(pTarget-curP)*Math.min(1,step*4.5);const k=Math.min(1,step*3.2);curX=Lerp(curX,sample(STOPS_X,curP)*clamp(innerWidth/1200,.5,1),k);curY=Lerp(curY,sample(STOPS_Y,curP),k);curS=Lerp(curS,sample(STOPS_S,curP),k)}spinPhase+=dt*CONFIG.spin;entry+=dt;planetTime.value+=dt/12;cloudTime.value+=dt/20;starTime.value+=dt;markerTime.value+=dt;atmoTime.value+=dt*CONFIG.atmoSpeed*8;for(const {shell,s} of shells)shell.rotation.y+=dt*s}
 const enter=paused||workspace?1:clamp(entry/ENTRY_SECONDS,0,1),ease=1-Math.pow(1-enter,3);const entryY=-1.55*(1-ease);canvas.style.opacity=String(enter===1?1:Math.min(1,enter*2.8));canvas.dataset.entryOpacity=canvas.style.opacity;canvas.dataset.entryComplete=String(enter>=1);worldGroup.position.set(curX,curY+entryY,0);worldGroup.scale.setScalar(curS);planetGroup.rotation.y=CONFIG.initRotation+spinPhase+curP*Math.PI*1.6-.12*(1-ease);glowMesh.quaternion.copy(camera.quaternion);mote.position.copy(camera.position);finalPass.uniforms.iTime.value=atmoTime.value;
 if(neon){neon.field.visible=enter>=1&&!mq.matches;if(neon.field.visible&&!paused)neonTime+=dt;neon.uniforms.uTime.value=neonTime;}
 neonDraws=0;earthDraws=0;camera.layers.set(LAYERS.TORUS_SCENE);torus.render();camera.layers.set(LAYERS.BLOOM_SCENE);bloom.render();camera.layers.set(LAYERS.ENTIRE_SCENE);final.render();
 if(neon){canvas.dataset.neonDrawn=String(neonDraws>0);canvas.dataset.neonTime=neonTime.toFixed(3);canvas.dataset.neonCount=String(neon.field.geometry.drawRange.count);}
 renderedFrames++;canvas.dataset.frames=String(renderedFrames);canvas.dataset.entry=entry.toFixed(3);canvas.dataset.resolutionScale=resolutionScale.toFixed(2);
 canvas.dataset.earthDrawn=String(earthDraws>0);canvas.dataset.progress=curP.toFixed(4);canvas.dataset.worldX=curX.toFixed(4);canvas.dataset.worldY=(curY+entryY).toFixed(4);canvas.dataset.worldScale=curS.toFixed(4);if(first){first=false;canvas.dataset.firstWorldY=(curY+entryY).toFixed(4);canvas.dataset.ready='true';notify('ascend-ready',{markers:mseeds.length,clouds:shells.length})}if(!introNotified&&enter>=1&&earthDraws>0){introNotified=true;notify('ascend-intro-complete')}}
 function tick(t){frame=0;if(paused||!visible||stopped)return;
 if(lastDrawTime){const interval=t-lastDrawTime;if(interval>0)frameWindow.push(Math.min(interval,1000))}lastDrawTime=t;
 if(frameWindow.length>=12&&t-lastQualityChange>1400){const sorted=frameWindow.slice().sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];canvas.dataset.medianFrameMs=median.toFixed(1);frameWindow=[];const next=median>65?Math.max(.40,resolutionScale*.72):median>27?Math.max(.55,resolutionScale-.15):median<17.5&&t-lastQualityChange>6000?Math.min(1,resolutionScale+.05):resolutionScale;if(next!==resolutionScale){resolutionScale=next;lastQualityChange=t;sizeComposers()}}
 render(t);schedule()}
 function schedule(){if(!frame&&!paused&&visible&&!stopped)frame=requestAnimationFrame(tick)}
 function sizeComposers(){const w=innerWidth,h=Math.max(innerHeight,1),dpr=pixelRatio();camera.aspect=w/h;camera.updateProjectionMatrix();res.set(w,h);renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);for(const c of [torus,bloom,final]){const auxiliary=c!==final&&resolutionScale<.9?.65:1;c.setPixelRatio(dpr*auxiliary);c.setSize(w,h)}neon?.resize(w,h)}
 function resize(){sizeComposers();if(paused){curX=sample(STOPS_X,curP)*clamp(innerWidth/1200,.5,1);curY=sample(STOPS_Y,curP);curS=sample(STOPS_S,curP)}render(performance.now(),true)}
 function pause(v){const next=v||mq.matches;if(next===paused){if(!paused)schedule();return}paused=next;previous=0;lastDrawTime=0;frameWindow=[];if(frame)cancelAnimationFrame(frame);frame=0;if(paused){curP=pTarget;curX=sample(STOPS_X,curP)*clamp(innerWidth/1200,.5,1);curY=sample(STOPS_Y,curP);curS=sample(STOPS_S,curP);entry=1.9;render(performance.now(),true)}else schedule()}
 window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;const d=e.data;if(d?.type==='ascend-progress'&&Number.isFinite(d.progress))setProgress(d.progress);if(d?.type==='ascend-pause')pause(d.paused===true);if(d?.type==='ascend-status'&&!first){notify('ascend-ready',{markers:mseeds.length,clouds:shells.length});if(introNotified)notify('ascend-intro-complete')}});
 document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible&&frame){cancelAnimationFrame(frame);frame=0}previous=0;lastDrawTime=0;frameWindow=[];schedule()});
 mq.addEventListener?.('change',()=>pause(mq.matches));window.addEventListener('resize',resize);window.addEventListener('pagehide',e=>{if(!e.persisted){stopped=true;if(frame)cancelAnimationFrame(frame);neon?.dispose();controls.dispose();draco.dispose();renderer.dispose()}});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stopped=true;if(frame)cancelAnimationFrame(frame);notify('ascend-error',{reason:'WebGL context lost'})});
 resize();schedule();
}
main().catch(err=>{canvas.dataset.error=String(err.message||err);notify('ascend-error',{reason:String(err.message||err)});console.error('Ascend scene failed',err)});
