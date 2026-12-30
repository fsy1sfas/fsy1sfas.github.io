'use strict';
const one=q=>document.querySelector(q), many=q=>Array.from(document.querySelectorAll(q));
const assets=f=>typeof mediaFiles==='undefined'?'assets/'+f:mediaFiles[f];
const ic=k=>'<svg class="i ico-'+k+'" aria-hidden="true"><use href="#i-'+k+'"/></svg>';
const link=(url,name,k='out',cls='')=>'<a rel="noopener noreferrer" target="_blank" href="'+url+'" class="'+cls+'">'+name+ic(k)+'</a>';
const modal=one('#modal'),content=one('.body'),search=one('.search input'),filters=many('[data-filter]'),all=many('.work'),seg=one('.segment');
let active='all',lastOpener=null;
const mode=one('.theme'),root=document.documentElement;
function theme(night){
 root.dataset.mode=night?'dark':'light';
 mode.title=night?'切换到浅色模式':'切换到深色模式';
 mode.setAttribute('aria-label',mode.title);
 one('meta[name="theme-color"]').setAttribute('content',night?'#070d22':'#e4effc');
}
mode.addEventListener('click',()=>theme(root.dataset.mode!=='dark'));
function nav(){
 const inWorks=one('#works').getBoundingClientRect().top<165||window.scrollY>0&&innerHeight+scrollY>=document.documentElement.scrollHeight-3;
 one('.mast').classList.toggle('scrolled',scrollY>32);
 many('.nav a').forEach(a=>{
  const state=a.hash===(inWorks?'#works':'#home');
  a.classList.toggle('active',state);if(state)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')
 })
}
addEventListener('scroll',nav,{passive:true});
const more=one('.more');
function mobile(on){
 one('.mobilemenu').hidden=!on;
 more.setAttribute('aria-expanded',String(on));more.setAttribute('aria-label',on?'关闭导航':'展开导航')
}
more.onclick=()=>mobile(one('.mobilemenu').hidden);
function moveFilter(){
 const selected=one('[data-filter][aria-pressed="true"]');
 if(!selected||!selected.offsetWidth)return;
 one('.slider').style.width=selected.offsetWidth+'px';
 one('.slider').style.transform='translateX('+selected.offsetLeft+'px)';
}
function normalize(s){return s.normalize('NFKC').toLowerCase().replace(/[\s.·_-]/g,'')}
function filter(){
 let n=0; const needle=normalize(search.value);
 for(let item of all){
  const d=item.dataset;
  item.hidden=!(active==='all'||d.cat===active||d.also===active)||!normalize(d.search).includes(needle);
  if(!item.hidden)n++
 }
 filters.forEach(b=>b.setAttribute('aria-pressed',String(active===b.dataset.filter)));
 one('.count').textContent=('0'+n).slice(-2);one('.empty').hidden=n>0;moveFilter();nav()
}
filters.forEach(b=>b.onclick=()=>{active=b.dataset.filter;filter()});
function finder(on){
 const label=one('.search label');
 if(on===!label.hidden){if(on)search.focus();return}
 label.hidden=!on;seg.hidden=on;one('#cancel').hidden=!on;one('#find').setAttribute('aria-expanded',String(on));
 if(on){active='all';filter();search.focus({preventScroll:true});if(one('.library-head').getBoundingClientRect().bottom>innerHeight-100)one('#works').scrollIntoView()}
 else{search.value='';filter();one('#find').focus({preventScroll:true})}
}
one('#find').onclick=()=>finder(true);one('#cancel').onclick=()=>finder(false);one('#clear').onclick=()=>finder(false);search.oninput=filter;
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(e.key==='Escape'){mobile(false);if(!one('.search label').hidden)finder(false)}
 if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&document.activeElement!==search){e.preventDefault();finder(true)}
});
document.addEventListener('click',e=>{
 if(!e.target.closest('.more'))mobile(false);
 const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.shiftKey||e.button!==0)return;
 if(a.hash==='#home'||a.hash==='#works')return;
 e.preventDefault();
 if(!modal.open)lastOpener=a;
 if(a.hash!==location.hash)history.pushState({detail:true},'',a.hash);
 route()
});
function present(d){
 const rally=d.id==='muchen100';
 const primary=rally?'':d.pan?link(d.pan,'百度网盘下载','dl','btn'):d.url?link(d.url,d.id==='petri'?'接手最后一只':'在线使用',d.id==='petri'?'play':'out','btn'):'';
 const dl=d.assets.map((a,i)=>{
  const label=rally?'下载 EXE':d.id==='mint'?'离线包':(d.id==='globe'||d.id==='petri')?'Windows 版':i===1?'免安装 ZIP':'下载 '+a.name.split('.').pop().toUpperCase();
  return link(a.url,label+' · '+a.size,'dl',i===0&&!primary?'btn':'quiet')
 }).join('');
 const sourcePic=assets(d.shot+'.webp')+(d.imageVersion?'?v='+d.imageVersion:'');
 const pic='<img src="'+sourcePic+'" alt="'+(rally?'2.3.1 版 20 号奥迪在机场发车':d.name+' 界面')+'">';
 const photoLink=rally?'<a class="race-compare" href="'+d.compare+'" target="_blank" rel="noopener noreferrer" aria-label="查看 14 组新旧车身同机位对照">'+pic+'<span>14 组实机对照 '+ic('out')+'</span></a>':pic;
 const archive=rally?link(d.pan,'百度网盘 · 旧版 2.2.0','dl','quiet'):'';
 const preview=d.id==='petri'?'<video controls muted playsinline preload="none" poster="'+assets('petri.webp')+'" aria-label="PETRI 实机演示"><source src="'+assets('petri.mp4')+'" type="video/mp4"></video>':d.id==='dogsc'?'<video controls playsinline muted preload="metadata" poster="'+assets('poster.jpg')+'" aria-label="DogSC Beta 1 运镜演示"><source src="'+assets('dogsc.mp4')+'" type="video/mp4"></video>':photoLink;
 return '<h2 id="modal-title">'+d.name+'</h2><div class="tiny">'+d.subtitle+' · '+d.version+'</div>'+
 '<div class="shot">'+preview+'</div><p>'+d.more+'</p><div class="actions">'+primary+dl+archive+'</div><p class="minor">'+d.note+'</p>'+
 '<div class="links">'+link(d.source,'项目源码')+link(d.release,'发布说明')+d.extra.map(a=>link(a[1],a[0])).join('')+'</div>'+
 (d.id==='dogsc'?'<details><summary>查看 '+d.version+' 编辑器</summary><div class="shot">'+pic+'</div></details>':'')+
 '<details><summary>'+(rally?'2.3.1 文件校验':'文件校验')+' · SHA-256</summary>'+d.assets.map(a=>'<p class="minor">'+a.name+'</p><code>'+a.sha+'</code><button class="copy">'+ic('copy')+'复制校验值</button>').join('')+'</details>';
}
function renderAbout(){
 content.innerHTML='<div class="about-art"></div><h2 id="modal-title">白榆Mochi</h2><p>我用 AI 做软件和游戏，也会把开发过程剪成视频。</p><p>录教程时，怎么让镜头跟着鼠标走？画出来的角色，走起路来为什么一跳一跳的？为了弄明白这些问题，我做了这里的几个工具。</p><div class="links">'+link('https://github.com/fsy1sfas','我的 GitHub','gh')+link('https://space.bilibili.com/1155663824','我的哔哩哔哩','bili')+'</div><div class="film">如果小狗不在了，它还会去车站吗？<div class="links">'+link('https://www.bilibili.com/video/BV1bTUfzpEfM/','看我的短片《雨巷站》')+'</div></div>';
}
function dismiss(){
 if(!modal.open)return;
 if(history.state?.detail)history.back();
 else{history.replaceState(null,'',location.href.split('#')[0]);route()}
}
function route(){
 const page=location.hash.slice(1),d=works.find(it=>it.id===page);
 if(!d&&page!=='about'){
  if(modal.open){modal.close();content.replaceChildren();if(lastOpener?.isConnected)lastOpener.focus({preventScroll:true});lastOpener=null}
  return
 }
 modal.dataset.page=page;
 if(page==='about')renderAbout();else if(page==='light')startLight(content,ic);else content.innerHTML=present(d);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;one('.close').focus({preventScroll:true})
}
one('.close').onclick=dismiss;
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
modal.addEventListener('click',async e=>{
 if(e.target===modal)dismiss();
 const b=e.target.closest('.copy');if(!b)return;
 const code=b.previousElementSibling;
 try{await navigator.clipboard.writeText(code.textContent);b.textContent='已复制'}
 catch{const r=document.createRange();r.selectNodeContents(code);const s=window.getSelection();s.removeAllRanges();s.addRange(r);b.textContent='已选中，请手动复制'}
});
addEventListener('popstate',route);
addEventListener('resize',()=>{if(innerWidth>760)mobile(false);moveFilter();nav()});
if('ResizeObserver' in window)new ResizeObserver(moveFilter).observe(seg);
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 for(const el of many('.lens,.hoverglass')){
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.setProperty('--px',e.clientX-r.left+'px');el.style.setProperty('--py',e.clientY-r.top+'px')},{passive:true})
 }
}
if(location.hash==='#free') {history.replaceState(null,'','#works');one('#works').scrollIntoView({behavior:'instant'})}
filter();route();

