import {phonicsHint} from '../docs/phonics.js'
import {magnitudeHint,diagnoseMagnitude} from '../docs/number-sense.js'
// Only the local administrator can opt into a local Ollama model. Prompts
// consist exclusively of built-in cards; never interpolate watch input.
const endpoint='http://127.0.0.1:11434/api/'
const model='qwen2.5:1.5b'
export function tutor(send=fetch){
 let enabled=false,pending=null
 const cache=new Map()
 async function enable(value){
  enabled=false
  pending?.abort()
  cache.clear()
  if(!value)return false
  try{
   const res=await send(endpoint+'tags',{redirect:'error',signal:AbortSignal.timeout(3000)})
   enabled=res.ok&&(await res.json()).models.some(m=>m.name===model)
  }catch{enabled=false}
  return enabled
 }
 function ask([q,answer],example,wrongAnswer=''){
  if(!enabled)return ''
  const key=JSON.stringify([q,answer,example,wrongAnswer])
  if(cache.has(key))return cache.get(key)
  if(pending)return '小帆正在忙，请稍后再试。'
  const task=new AbortController()
  pending=task
  cache.set(key,'')
  const phonics=/[a-zA-Z]{3,}/.test(q)?phonicsHint(q):''
  const mathSense=!phonics?magnitudeHint(q):''
  const wrongSense=wrongAnswer?diagnoseMagnitude(q,answer,wrongAnswer):''
  const guidance=example
   ?'用一个日常例子说明。'
   :wrongAnswer
    ?'学生刚才错选了「'+wrongAnswer+'」。'+(wrongSense?'结合「'+wrongSense+'」，':'')+'不要直接批评或只给结论，用一句温柔的反问或对比点破误区，引导孩子自己想通。'
    :(phonics?'参考「'+phonics+'」，用简单的话解释记忆思路，先给线索。':mathSense?'结合「'+mathSense+'」，用简单的话解释思路，先给线索。':'用简单的话解释思路，先给线索。')
  const prompt='你是小学老师。题目「'+q+'」，标准答案「'+answer+'」。'+guidance+
   '用简体中文，少于50个字。只输出讲解，不使用标题、表情或网址。'
  // Do not hold up the watch heartbeat, pause checks or answer submissions.
  send(endpoint+'generate',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
   signal:AbortSignal.any([task.signal,AbortSignal.timeout(30000)]),
   body:JSON.stringify({model,prompt,stream:false,options:{num_predict:96,temperature:0.25}})})
   .then(async res=>{
    if(!res.ok)throw Error()
    const value=(await res.json()).response
    if(typeof value!=='string')throw Error()
    const text=value.replace(/\s+/g,' ').trim()
    if(!text||/https?:|www\./i.test(text))throw Error()
    if(!task.signal.aborted)cache.set(key,text.length>64?text.slice(0,62)+'…':text)
   }).catch(()=>{
    if(!task.signal.aborted){
     cache.set(key,'电脑模型暂时不可用，请返回看分步提示。')
     setTimeout(()=>cache.delete(key),10000).unref()
    }
   }).finally(()=>{if(pending===task)pending=null})
  return ''
 }
 return {enable,ask,get enabled(){return enabled}}
}
