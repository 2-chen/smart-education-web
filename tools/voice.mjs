import WebSocket from 'ws'
import {HttpsProxyAgent} from 'https-proxy-agent'
export function wave(pcm){
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8)
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(24000,24);h.writeUInt32LE(48000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40)
 return Buffer.concat([h,pcm])
}
export async function readVoice(text,voice='marin'){
 const proxy=process.env.HTTPS_PROXY
 const direction=voice==='marin'?'轻柔、温暖、明亮，心平气和，像在身边陪读的姐姐':voice==='cedar'?'年轻温润的男声，语气平和笃定，像一个耐心的大哥哥':'轻快活泼，有好奇心，像邀请好朋友一起探险'
 return new Promise((resolve,reject)=>{
 const ws=new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1',{agent:proxy?new HttpsProxyAgent(proxy):undefined,headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY}})
 const chunks=[]
 let reply=''
 const timer=setTimeout(()=>fail(Error('timeout')),35000)
 function fail(e){clearTimeout(timer);reject(e);ws.terminate()}
 const send=data=>ws.send(JSON.stringify(data))
 ws.on('error',fail)
 ws.on('close',()=>{clearTimeout(timer);reject(Error('closed'))})
 ws.on('message',raw=>{
  const x=JSON.parse(raw)
  if(x.type==='error')return fail(Error(x.error.message))
  if(x.type==='session.created'){
   send({type:'session.update',session:{type:'realtime',output_modalities:['audio'],audio:{output:{voice}},instructions:'你是双语配音演员。只朗读用户给出的台词一次，逐字朗读。禁止回应、解释、翻译、添加台词、音乐和拟声。中文用自然流畅的标准普通话，英文用清晰地道的美式英语。语速舒缓，留出自然呼吸，亲切有真实感，避免夸张或播音腔。声音风格：'+direction}})
  }
  if(x.type==='session.updated'){
   send({type:'conversation.item.create',item:{type:'message',role:'user',content:[{type:'input_text',text:'请原样朗读下面的台词，只输出台词本身：\n'+text}]}})
   send({type:'response.create',response:{max_output_tokens:640}})
  }
  if(x.type==='response.output_audio.delta')chunks.push(Buffer.from(x.delta,'base64'))
  if(x.type==='response.output_audio_transcript.delta')reply+=x.delta
  if(x.type==='response.done'){
   if(x.response.status!=='completed'||!chunks.length)return fail(Error(JSON.stringify(x.response.status_details)))
   clearTimeout(timer)
   resolve({audio:wave(Buffer.concat(chunks)),reply});ws.close()
  }
 })
 })
}

// Only the published word bank is eligible for remote speech. No personal text.
import {decks} from '../docs/model.js?v=school2'
import {voices} from '../docs/voice-bank.js'
const lines=new Set(Object.values(decks).filter(d=>d.type==='words').flatMap(d=>d.rows.flat()).filter(Boolean))
export const normalizeLine=text=>text.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/gi,'')
export function voiceService(){
 const cache=new Map()
 let requests=[]
 return async function voice({text,voice}){
  if(!Object.hasOwn(voices,voice)||voice==='system'||!lines.has(text))throw Error('invalid clip')
  const id=voice+'|'+text
  if(cache.has(id))return cache.get(id)
  requests=requests.filter(t=>Date.now()-t<60000)
  if(requests.length>=24)throw Error('busy')
  requests.push(Date.now())
  const pending=readVoice(text,voice).then(({audio,reply})=>{
   if(normalizeLine(text)!==normalizeLine(reply)||audio.length>750000)throw Error('unexpected reading')
   return audio
  })
  cache.set(id,pending)
  if(cache.size>90)cache.delete(cache.keys().next().value)
  try{return await pending}catch(e){cache.delete(id);throw e}
 }
}