/* Bend the sampled background close to the curved perimeter, leaving all text sharp.
   The regular backdrop blur stays in place on browsers without SVG backdrop support. */
function installOptics(){
 if(!window.ResizeObserver || !CSS.supports('backdrop-filter','url("#lens")') ||
    matchMedia('(prefers-reduced-transparency: reduce)').matches ||
    !/Chrome|Chromium|Edg\//.test(navigator.userAgent))return;
 const svgNS='http://www.w3.org/2000/svg',fx=document.createElementNS(svgNS,'svg');
 fx.setAttribute('class','fx');fx.setAttribute('aria-hidden','true');
 document.body.prepend(fx);
 function make(tag,attrs,root){
  const node=document.createElementNS(svgNS,tag);
  for(const [name,v] of Object.entries(attrs))node.setAttribute(name,v);
  root.append(node);return node
 }
 const defs=make('defs',{},fx);
 function displacement(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),img=ctx.createImageData(w,h),buf=img.data;
  const r=h/2,depth=Math.min(12,r*.34);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=4*(x+y*w),dx=x+.5-Math.max(r,Math.min(w-r,x+.5)),dy=y+.5-r;
   const length=Math.hypot(dx,dy),edge=r-length;
   const u=Math.max(0,Math.min(1,edge/depth)),shift=edge<0?0:Math.pow(1-u,2)*.66+Math.sin(Math.PI*u)*.42;
   buf[i]=Math.round(127.5-127*shift*dx/(length||1));
   buf[i+1]=Math.round(127.5-127*shift*dy/(length||1));
   buf[i+2]=128;buf[i+3]=255
  }
  ctx.putImageData(img,0,0);return c.toDataURL()
 }
 many('.lens').forEach((el,i)=>{
  const id='bent-'+i, name='url("#'+id+'")', ribbon=el.classList.contains('bar');
  const f=make('filter',{id,x:'0%',y:'0%',width:'100%',height:'100%','color-interpolation-filters':'sRGB'},defs);
  const tex=make('feImage',{preserveAspectRatio:'none',result:'surface',x:0,y:0,width:'100%',height:'100%'},f);
  make('feDisplacementMap',{in:'SourceGraphic',in2:'surface',xChannelSelector:'R',yChannelSelector:'G',scale:ribbon?28:18},f);
  let size='';
  function refresh(){
   const w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||w>2000||h>100||size===w+'x'+h)return;
   size=w+'x'+h;
   tex.setAttribute('href',displacement(w,h));
   el.style.backdropFilter=name+' blur('+(ribbon?7:5)+'px) saturate(148%)';
  }
  refresh();new ResizeObserver(refresh).observe(el)
 })
}
installOptics();
