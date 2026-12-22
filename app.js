'use strict';
const one=s=>document.querySelector(s), many=s=>[...document.querySelectorAll(s)];
const ic=k=>'<svg aria-hidden="true" class="i ico-'+k+'"><use href="#i-'+k+'"/></svg>';
const link=(url,name,k='out',cls='')=>'<a rel="noopener noreferrer" target="_blank" href="'+url+'" class="'+cls+'">'+name+ic(k)+'</a>';
const modal=one('#modal'),content=one('.body'),search=one('.search input'),filters=many('.filter'),all=many('.work');
let active='all',lastOpener=null;
function normalize(s){return s.normalize('NFKC').toLowerCase().replace(/[\s.·_-]/g,'')}
function filter(){
 const query=normalize(search.value);let n=0;
 for(const a of all){
  const {cat,also,search:terms}=a.dataset;
  a.hidden=!(active==='all'||active===cat||active===also)||!normalize(terms).includes(query);
  if(!a.hidden)n++;
 }
 filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
 one('.count').textContent='共 '+n+' 个作品'; one('.empty').hidden=n!==0;
}
filters.forEach(b=>b.addEventListener('click',()=>{active=b.dataset.filter;filter()}));
search.addEventListener('input',filter);
one('#clear').onclick=()=>{active='all';search.value='';filter();search.focus()};
function menu(open){one('.top').classList.toggle('expanded',open);one('.menu').setAttribute('aria-expanded',String(open));one('.menu').setAttribute('aria-label',open?'收起导航':'展开导航')}
one('.menu').onclick=()=>menu(!one('.top').classList.contains('expanded'));
document.addEventListener('click',e=>{
 if(!e.target.closest('.menu'))menu(false);
 const a=e.target.closest('a[href^="#"]');
 if(a&&a.hash.length>1&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
  if(!modal.open)lastOpener=a;
  if(a.hash===location.hash&&a.hash!=='#free'&&a.hash!=='#top'){e.preventDefault();route()}
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')menu(false);
 if(!modal.open&&e.key==='/'&&e.target!==search&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
  e.preventDefault();search.focus();search.select();
 }
});
function present(d){
 const primary=d.url?link(d.url,'在线使用','out','btn'):'';
 const get=d.assets.map((a,i)=>{
  const label=d.id==='mint'?'离线包':d.id==='globe'?'Windows 版':i===1?'免安装 ZIP':'下载 '+a.name.split('.').pop().toUpperCase();
  return link(a.url,label+' · '+a.size,'dl', i===0&&!primary?'btn':'quiet');
 }).join('');
 const pic='<img src="assets/'+d.shot+'.webp" alt="'+d.name+' 的界面">';
 const preview=d.id==='dogsc'?'<video controls playsinline muted preload="metadata" poster="assets/poster.jpg" aria-label="Beta 1 自动运镜前后对比"><source src="assets/dogsc.mp4" type="video/mp4"></video>':pic;
 return '<h2 id="modal-title">'+d.name+'</h2><div class="tiny">'+ic(d.cat)+d.subtitle+' · '+d.version+'</div>'+
  '<div class="shot">'+preview+'</div><p>'+d.more+'</p>'+
  '<div class="actions">'+primary+get+'</div><p class="minor">'+d.note+'</p>'+
  '<div class="links">'+link(d.source,'项目源码')+link(d.release,'发布说明')+d.extra.map(a=>link(a[1],a[0])).join('')+'</div>'+
  (d.id==='dogsc'?'<details><summary>查看 Beta 2 编辑器</summary><div class="shot">'+pic+'</div></details>':'')+
  '<details><summary>文件校验 · SHA-256</summary>'+d.assets.map(a=>'<p class="minor">'+a.name+'</p><code>'+a.sha+'</code><button class="copy">'+ic('copy')+'复制校验值</button>').join('')+'</details>';
}
function renderAbout(){
 content.innerHTML='<div class="about-art"></div><h2 id="modal-title">你好，我是白榆Mochi</h2><p>我喜欢写小工具，还会把写代码时遇到的问题做成视频。录屏时镜头怎么跟着鼠标走？角色走路为什么会一跳一跳？这些问题，后来都变成了这里的作品。</p><p>软件下载和版本记录放在 GitHub，演示和实验放在 B 站。如果发现问题，欢迎在对应项目的 Issues 里告诉我。</p><div class="links">'+link('https://github.com/fsy1sfas','GitHub 主页','gh')+link('https://space.bilibili.com/1155663824','哔哩哔哩','bili')+'</div><div class="notice">还有个小实验：小狗不在了，它还会去车站吗？<div class="links">'+link('https://www.bilibili.com/video/BV1bTUfzpEfM/','去看《雨巷站》')+'</div></div>'
}
function dismiss(){
 if(!modal.open)return;
 if(history.state?.ovo)history.back();
 else{history.replaceState(null,'',location.pathname+location.search);route()}
}
function route(){
 const page=location.hash.slice(1),d=works.find(w=>w.id===page);
 const start=page==='about'?renderAbout:page==='light'?()=>startLight(content,ic):d?()=>{content.innerHTML=present(d)}:null;
 if(!start){
  if(modal.open){
   modal.close();content.replaceChildren();if(lastOpener?.isConnected&&page!=='free')lastOpener.focus({preventScroll:true});
   lastOpener=null;
  }
  return
 }
 modal.dataset.page=page;start();
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;one('.close').focus({preventScroll:true});
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 let a=e.target.closest('a[href^="#"]'); if(!a||!a.hash||a.hash==='#top')return;
 if(a.hash==='#free'){
  if(modal.open){e.preventDefault();history.replaceState(null,'','#free');route();one('#free').scrollIntoView()}
  return
 }
 e.preventDefault();history.pushState({ovo:true},'',a.hash);route();
});
one('.close').onclick=dismiss;
modal.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
modal.addEventListener('click',async e=>{
 if(e.target===modal)dismiss();
 let b=e.target.closest('.copy');if(!b)return;
 const code=b.previousElementSibling;
 try{await navigator.clipboard.writeText(code.textContent);b.textContent='已复制'}
 catch{const r=document.createRange();r.selectNodeContents(code);const s=window.getSelection();s.removeAllRanges();s.addRange(r);b.textContent='已选中，请手动复制'}
});
window.addEventListener('popstate',route);
filter();route();

