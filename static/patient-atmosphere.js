/* Ascend's original warp3d atmospheric wind equation, adapted to a single
   lightweight fullscreen pass. Motes use the same cool-blue palette and
   flowing phase, with no Earth geometry or extra 3D dependencies. */
(() => {
  'use strict';
  const canvas=document.querySelector('[data-cosmos-air]');
  if(!canvas)return;
  const layer=canvas.parentElement,home=layer.closest('.cosmos-home');
  const mq=matchMedia('(prefers-reduced-motion: reduce)'),hc=matchMedia('(forced-colors: active)');
  const disabled=()=>mq.matches||hc.matches||document.body.matches('.reduced-motion,.high-contrast,.large-text,.simple-view');
  const paused=()=>disabled()||document.hidden||home.hasAttribute('data-atmosphere-paused');
  const vertex='attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}';
  const fragment=`
    precision mediump float;
    uniform vec2 res;
    uniform float clock;
    vec3 warp3d(vec3 pos,float t){
      float curv=.8,a=1.9,b=.7;pos*=2.;
      pos.x+=curv*sin(t+a*pos.y)+t*b;pos.y+=curv*cos(t+a*pos.x);
      pos.y+=curv*sin(t+a*pos.z)+t*b;pos.z+=curv*cos(t+a*pos.y);
      pos.z+=curv*sin(t+a*pos.x)+t*b;pos.x+=curv*cos(t+a*pos.z);
      return .5+.5*cos(pos.xyz+vec3(1,2,4));
    }
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.3123);}
    float motes(vec2 uv,float scale,float phase){
      vec2 p=uv*scale+vec2(clock*.09,-clock*.045)*phase;
      vec2 cell=floor(p);float h=hash(cell);
      vec2 offset=.2+.6*vec2(hash(cell+3.17),hash(cell+7.91));
      vec2 delta=fract(p)-offset+vec2(sin(clock*.25+h*6.28),cos(clock*.17+h*6.28))*.13;
      float d=length(delta);float pulse=.48+.52*sin(clock*.6+h*6.28)*sin(clock*.6+h*6.28);
      return (exp(-d*d*1050.)+.14*exp(-d*d*65.))*step(.68,h)*pulse;
    }
    void main(){
      vec2 uv=2.*gl_FragCoord.xy/res-1.;
      vec3 w=pow(warp3d(vec3(uv.x,sin(uv.y),uv.y),clock*.30),vec3(1.5));
      vec3 flame=1.5*vec3(.227,.424,1.)*w.x*w.y+vec3(.757,.98,1.)*w.z;
      flame*=smoothstep(.12,1.,abs(uv.y));
      float md=smoothstep(-.7,1.,-uv.y*uv.x);flame*=md*md;
      vec2 square=gl_FragCoord.xy/res.y;
      float dust=motes(square,19.,1.)+.65*motes(square+vec2(.37,.61),31.,1.7);
      vec3 col=flame*.15+vec3(.50,.72,1.)*dust*.66;
      float alpha=clamp(max(max(col.r,col.g),col.b),0.,.88);
      gl_FragColor=vec4(col/max(alpha,.001),alpha);
    }`;
  let gl=null,program=null,buffer=null,raf=0,last=0,time=0,lastPaint=0,contextLost=false;
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;lastPaint=0;}
  function init(){
    if(gl||contextLost||disabled())return;
    try{
      gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});
      if(!gl){contextLost=true;return;}
      const compile=(type,src)=>{const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);throw Error('atmosphere shader')}return sh};
      const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('atmosphere link');
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const loc=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      program.res=gl.getUniformLocation(program,'res');program.clock=gl.getUniformLocation(program,'clock');
      layer.dataset.renderer='webgl';resize();
    }catch{contextLost=true;program=null;delete layer.dataset.renderer;}
  }
  function resize(){if(!program)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const scale=Math.min(.65,1050/w,650/h);canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale));gl.viewport(0,0,canvas.width,canvas.height);draw();}
  function draw(){if(!program)return;gl.uniform2f(program.res,canvas.width,canvas.height);gl.uniform1f(program.clock,time);gl.drawArrays(gl.TRIANGLES,0,3);}
  function tick(t){raf=0;if(paused()||!program){stop();return;}if(last)time+=Math.min((t-last)/1000,.10);last=t;if(t-lastPaint>=32){draw();lastPaint=t;}raf=requestAnimationFrame(tick);}
  function sync(){if(paused()){stop();return;}init();if(program&&!raf){last=0;raf=requestAnimationFrame(tick);}}
  mq.addEventListener?.('change',sync);hc.addEventListener?.('change',sync);
  document.addEventListener('visibilitychange',sync);window.addEventListener('resize',resize);
  new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['data-atmosphere-paused']});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();stop();program=null;gl=null;contextLost=true;delete layer.dataset.renderer;});
  canvas.addEventListener('webglcontextrestored',()=>{contextLost=false;sync();});
  window.addEventListener('pagehide',stop);window.addEventListener('pageshow',sync);
  sync();
})();
