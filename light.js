'use strict';
// Each puzzle starts as a spanning tree. Rotation preserves the number of wire
// ends, so reaching every tile also implies that there are no loose wires.
const stages=[3,3,4,4,5,6];
const turn=m=>(m<<1&15)|(m>>3);
function neighbors(i,n){
 const x=i%n,y=Math.floor(i/n);
 return [[1,i-n,y>0],[2,i+1,x<n-1],[4,i+n,y<n-1],[8,i-1,x>0]].filter(v=>v[2]);
}
function powered(cells,n){
 let on=new Set([0]);
 for(let i of on){
  for(let [dir,j] of neighbors(i,n)){
   if((cells[i]&dir)&&(cells[j]&turn(turn(dir))))on.add(j)
  }
 }
 return on
}
function puzzle(k){
 let n=stages[k],size=n*n,seed=317*(k+7);
 const rnd=m=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*m/4294967296)};
 const solved=Array(size).fill(0),seen=new Set([0]),stack=[0];
 while(stack.length){
  let node=stack[stack.length-1],next=neighbors(node,n).filter(v=>!seen.has(v[1]));
  if(!next.length){stack.pop();continue}
  let [dir,j]=next[rnd(next.length)];solved[node]|=dir;solved[j]|=turn(turn(dir));
  stack.push(j);seen.add(j)
 }
 let start=solved.map(m=>{let r=rnd(4);while(r--)m=turn(m);return m});
 if(powered(start,n).size===size)start[0]=turn(start[0]);
 return {start,solved,n};
}
let current=0,saves=[];
function startLight(el,ic){
 const getBest=k=>{try{return Number(localStorage.getItem('ovo.light.v1.'+k))||null}catch{return null}};
 const putBest=(k,s)=>{try{localStorage.setItem('ovo.light.v1.'+k,String(s))}catch{}};
 el.innerHTML='<h2 id="modal-title">点亮灯塔</h2><p class="minor">点一下，线路就顺时针转 90°。从左上角的电源出发，把所有格子接通，右下角的灯塔就会亮起。</p><div class="levelbar" role="group" aria-label="选择关卡">'+stages.map((_,i)=>'<button aria-label="第 '+(i+1)+' 关">'+(i+1)+'</button>').join('')+'</div><div class="board" role="group" aria-label="接线棋盘"></div><div class="glow-info" role="status"></div><div class="game-tools"><button class="quiet" id="redo">'+ic('reset')+'重来</button><button class="quiet" id="hint">提示一步</button><button class="btn" id="next">下一关</button></div>';
 const board=el.querySelector('.board'),buttons=Array.from(el.querySelectorAll('.levelbar button')),next=el.querySelector('#next'),hint=el.querySelector('#hint');
 const moves=['上','右','下','左'];
 let game,state;
 function load(k){
  current=k;game=puzzle(k);const n=game.n;
  state=saves[k]??={cells:game.start.slice(),steps:0};
  board.className='board level'+n;
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
  board.innerHTML=state.cells.map((_,i)=>'<button type="button" data-i="'+i+'"></button>').join('');
  draw()
 }
 function draw(){
  let {cells,steps}=state,n=game.n;
  const on=powered(cells,n),win=on.size===cells.length;
  board.classList.toggle('win',win);
  Array.from(board.children).forEach((b,i)=>{
   const d=cells[i],poweredOn=on.has(i),last=i===cells.length-1;
   let paths=['V0','H64','V64','H0'].filter((_,j)=>d&(1<<j)).map(seg=>'M32 32'+seg).join(' ');
   b.className=poweredOn?'on':'';
   let middle='<circle cx="32" cy="32" r="7" fill="currentColor"/>';
   if(!i)middle='<circle cx="32" cy="32" r="16" fill="#fff0a4" stroke="#fdc954" stroke-width="3"/><path d="M34 18 22 34h8l-1 12 13-17h-9z" fill="#925014"/>';
   if(last)middle='<path fill="#fff4dd" d="M25 29h14l4 23H21z"/><path fill="#ff6657" d="M17 24 32 10l15 14zM24 36h16l1 7H23z"/><rect x="24" y="23" width="16" height="9" fill="'+(win?'#ffdc5d':'#455675')+'"/><path d="M18 52h28" stroke="#fff4dd" stroke-width="3"/>';
   b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path stroke="currentColor" stroke-width="6" fill="none" d="'+paths+'"/>'+middle+'</svg>';
   b.setAttribute('aria-label',(Math.floor(i/n)+1)+'行'+(i%n+1)+'列'+(i===0?' 电源':last?' 灯塔':'')+'，'+moves.filter((_,j)=>d&(1<<j)).join('、')+'，'+(poweredOn?'已接通':'未接通'));
   b.setAttribute('aria-disabled',String(win||d===15));
  });
  let best=getBest(current); if(win&&(!best||steps<best)){best=steps;putBest(current,best)}
  el.querySelector('.glow-info').innerHTML='<strong>'+(win?'灯塔亮了！':'已接通 '+on.size+' / '+cells.length)+'</strong><span>'+steps+' 步'+(best?' · 最佳 '+best+' 步':'')+'</span>';
  hint.disabled=win;next.disabled=!win;next.innerHTML=(current===stages.length-1?'回到第 1 关':'下一关')+ic('arrow');
 }
 function rotate(i){
  if(board.classList.contains('win')||state.cells[i]===15)return;
  state.cells[i]=turn(state.cells[i]);state.steps++;draw()
 }
 board.onclick=e=>{let b=e.target.closest('button');if(b)rotate(+b.dataset.i)};
 board.onkeydown=e=>{
  const b=e.target.closest('button');if(!b)return;
  let dir={ArrowUp:1,ArrowRight:2,ArrowDown:4,ArrowLeft:8}[e.key];
  if(dir){e.preventDefault();const j=neighbors(+b.dataset.i,game.n).find(v=>v[0]===dir);if(j)board.children[j[1]].focus()}
 };
 buttons.forEach((b,i)=>b.onclick=()=>load(i));
 el.querySelector('#redo').onclick=()=>{saves[current]=null;load(current)};
 hint.onclick=()=>{const i=game.solved.findIndex((v,j)=>state.cells[j]!==v);if(i>=0){rotate(i);board.children[i].classList.add('blink')}};
 next.onclick=()=>{let k=(current+1)%stages.length;if(!k)saves=[]; load(k);buttons[k].focus()};
 load(current)
}
