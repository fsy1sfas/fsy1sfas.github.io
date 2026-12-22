/* Locally rendered glass. Swept strips are cut from two continuous sets of
   spatial splines. The spine, cross section and studio illumination all evolve. */
(()=>{
'use strict';
const sky=document.querySelector('.sky');let node=document.createElement('canvas');
node.className='river';node.setAttribute('aria-hidden','true');sky.append(node);
const sections=[
 // Fold returning behind the crest, turning up to the right
 [[671,155,-210, 747,115,-270],[719,169,-192, 804,89,-250],[773,205,-159, 874,110,-205],
 [816,274,-113, 923,175,-167],[862,353,-80, 970,252,-148],[934,405,-36, 1006,194,-130],
 [1004,420,6, 1030,139,-90],[1063,402,18, 1096,46,-32],[1110,344,40, 1180,5,10],
 [1158,232,56, 1260,-5,45],[1210,102,99, 1340,-14,106],[1279,17,142,1450,27,168],[1382,-24,146,1560,75,208]],
 // Front, polished crest
 [[-225,715,0, 105,867,40],[-12,544,33,209,647,73],[181,484,74,375,547,142],
 [389,449,104,558,508,193],[512,382,141,675,453,252],[585,268,171,758,350,278],
 [645,156,199,812,248,288],[713,80,210,849,191,280],[776,47,205,883,160,268],
 [834,53,184,902,159,241],[883,81,165,920,179,224],[922,139,151,930,226,200],
 [951,218,136,945,297,185],[970,292,125,963,355,163],[997,363,112,992,398,134],
 [1032,397,98,1024,415,110],[1060,397,87,1060,397,87]],
 // The rear face of the upper-right turn
 [[1098,149,-340,1117,86,-260],[1185,139,-325,1187,16,-187],[1260,173,-300,1260,-12,-148],
 [1330,226,-256,1350,-22,-70],[1404,268,-230,1450,45,-40],[1500,337,-240,1550,78,-40]]
];
const cos=Math.cos,sin=Math.sin;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let t=0,mode=0,point=[0,0],target=[0,0],play=true,visible=true,paused=reduced.matches,frame=0,stamp=0,limit=30;
const button=document.querySelector('#motion');
let viewW,viewH,width,height,xoffset,yoffset;
function view(){
 const box=sky.querySelector('.day');
 width=box.clientWidth;height=box.clientHeight;
 const align=width<=620?.312:width<=760?.38:width<=1000?.40:width<1200?.42:.23;
 viewW=width<=620?height*2.13:width<1200?height*2003/785:width*(width>=1700?1.12:1);
 viewH=height;
 xoffset=(width-viewW)*align;
 if(width>=1700)xoffset+=Math.min(200,(width-1700)*.15);
 yoffset=0;
}
function phases(time){
 // Several waves travel at distinct velocities. Identical displacements at
 // shared points keep the glass faces attached as the curls open and close.
 return sections.map((strip,k)=>strip.map(pair=>{
  const p=pair.slice();
  for(let j=0;j<6;j+=3){
   let x=p[j],y=p[j+1],z=p[j+2],u=x/1300,v=y/510;
   const p1=x*.0106-time*.98, p2=x*.0057-time*.51;
   const lateral=sin(p1)*22+sin(p2+v*2)*16+10*cos(y*.010+time*.73);
   const lift=cos(p1*.93-.6+v)*26+sin(p2*1.4+v*2.8)*13;
   const twist=sin(u*12-v*2-time*1.07);
   const q=.42+.58*Math.min(1,Math.abs((x-620)/290));
   p[j]=x+lateral*q+point[0]*(12+z*.035);
   p[j+1]=y+lift*(.86+.14*q)+point[1]*(10+z*.03);
   p[j+2]=z+twist*45;
  }
  return p
 }))
}
function controls(points,i,a){
 const l=points.length-1,p=points[Math.max(0,i-1)],q=points[i],r=points[Math.min(i+1,l)],s=points[Math.min(i+2,l)];
 const a2=a*a,a3=a2*a;
 return q.map((b,j)=>b+.5*((r[j]-p[j])*a+(2*p[j]-5*b+4*r[j]-s[j])*a2+(3*b-p[j]-3*r[j]+s[j])*a3))
}
function setupGL(){
 const gl=node.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,depth:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return null;
 const vs=`#version 300 es
 precision highp float;
 in vec3 aA;in vec3 aB;in vec2 aUV;in vec3 aDA;in vec3 aDB;
 uniform vec4 viewport;uniform float clock;uniform float strip;
 out vec3 world;out vec2 uv;out vec3 normal;
 vec3 surface(vec3 aA,vec3 aB,vec2 uv){
   float u=uv.x,v=uv.y;
   float width=length(aB.xy-aA.xy);
   vec3 span=aB-aA;
   vec3 p=mix(aA,aB,v);
   float pulse=sin(10.*u-clock*.81+strip)*.09;
   float crown=pow(max(.0,sin(v*3.14159265)),.61);
   float slope=.19+pulse+.09*cos(v*3.14159265+u*7.-clock*.69);
   p.z+=crown*width*slope;
   p.z+=sin(6.2831853*v+u*6.-clock*.58)*width*.038*crown;
   p.xy+=(vec2(span.y,-span.x)*.055*sin(7.*u-clock*.91)+span.xy*.04*cos(clock-9.*u))*crown;
   return p;
 }
 void main(){
   uv=aUV;
   float du=.0005;float dv=.0008;
   vec3 p=surface(aA,aB,uv);
   vec3 T=surface(aA+aDA*du,aB+aDB*du,uv+vec2(du,0.))-surface(aA-aDA*du,aB-aDB*du,uv-vec2(du,0.));
   vec3 W=surface(aA,aB,uv+vec2(0.,dv))-surface(aA,aB,uv-vec2(0.,dv));
   normal=normalize(cross(T,W));
   world=p;
   vec2 screen=p.xy*viewport.xy+viewport.zw;
   gl_Position=vec4(screen.x*2.-1.,1.-2.*screen.y,-p.z/1250.,1.);
 }`;
 const fs=`#version 300 es
 precision highp float;
 in vec3 world;in vec2 uv;in vec3 normal;
 out vec4 color;
 uniform float clock;uniform float strip;uniform float night;
 float soft(float x,float w){float a=x/w;return exp2(-a*a);}
 float line(float x,float w){return soft(x,max(w,fwidth(x)*.74));}
 vec3 tint(vec3 light,vec3 dark){return mix(light,dark,night);}
 void main(){
  float t=clock;
  vec3 n=normalize(normal);
  if(n.z<0.)n=-n;
  vec3 look=normalize(vec3(.00022*(world.x-680.),.0002*(world.y-180.),-1.));
  vec3 r=reflect(look,n);
  vec3 through=refract(look,n,1./1.48);
  float fr=.035+.965*pow(clamp(1.-abs(dot(n,look)),0.,1.),4.);
  float u=uv.x,v=uv.y;
  float s=world.x*.0062-world.y*.0024;
  float wave=sin(s*1.68-t*.83);
  float light=sin(s*1.98-t*1.37);
  float env=.49*r.x+.27*r.y+.33*r.z+.17*wave;
  float shape=.52+.145*sin(6.9*u+.63*t+1.1*strip)+.076*cos(9.*u-t*.42)+.12*through.x;
  float d=v-shape;
  float dist=min(v,1.-v);
  float edgePx=dist/max(length(vec2(dFdx(v),dFdy(v))),.0001);
  float l=sin(8.*u-t*.8+strip*1.7);
  float c=sin(world.x*.017-world.y*.002-t*1.8);
  vec3 clear=tint(vec3(.79,.89,1.),vec3(.012,.022,.088));
  vec3 silver=tint(vec3(.96,.995,1.),vec3(.18,.37,.85));
  vec3 blue=tint(vec3(.078,.395,.88),vec3(.01,.096,.82));
  vec3 violet=tint(vec3(.57,.52,.91),vec3(.34,.048,.81));
  vec3 glint=tint(vec3(1.,1.,1.),vec3(.76,.91,1.));
  vec3 navy=tint(vec3(.028,.174,.51),vec3(.005,.015,.088));
  vec3 peach=tint(vec3(1.,.72,.60),vec3(.98,.29,.63));
  vec3 cyan=tint(vec3(.45,.96,1.),vec3(.085,.61,1.));
  float deep=smoothstep(-.09,.17,d);
  float focus=soft(d-.18,.19);
  float twist=.5+.5*sin(t*.83-u*13.1-.36*strip);
  float w=env+.087*l+.16*(through.x+through.y);
  vec3 col=clear;
  col=mix(col,blue,.046+.075*wave*wave+.16*soft(v-.83,.28));
  col=mix(col,silver,soft(v-.21,.17)*(.25+.2*l));
  col=mix(col,mix(blue,violet,.5+.45*wave),.29*soft(d-.12,.24)+.32*deep);
  col=mix(col,navy,(.19+.15*l)*soft(w-.61,.24));
  col=mix(col,navy,.33*soft(v-.93,.065));
  col=mix(col,blue,.26*soft(w+.33,.16));
  col=mix(col,glint,(.23+.12*light)*soft(w+.08,.13));
  col=mix(col,silver,.27*soft(w-.2,.18));
  col=mix(col,glint,(.35+.32*twist)*soft(d+.076,.076));
  col+=tint(vec3(.10,.12,.15),vec3(.05,.09,.18))*soft(d+.02,.032);
  col=mix(col,navy,.4*soft(d-.012,.025));
  col+=silver*(.60*line(d,.005)+.20*line(d-.018,.004))*(.75+.25*light);
  float shineline=.84+.055*wave+.041*sin(s*2.5-.74*t);
  float intensity=.56+.3*l+.14*light;
  col=mix(col,cyan,soft(v-shineline,.041)*intensity);
  col+=vec3(.14,.19,.15)*intensity*line(v-shineline,.006);
  col=mix(col,navy,.42*soft(w-.89,.12)*v);
  float envelope=soft(v-.5,.42);
  col=mix(col,navy,.34*envelope*soft(w+.24,.15));
  col=mix(col,navy,night*(.50-.32*twist)*envelope);
  float band=.5+.38*cos(10.*u-t*.4-.26*strip)+.06*sin(t-.6*s);
  col+=soft(v-band,.051)*tint(vec3(.13,.12,.09),vec3(.14,.09,.29))*twist;
  col+=line(v-band,.0035)*vec3(.10,.12,.16)*twist;
  col=mix(col,navy,(.37+fr*.50)*soft(dist,.115));
  // The curved rolled lip reflects adjacent warm and cool softboxes.
  float px=edgePx/(.70+.23*wave);
  float tintEdge=.5+.5*sin(1.8*s-1.01*t+3.1*v);
  vec3 iridescence=mix(cyan,peach,smoothstep(.44,.86,tintEdge));
  float softness=(.72+.28*light);
  col=mix(col,iridescence,(.13+.69*tintEdge)*soft(px-8.,6.)*soft(dist,.16));
  col=mix(col,navy,.76*line(px-4.7,1.45)*(.75+.25*wave));
  col=mix(col,iridescence,soft(px-3.2,1.1)*.8);
  col=mix(col,glint,line(px-2.,.96)*.92);
  col=mix(col,navy,line(px-.25,.8)*.6);
  col=mix(col,silver,line(px-6.8,1.3)*softness);
  col=mix(col,glint,line(px-10.,.67)*.65*softness);
  col=mix(col,navy,soft(px-12.8,1.1)*.26*(1.-wave));
  col+=glint*(.045+.32*pow(max(0.,c),5.))*soft(px-4.,5.3);
  col+=vec3(.095,.113,.162)*soft(env-.13,.077)*soft(v-.5,.42);
  // Bright specular reflections travel with the curvature, not with the screen.
  float beam=soft(sin(world.x*.0063-.96*t+v*.67),.17);
  col+=glint*beam*(.14*soft(d,.065)+.24*soft(dist,.062));
  if(strip>1.5)col=mix(col,clear,.30);
  float film=soft(v-.5,.27);
  col=mix(col,tint(vec3(.73,.86,1.),vec3(.039,.031,.16)),.10*film);
  // The lengthwise ripples have slightly different spectral falloffs.
  float phase=s*1.32-t*1.38+v*.55;
  float axial=soft(sin(phase*.5),.38);
  float z=.74+.142*sin(s*.93-t*.67+strip)+.08*sin(s*1.12+t*.34);
  float br=soft(v-z,.083)*(.22+.66*axial);
  col=mix(col,blue,br*.42);
  col+=cyan*.46*axial*soft(v-z-.018,.019);
  col+=glint*.59*axial*line(v-z-.016,.004);
  col+=night*soft(v-z+.095,.145)*mix(vec3(.04,.066,.42),vec3(.27,.04,.29),.5+.5*wave);
  float highlight=soft(1.-cos(t*1.15-world.x*.011+1.),.31);
  col+=mix(peach,glint,light*.48+.5)*.28*highlight*soft(dist,.083);
  col+=night*mix(cyan,peach,.5+.5*l)*.54*soft(px-4.,4.5)*(.26+.74*axial);
  col+=night*vec3(.058,.068,.16)*soft(w-.2,.13);
  float ice=soft(v-.27,.26);
  col=mix(col,clear,(1.-night)*ice*.29);
  col=mix(col,glint,ice*.17*twist*(1.-night));
  col+=glint*soft(d+.02,.015)*.21*axial;
  color=vec4(max(col,vec3(0.)),1.);
 }`;
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s
 }
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc=n=>gl.getUniformLocation(program,n),V=loc('viewport'),T=loc('clock'),D=loc('night'),S=loc('strip');
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const U=180,N=42;
 const floats=new Float32Array((U+1)*(N+1)*14),indices=[];
 for(let i=0;i<U;i++)for(let j=0;j<N;j++){let x=i*(N+1)+j;indices.push(x,x+1,x+N+1,x+1,x+N+2,x+N+1)}
 const vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
 gl.bufferData(gl.ARRAY_BUFFER,floats.byteLength,gl.DYNAMIC_DRAW);
 const ibo=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 for(const [key,size,start] of [['aA',3,0],['aB',3,3],['aUV',2,6],['aDA',3,8],['aDB',3,11]]){
  const idx=gl.getAttribLocation(program,key);
  gl.vertexAttribPointer(idx,size,gl.FLOAT,false,56,start*4);gl.enableVertexAttribArray(idx)
 }
 function size(){
  view();
  let scale=Math.min(window.devicePixelRatio||1,1.5,Math.sqrt(1560000/(width*height)));
  node.width=Math.round(width*scale);node.height=Math.round(height*scale);
  node.style.height=height+'px';gl.viewport(0,0,node.width,node.height);
  gl.uniform4f(V,viewW/(1300*width),viewH/(510*height),xoffset/width,yoffset/height)
 }
 function draw(time){
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(T,time);gl.uniform1f(D,mode);
  const rails=phases(time);
  for(let k of [2,0,1]){
   const strip=rails[k];let l=strip.length-1,p=0;
   for(let i=0;i<=U;i++){
    let t=i/U*l,segment=Math.min(l-1,Math.floor(t)),b=controls(strip,segment,t-segment);
    const previous=controls(strip,segment,t-segment-.001),forward=controls(strip,segment,t-segment+.001);
    const tangent=forward.map((x,h)=>(x-previous[h])*l*500);
    for(let j=0;j<=N;j++){
     floats[p++]=b[0];floats[p++]=b[1];floats[p++]=b[2];
     floats[p++]=b[3];floats[p++]=b[4];floats[p++]=b[5];floats[p++]=i/U;floats[p++]=j/N;for(let h=0;h<6;h++)floats[p++]=tangent[h]
    }
   }
   gl.uniform1f(S,k);gl.bufferSubData(gl.ARRAY_BUFFER,0,floats);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
  }
 }
 return {draw,size}
}
// Software path for browsers without WebGL. Draw the same traveling curves with
// cubic edges, translucent interior bands and independent specular strokes.
function setup2D(){
 const ctx=node.getContext('2d',{alpha:true});
 if(!ctx)return null;
 const size=()=>{
  view();const dpr=Math.min(devicePixelRatio||1,1.2,Math.sqrt(900000/(width*height)));
  node.width=Math.round(width*dpr);node.height=Math.round(height*dpr);node.style.height=height+'px';
  ctx.setTransform(node.width*viewW/width/1300,0,0,node.height/510,node.width*xoffset/width,0);
 };
 function draw(time){
  ctx.save();ctx.resetTransform();ctx.clearRect(0,0,node.width,node.height);ctx.restore();
  const rails=phases(time);
  const color=(a,b,opacity=1)=>'rgba('+a.map((v,i)=>Math.round((1-mode)*v+mode*b[i])).join(',')+','+opacity+')';
  for(const k of [2,0,1]){
   const strip=rails[k];
   const spline=(path,points,start)=>{
    if(start)path.moveTo(...points[0]);else path.lineTo(...points[0]);
    for(let j=0;j<points.length-1;j++){
     const a=points[j],b=points[j+1],p=points[Math.max(0,j-1)],c=points[Math.min(points.length-1,j+2)];
     path.bezierCurveTo(a[0]+(b[0]-p[0])/6,a[1]+(b[1]-p[1])/6,b[0]-(c[0]-a[0])/6,b[1]-(c[1]-a[1])/6,...b)
    }
   };
   function rail(w,amp=0){
    return strip.map(([x,y,z,a,b],i)=>{
     const v=w+amp*sin(.77*i-time*.82);
     return [x+(a-x)*v,y+(b-y)*v]
    })
   }
   function area(v1,v2,amp=0){
    const path=new Path2D();spline(path,rail(v1,amp),true);spline(path,rail(v2,amp).reverse(),false);path.closePath();return path
   }
   const edge=area(0,1);
   const g=ctx.createLinearGradient(260,500,1290,0);
   const stops=[[.0,[88,157,237],[46,76,204]],[.30,[198,227,253],[16,33,109]],[.52,[79,141,232],[28,64,192]],[.62,[212,235,255],[17,28,84]],[.77,[116,160,235],[65,44,143]],[.9,[220,241,255],[18,36,125]],[1,[117,168,238],[24,54,150]]];
   for(const [u,a,b]of stops)g.addColorStop(u+.07*sin(6*u-time)*(u===0||u===1?0:1),color(a,b));
   ctx.fillStyle=g;ctx.fill(edge);
   ctx.save();ctx.clip(edge);
   const beam=ctx.createLinearGradient(240,0,1450,0);
   for(let i=0;i<=16;i++)beam.addColorStop(i/16,color([255,255,255],[138,187,255],.20+.80*Math.pow(Math.sin(time*.84-i*.65),4)));
   for(const [v,a,w,alpha] of [[.39,.134,46,.18],[.41,.14,16,.24],[.43,.14,2,.93],[.85,.062,24,.13],[.86,.052,4,.75]]){
    const strip=new Path2D();spline(strip,rail(v,a),true);ctx.strokeStyle=beam;ctx.lineWidth=w;ctx.globalAlpha=alpha;ctx.stroke(strip)
   }
   ctx.globalAlpha=1;
   for(const [w,col]of [[25,'#4887f244'],[18,'#f0f5ff80'],[11,'#87e5ffb0'],[6,'#425df4c9'],[3,beam]]){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke(edge)
   }
   ctx.restore()
  }
 }
 limit=24;
 return {size,draw}
}
let render;
try{render=setupGL()}catch(err){console.warn('Using the lightweight renderer.',err.message)}
if(!render){
 const old=node;
 node=document.createElement('canvas');node.className='river';node.setAttribute('aria-hidden','true');
 old.replaceWith(node);render=setup2D()
}
if(!render)return;
let lost=false,hiddenByDialog=false;
const isNight=()=>document.documentElement.dataset.mode==='dark';
function tick(now){
 frame=0;
 if(!visible||!play||document.hidden||hiddenByDialog||lost)return;
 const delta=stamp?Math.min((now-stamp)/1000,.09):1/limit;
 if(!stamp||now-stamp>=1000/limit-1){
  stamp=now;t+=delta;
  for(let i=0;i<2;i++)point[i]+=(target[i]-point[i])*(1-Math.exp(-delta*3.6));
  mode+=(Number(isNight())-mode)*Math.min(1,delta*9);render.draw(t);
 }
 frame=requestAnimationFrame(tick)
}
function update(){
 play=!paused&&!lost;
 if(frame)cancelAnimationFrame(frame);frame=0;stamp=0;
 if(visible&&play&&!document.hidden&&!hiddenByDialog)frame=requestAnimationFrame(tick);
 else if(!play&&!lost){mode=Number(isNight());render.draw(t)}
 button.hidden=lost;
 const text=paused?'播放动效':'暂停动效';
 if(button.textContent!==text)button.textContent=text;
 button.title=paused?'播放背景动画':'暂停背景动画';
 button.setAttribute('aria-label',text+'（首页背景）');
}
function resize(){if(lost)return;render.size();render.draw(t)}
mode=Number(isNight());
resize();sky.classList.add('liquid');
if(window.ResizeObserver)new ResizeObserver(resize).observe(sky.querySelector('.day'));
else window.addEventListener('resize',resize);
if(window.IntersectionObserver)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;update()}).observe(node);
document.addEventListener('visibilitychange',update);
reduced.addEventListener?.('change',()=>{paused=reduced.matches;update()});
const dialog=document.querySelector('dialog');
new MutationObserver(()=>{hiddenByDialog=dialog.open;update()}).observe(dialog,{attributeFilter:['open']});
hiddenByDialog=dialog.open;
document.querySelector('.theme').addEventListener('click',()=>{if(!play)update()});
button.onclick=()=>{paused=!paused;update()};
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'&&play)target=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]},{passive:true});
node.addEventListener('webglcontextlost',()=>{lost=true;sky.classList.remove('liquid');update()});
update();
})();
