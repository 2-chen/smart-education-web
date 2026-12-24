import {Chess} from './vendor/chess.js'
import {btn,esc,icon} from './ui.js'
import {daily,timeLeft,clock,redeem,pointsState,redeemPoints,pointsPerReward,rewardMinutes,streakState,buyFreeze,freezeCost,maxFreezes} from './reward.js?v=school2'
import {today} from './model.js?v=school2'
import {nickname} from './recipes.js?v=school2'

const puzzles=[
 [[1,2,3,4],[2,3,4,6],[2,4,6,8]],
 [[2,3,5,7],[2,3,3,7],[3,4,5,6]],
 [[3,3,8,8],[1,4,5,6],[1,3,4,6]]
]
export function challenge(n,day=today()){
 return puzzles[n%3][Number(day.replaceAll('-',''))%3]
}
const sign=['+','−','×','÷']
export function combine(a,b,i){
 if(i===3&&b.n===0)return null
 const n=[a.n*b.d+b.n*a.d,a.n*b.d-b.n*a.d,a.n*b.n,a.n*b.d][i]
 const d=i===3?a.d*b.n:a.d*b.d
 const gcd=(x,y)=>y?gcd(y,x%y):Math.abs(x)
 const f=gcd(n,d)*Math.sign(d)
 return {n:n/f,d:d/f,text:'('+a.text+' '+sign[i]+' '+b.text+')'}
}
const pieces={k:'♚',q:'♛',b:'♝',n:'♞',r:'♜',p:'♟'},labels={k:'王',q:'后',b:'象',n:'马',r:'车',p:'兵'}
const values={p:1,n:3,b:3,r:5,q:9,k:100}
function reply(chess){
 const options=chess.moves({verbose:true}).map(m=>{
  const gain=values[m.captured]||0
  chess.move(m)
  const cost=chess.isAttacked(m.to,'w')?values[m.piece]:0
  chess.undo()
  return {m,score:(m.san.endsWith('#')?1000:0)+gain+(m.promotion?8:0)-cost*.65+(m.san.includes('+')?.35:0)+(/[c-f][45]/.test(m.to)?.4:0)+Math.random()*.8}
 })
 return options.sort((a,b)=>b.score-a.score)[0]?.m
}
export function games({person,people,save,render,modal,toast,onRedeemPoints,onBuyFreeze}){
 let active='',rank='solved',running=false,last,interval,computer,chess,selected='',promote=null
 let nums=[],stack=[],index=-1,op=-1,solution=false,notice=''
 const time=()=>timeLeft(person())
 const stats=()=>daily(person())
 const now=()=>performance.now()
 function pause(){
  if(running)tick()
  clearInterval(interval);clearTimeout(computer);running=false
 }
 function exit(){pause();active='';selected='';promote=null}
 function tick(){
  if(!running)return
  const sec=Math.floor((now()-last)/1000)
  if(sec<1)return
  last+=sec*1000
  const d=stats()
  d.used+=Math.min(time(),sec)
  save()
  const el=document.querySelector('#remaining')
  if(el)el.textContent=clock(time())
  if(!time()){running=false;clearInterval(interval);clearTimeout(computer);render()}
 }
 function resume(){
  if(!time())return
  last=now();running=true;interval=setInterval(tick,250)
  if(active==='chess'&&chess.turn()==='b')respond()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){pause();render()}})
 window.addEventListener('pagehide',exit)
 function resetNums(){
  const d=stats()
  nums=challenge(d.solved).map(n=>({n,d:1,text:String(n)}))
  index=op=-1;stack=[];solution=false;notice=''
 }
 function showChess(){
  const gameOver=chess.isGameOver()
  const legal=selected?chess.moves({square:selected,verbose:true}).map(m=>m.to):[]
  const moves=chess.history({verbose:true}),lastMove=moves.at(-1)
  const board=chess.board().flat().map((item,i)=>{
   const square='abcdefgh'[i%8]+String(8-Math.floor(i/8))
   const cls=[(i+Math.floor(i/8))%2?'shade':'',selected===square?'picked':'',legal.includes(square)?'valid':'',[lastMove?.from,lastMove?.to].includes(square)?'recent':''].join(' ')
   return btn('game-square:'+square,item?'<span class="piece '+item.color+'">'+pieces[item.type]+'︎</span>':'',cls,'aria-label="'+square+(item?(item.color==='w'?' 白':' 黑')+labels[item.type]:'')+'"')
  }).join('')
  const message=gameOver?(chess.isDraw()?'和棋':chess.turn()==='b'?'将死黑王，白方胜':'黑方胜'):chess.turn()==='b'?'电脑思考中…':chess.inCheck()?'白王被将军，先解围':'你执白棋，轮到你了'
  return `<div class="chessLayout"><div class="board">${board}</div><div>
  <h2 aria-live="polite">${message}</h2>
  <p>点选棋子，再点标出的落点。双方轮流走，困住对方的王并使它无法解除将军即可获胜。</p>
  ${promote?`<div class="row">升变为 ${['q','n','r','b'].map(k=>btn('game-promote:'+k,labels[k],'soft')).join('')}</div>`:''}
  <div class="moves">${moves.slice(-8).map(m=>'<span>'+(m.color==='w'?'白':'黑')+' '+labels[m.piece]+' '+m.from+' → '+m.to+'</span>').join('')||'白方先行。可以试试把王前的兵向前走两格。'}</div>
  <div class="actions">${btn('game-help','走法说明','text')}${btn('game-new',gameOver?'再下一局':'重新开局','soft')}</div></div></div>`
 }
 function showNumbers(){
  const d=stats()
  if(d.solved>=3)return '<h2>今天的三道题都解开了</h2><p>可以给家人讲讲你是怎么凑出 24 的。</p>'
  return `<div class="numbersGame"><h2>用四个数算出 24</h2><p>第 ${d.solved+1} / 3 题 · 依次点一个数、运算符和另一个数。每个数只能用一次。</p>
   <div class="numTiles">${nums.map((a,i)=>btn('game-num:'+i,a.d===1?String(a.n):a.n+'/'+a.d,i===index?'selected':'')).join('')}</div>
   <div class="opTiles">${sign.map((s,i)=>btn('game-op:'+i,s,i===op?'selected':'')).join('')}</div>
   <p class="formula">${nums.filter(n=>n.text.includes('(')).map(n=>n.text).join('　')||'先挑两个数试试'}</p>
   <div aria-live="polite">${notice}</div>
   <div class="actions">${btn('game-undo','撤销一步','text')}${btn('game-reset','重新算','soft')}${solution?btn('game-next',d.solved===2?'完成':'下一题','primary'):''}</div></div>`
 }
 function leaderboard(){
  const board=people().map(p=>({p,score:daily(p)[rank]})).filter(x=>x.score!=null&&(rank!=='solved'||x.score>0)).sort((a,b)=>b.score-a.score)
  return `<section class="panel leaders"><div class="title"><h2>${icon('trophy')} 今日益智榜</h2><div class="tabs">${btn('game-rank:solved','24 点',rank==='solved'?'soft':'')}${btn('game-rank:chessBest','国际象棋',rank==='chessBest'?'soft':'')}</div></div>
   <p>本机学习空间 · ${rank==='solved'?'每天三题，按独立解出的题数排名。':'只取最佳单局成绩，胜 3 分、和 1 分、负 0 分。'} 同分并列。</p>
   ${board.map(({p,score})=>`<div class="row"><b>${1+board.findIndex(x=>x.score===score)}</b><span class="grow">${p===person()?'我':nickname(p.author)}</span>${score}${rank==='solved'?' 题':' 分'}</div>`).join('')||'<small>今天还没有比赛结果。</small>'}</section>`
 }
 function view(){
  const d=stats(),finished=active==='chess'?chess.isGameOver():d.solved>=3
  const title=active==='chess'?'国际象棋':active?'24 点':'益智乐园'
  const header=`<div class="title playHead"><h1>${title}</h1><span>${icon('timer')} 今日剩余 <b id="remaining">${clock(time())}</b></span></div>`
  if(active)return header+`<section class="panel playArea">${!running&&!finished?`<h2>${time()?'已暂停':'今天的益智时间用完了'}</h2><p>先休息一下，学习应用仍然可以使用。</p>${time()?btn('game-resume','继续','primary'):''}`:active==='chess'?showChess():showNumbers()}
   <div class="title gameFoot">${btn('game-back',icon('arrow-left',16)+'返回乐园','text')}${running?btn('game-pause','暂停','soft'):''}</div></section>`
  const pts=pointsState(person()).total,st=streakState(person())
  return header+`<div class="title playQuota"><small>每天 10 分钟 · 奖励 ${d.bonus/60} 分钟 · 航海积分 ${pts} 分 · 连续 ${st.days} 天（护航卡 ${st.freezes}/${maxFreezes}）</small><div class="bookButtons">${btn('game-points','用 '+pointsPerReward+' 积分换 '+rewardMinutes+' 分钟',pts>=pointsPerReward?'primary':'soft')}${st.freezes<maxFreezes?btn('game-freeze',freezeCost+' 积分换护航卡','soft'):''}${btn('game-reward','领取老师奖励','soft')}</div></div>
  <div class="cards playCards">${btn('game-start:chess',icon('chess-knight',76)+'<strong>国际象棋</strong><span>执白对弈 · 练习观察和推理</span><b>'+(person().chessMoves?.length?'回到棋局':'开始对弈')+' →</b>','chessTile')}
  ${btn('game-start:24','<i>24</i><strong>24 点</strong><span>四则运算 · 今天已解开 '+d.solved+' / 3 题</span><b>'+(d.solved>=3?'今日已完成':'试一试 →')+'</b>','sumTile')}</div>${leaderboard()}`
 }
 function moved(){
  const moves=chess.history()
  person().chessMoves=moves
  if(chess.isGameOver()){
   const d=stats()
   d.chessBest=Math.max(d.chessBest??0,chess.isDraw()?1:chess.turn()==='b'?3:0)
   pause()
  }
  save();render()
 }
 function respond(){
  computer=setTimeout(()=>{
   tick()
   if(!running||active!=='chess'||chess.isGameOver())return
   chess.move(reply(chess));moved()
  },460)
 }
 function move(m){
  selected='';promote=null
  chess.move(m);moved()
  if(!chess.isGameOver())respond()
 }
 function reward(code=''){
  const p=person()
  modal('领取老师奖励',`<p>告诉老师你的学习码 <b>${p.playCode}</b>。奖励限当天领取，累计最多 10 分钟。</p>
   <form id="reward"><label>老师签发的链接或奖励码<textarea name="token" required maxlength="600" rows="3">${esc(code)}</textarea></label><div class="actions"><button class="primary">确认领取</button></div></form>`)
 }
 async function claim(token){
  const p=person()
  try{
   const amount=await redeem(p,token)
   save()
   if(person()===p){document.querySelector('dialog').close();render();toast('已增加 '+amount+' 分钟')}
  }catch(error){toast(error.message)}
 }
 function action(k,id){
  tick()
  if(k==='reward')return reward()
  if(k==='points'){
   if(onRedeemPoints)return onRedeemPoints()
   try{const mins=redeemPoints(person());save();render();toast('已用 '+pointsPerReward+' 航海积分兑换 '+mins+' 分钟益智时长！')}
   catch(error){toast(error.message)}
   return
  }
  if(k==='freeze'){
   if(onBuyFreeze)return onBuyFreeze()
   try{const n=buyFreeze(person());save();render();toast('已兑换护航冻结卡（当前 '+n+' 张），偶有忙碌也能保住连胜。')}
   catch(error){toast(error.message)}
   return
  }
  if(k==='rank'){rank=id;render();return}
  if(k==='back'){exit();render();return}
  if(!time())return toast('今日益智时间已用完')
  if(k==='start'){
   active=id
   if(id==='chess'){
    promote=null;selected=''
    chess=new Chess()
    for(const san of person().chessMoves||[])chess.move(san)
    if(!chess.isGameOver())resume()
   }else{resetNums();if(stats().solved<3)resume()}
  }else if(k==='pause')pause()
  else if(k==='resume')resume()
  else if(k==='help'){
   pause();render()
   return modal('国际象棋走法','<p>王每次走一格。后可直走或斜走。车走直线，象走斜线。马走日字，可以跳过其他棋子。</p><p>兵向前走一格，第一步可走两格，斜向前吃子。走到对面底线时可以升变。点击棋子即可查看合法落点。</p>'+btn('close','知道了','primary'))
  }else if(k==='new'){
   pause();render()
   return modal('重新开局？','<p>本局进度会清除，已用时间不会重置。</p>'+btn('game-restart','确认重新开局','primary'))
  }else if(k==='restart'){document.querySelector('dialog').close();person().chessMoves=[];save();return action('start','chess')}
  else if(!running)return
  else if(k==='square'&&chess.turn()==='w'&&!promote){
   const choices=selected?chess.moves({square:selected,verbose:true}).filter(m=>m.to===id):[]
   if(choices.length>1)promote=choices
   else if(choices.length)return move(choices[0])
   else selected=chess.get(id)?.color==='w'&&selected!==id?id:''
  }else if(k==='promote'&&promote)return move(promote.find(m=>m.promotion===id))
  else if(k==='reset')resetNums()
  else if(k==='undo'){if(stack.length)nums=stack.pop();op=index=-1;notice='';solution=false}
  else if(k==='op'&&index!==-1)op=+id
  else if(k==='num'&&!solution){
   const n=+id
   if(index===n){index=op=-1}
   else if(index<0||op<0)index=n
   else{
    const next=combine(nums[index],nums[n],op)
    if(!next)return toast('除数不能是零')
    stack.push(nums);nums=[...nums.filter((_,i)=>i!==index&&i!==n),next]
    index=op=-1
    if(nums.length===1){
     solution=next.n===24*next.d
     notice=solution?'正好是 24！确认后记入今天的成绩。':'还差一点，可以撤销再试。'
    }
   }
  }else if(k==='next'&&solution){
   stats().solved++;save();resetNums()
   if(stats().solved>=3)pause()
  }
  render()
 }
 return {view,action,exit,claim,reward,pause,isPlaying:()=>!!active}
}
