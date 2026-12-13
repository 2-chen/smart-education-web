import {btn,ib,icon,select,esc} from './ui.js'
export function settings(p){
 const current=p.audio||{}
 return `<form id="listeningPrefs"><div class="fields"><label>朗读速度<select name="pace">${select({'0.75':'慢速',1:'标准',1.2:'稍快'},String(p.pace))}</select></label>
 <label>跟读时长<select name="gap">${select({2:'2 秒',4:'4 秒',6:'6 秒',8:'8 秒'},String(current.gap||4))}</select></label></div>
 <div class="fields"><label>连续播放<select name="total">${select({1:'只听一题',3:'3 题',5:'5 题',10:'10 题'},String(current.total||5))}</select></label>
 <label>题目重复<select name="repeat">${select({1:'1 次',2:'2 次',3:'3 次'},String(current.repeat||1))}</select></label></div>
 <label class="checkbox"><input type="checkbox" name="blind" ${current.blind?'checked':''}>先听声音，播完再显示文字</label>
 <p>按空格播放或暂停，用左右方向键切题。黑屏听练时也可以轻触控制。</p>
 <div class="actions"><button class="primary">保存听练设置</button></div></form>`
}
export function darkView(playing,quiet=false,remaining=''){
 return `<div class="blackout"><div class="night"><small>${quiet?'安静陪学':'黑屏听练'}</small>
 ${quiet?`<div id="clock">${remaining}</div>`:''}
 <div class="transport">${quiet?'':ib('prev','skip-back','上一题')}${ib(quiet?'focus':'play',playing?'pause':'play',playing?'暂停':'播放','primary')}${quiet?'':ib('forward','skip-forward','下一题')}</div>
 ${btn('bright',icon('sun',18)+'返回亮屏','text')}</div></div>`
}
export function audioActions(){
 return `<div class="listenActions">${btn('listenOptions',icon('settings-2',16)+'设置','text')}${btn('record',icon('mic',16)+'跟读回听','text')}${btn('dark',icon('moon',16)+'黑屏听练','text')}</div>`
}
// One disposable recording per modal. No retained blob, network request or transcription.
let discard,version=0
export function disposeRecording(){
 version++
 discard?.()
 discard=null
}
export function recordModal(row,modal,read){
 disposeRecording()
 const token=version
 modal('跟读回听',`<section class="voice"><h2>${esc(row[0])}</h2><p>${esc(row[1])}</p>
 ${btn('original',icon('volume-2')+'听原音','soft')}
 <div id="recState" role="status">点开始后才会申请麦克风权限。最多录 12 秒，录音只在当前窗口回放，关闭后清除。</div>
 <audio id="recording" controls hidden></audio><div class="grades">
 ${btn('recButton',icon('mic')+'开始录音','primary')}${btn('close','结束跟读','text')}</div></section>`)
 const q=s=>document.querySelector(s)
 const button=q('[data-act="recButton"]'),source=q('[data-act="original"]'),player=q('#recording'),msg=q('#recState')
 let track,recorder,blobURL,interval
 function release(){
  clearInterval(interval)
  if(recorder?.state==='recording')recorder.stop()
  track?.getTracks().forEach(t=>t.stop())
 }
 function clear(){
  player.pause();player.removeAttribute('src');player.hidden=true
  if(blobURL)URL.revokeObjectURL(blobURL)
 }
 discard=()=>{release();clear();window.speechSynthesis?.cancel()}
 source.onclick=()=>{player.pause();read()}
 button.onclick=async()=>{
  if(recorder?.state==='recording'){release();return}
  clear()
  window.speechSynthesis?.cancel()
  button.disabled=true;source.disabled=true
  try{
   msg.textContent='等待麦克风授权…'
   track=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(token!==version||!button.isConnected){release();return}
   const chunks=[]
   recorder=new MediaRecorder(track)
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onstop=()=>{
    if(token!==version||!button.isConnected)return
    source.disabled=false
    if(chunks.length){
     blobURL=URL.createObjectURL(new Blob(chunks,{type:recorder.mimeType}))
     player.src=blobURL;player.hidden=false
     msg.textContent='录音已停止。点播放听自己的声音，再对照原音。'
    }else msg.textContent='没有录到声音，请重试。'
    button.innerHTML=icon('mic')+'重新录音'
   }
   recorder.start()
   let sec=12
   msg.textContent='正在录音 · 还剩 12 秒'
   interval=setInterval(()=>{sec--;msg.textContent='正在录音 · 还剩 '+sec+' 秒';if(sec<=0)release()},1000)
   button.innerHTML=icon('circle-stop')+'停止录音'
  }catch{release();msg.textContent='麦克风不可用，仍可以听原音并跟读。';source.disabled=false}
  finally{button.disabled=false}
 }
 document.addEventListener('visibilitychange',function hidden(){
  if(document.hidden){release();player.pause()}
 },{once:true})
}
