import {clips,voices} from './voice-bank.js'
import {btn,icon,esc} from './ui.js'
import {decks} from './model.js?v=school2'
const common=new Map(Object.entries(clips).map(([k,v])=>[v,k]))
const bank=new Set(Object.values(decks).filter(d=>d.type==='words').flatMap(d=>d.rows.flat()).filter(Boolean))
export function voicePanel(p,connected){
 return `<form id="voicePanel"><p>先试听，再选一个你喜欢的声音。前三种是 AI 配音。</p>
 ${Object.entries(voices).map(([key,label])=>`<div class="voicePick"><label><input type="radio" name="voice" value="${key}" ${key===(p.voice||'marin')?'checked':''}>${label}</label>
 ${btn('audition:'+key,icon('volume-2',16)+'试听','soft')}</div>`).join('')}
 <div class="voiceSample">${btn('voiceDemo',icon('headphones',17)+'试听双语跟读','text')}${btn('mute','停止','text')}</div>
 ${connected?`<label class="checkbox"><input type="checkbox" name="cloud" ${p.cloud?'checked':''}>用在线配音朗读内置英语词表</label><small>只向 OpenAI 发送内置单词、释义和例句，会产生 API 费用。个人资料和录音留在本机。</small>`:'<small>陪学提示和试听有 AI 配音，未收录的练习内容用设备语音朗读。</small>'}
 <div class="actions">${btn('close','取消','text')}<button class="primary">保存声音</button></div></form>`
}

export function narrator(getPerson,notice,reset){
 const synth=window.speechSynthesis
 let epoch=0,abort,timer,current
 const player=new Audio()
 const cache=new Map()
 const stop=()=>{
  epoch++
  clearTimeout(timer);abort?.abort()
  player.onended=player.onerror=null;player.pause()
  if(current){URL.revokeObjectURL(current);current=null}
  if(synth?.speaking||synth?.pending)synth.cancel()
 }
 function speak(lines,onEnd,choice){
  stop()
  const tag=epoch,p=getPerson(),voice=choice||p.voice||'marin'
  abort=new AbortController()
  const playFile=(src,next,fallback)=>{
   if(epoch!==tag)return
   let ended=false
   const finish=fn=>()=>{
    if(ended||epoch!==tag)return
    ended=true
    if(current){URL.revokeObjectURL(current);current=null}
    fn()
   }
   player.onended=finish(next);player.onerror=finish(fallback)
   player.src=src;player.playbackRate=Number(p.pace)||1
   player.play().catch(finish(fallback))
  }
  const fail=()=>{if(epoch!==tag)return;stop();reset();notice('设备没有可用的本地声音，请检查中英文语音包。')}
  const step=async()=>{
   if(epoch!==tag)return
   const word=lines.shift()
   if(word===undefined){onEnd?.();return}
   if(typeof word==='number'){timer=setTimeout(step,word);return}
   const native=()=>{
    if(tag!==epoch)return
    if(!synth)return fail()
    const u=new SpeechSynthesisUtterance(word.replaceAll('×','乘').replaceAll('÷','除以').replaceAll('−','减').replaceAll('+','加'))
    u.lang=/[a-z]/i.test(word)&&!/[\u4e00-\u9fff]/.test(word)?'en-US':'zh-CN'
    const local=synth.getVoices().filter(v=>v.localService&&v.lang.startsWith(u.lang.slice(0,2)))
    const v=local.find(v=>v.lang.replace('_','-')===u.lang)||local[0]
    if(!v&&!bank.has(word)&&!common.has(word))return fail()
    if(v)u.voice=v
    u.rate=0.9*(Number(p.pace)||1);u.onend=step;u.onerror=fail;synth.speak(u)
   }
   if(voice==='system'||!Object.hasOwn(voices,voice))return native()
   if(common.has(word))return playFile('voices/'+voice+'-'+common.get(word)+'.m4a',step,native)
   if(p.cloud&&bank.has(word)&&location.origin==='http://127.0.0.1:8786'){
    try{
     const id=voice+'|'+word
     if(!cache.has(id)){
      const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({voice,text:word}),signal:AbortSignal.any([abort.signal,AbortSignal.timeout(15000)])})
      if(!res.ok)throw Error()
      cache.set(id,await res.blob())
      if(cache.size>45)cache.delete(cache.keys().next().value)
     }
     if(tag!==epoch)return
     current=URL.createObjectURL(cache.get(id))
     return playFile(current,step,native)
    }catch{if(tag!==epoch)return;notice('配音暂时不可用，这次用设备声音。')}
   }
   native()
  }
  step()
 }
 return {speak,stop}
}
