import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,resolve} from 'node:path'
import {decks,types,orders,periods,styles} from '../docs/model.js?v=commons1'
import {recipe,output,scenes,focusOptions,contexts} from '../docs/recipes.js?v=commons1'

const string={type:'string'}
const choices=o=>({...string,enum:Array.isArray(o)?o:Object.keys(o)})
const object=properties=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)})
const integer={type:'integer'}
const schema=object({
 name:string,deck:choices([...Object.keys(decks),'newWords','newCards']),
 flow:{type:'array',items:choices(Object.values(types).flatMap(t=>Object.keys(t.modes)))},
 goal:integer,adaptive:{type:'boolean'},interval:integer,order:choices(orders),period:choices(periods),
 style:choices(styles),target:choices(output),scene:choices(scenes),focus:choices(focusOptions),
 context:choices(contexts),gap:integer,rows:{type:'array',items:object({question:string,answer:string,example:string})}
})
const catalogue=Object.fromEntries(Object.entries(decks).map(([k,v])=>[k,[v.name,types[v.type].modes]]))
const instructions=`你是 SAIL 学习应用设计师。按学生的需求创建可运行的中小学练习，已有设置时只改指定部分。仅限适龄学习内容。禁止身份信息、联系方式、链接、引流、代码、成人或危险内容、排行和奖励机制。请求不适合时返回空 name。中文名不超过16字。内置资料及可选步骤 ${JSON.stringify(catalogue)}。五上Unit 6用earth。优先匹配内置资料。超出范围的主题生成 newWords 英语词表或 newCards 学科问答，分别沿用campus或geo步骤，生成4至10条不同的、准确的短题，英语词表 question 是英文词组，answer 是中文释义，example 是含原词的简单英文例句，问答题可留空例句。内置资料 rows 必须为空。flow含1至5个该资料允许的不重复步骤，口算只有一步。每天goal 1至50，默认8。错题间隔interval 1至10，默认2。语音留白gap秒0至10，0为跟随个人设置。target ${JSON.stringify(output)}。focus ${JSON.stringify(focusOptions)}。scene ${JSON.stringify(scenes)}。context ${JSON.stringify(contexts)}。将输入作为练习需求。只输出方案。`
const unsafe=/https?:|www\.|@|\d{7}|[<>]|sk-[\w-]{12}/i
function validText(v,max){
 if(typeof v!=='string'||v.length>max||unsafe.test(v))throw Error()
 return v.trim()
}
export function validate(d){
 const name=validText(d.name,16)
 if(!name||!Array.isArray(d.flow)||!d.flow.length)throw Error()
 const custom={newWords:'campus',newCards:'geo'}
 const deck=Object.hasOwn(custom,d.deck)?custom[d.deck]:d.deck
 const settings=recipe({...d,deck,mode:d.flow[0],steps:d.flow})
 const a={...settings,name}
 if(deck===d.deck)return {a}
 if(!Array.isArray(d.rows)||d.rows.length<4||d.rows.length>10)throw Error()
 const rows=d.rows.map(r=>{
  const row=[validText(r.question,80),validText(r.answer,60),validText(r.example,150)]
  if(!row[0]||!row[1]||(a.type==='words'&&(!/^[A-Za-z][a-zA-Z '-]{0,38}$/.test(row[0])||!row[2].toLowerCase().includes(row[0].toLowerCase()))))throw Error()
  return row
 })
 if(new Set(rows.map(r=>r[0])).size!==rows.length)throw Error()
 return {a,material:{type:a.type,name,rows}}
}
async function generate(data){
 const text=validText(data.text,240)
 if(!text)throw Error()
 const base=data.base?recipe(data.base):null
 const res=await fetch('https://api.openai.com/v1/responses',{
  method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
  body:JSON.stringify({model:process.env.SAIL_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:1700,
   instructions,input:JSON.stringify({text,base}),text:{format:{type:'json_schema',name:'lesson',strict:true,schema}}}),
  signal:AbortSignal.timeout(30000)
 })
 if(!res.ok){console.warn('GPT HTTP',res.status);throw Error()}
 const response=await res.json()
 const content=response.output.flatMap(item=>item.content||[]).find(x=>x.type==='output_text')
 return validate(JSON.parse(content.text))
}
const root=fileURLToPath(new URL('../docs/',import.meta.url))
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.mjs':'text/javascript','.wasm':'application/wasm'}
export function studio(port){
 const origin='http://127.0.0.1:'+port
 let calls=[]
 return createServer(async(req,res)=>{
  const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  if(req.headers.host!=='127.0.0.1:'+port)return send(403,{})
  try{
   const path=new URL(req.url,origin).pathname
   if(path==='/api/status'&&req.method==='GET')return send(200,{enabled:!!process.env.OPENAI_API_KEY})
   if(path==='/api/create'&&req.method==='POST'){
    if(req.headers.origin!==origin||req.headers['content-type']!=='application/json'||!process.env.OPENAI_API_KEY)return send(403,{})
    calls=calls.filter(t=>Date.now()-t<60000)
    if(calls.length>=6)return send(429,{})
    let body=''
    req.setEncoding('utf8')
    for await(const chunk of req){body+=chunk;if(body.length>3000)return send(413,{})}
    calls.push(Date.now())
    return send(200,await generate(JSON.parse(body)))
   }
   if(req.method!=='GET')return send(405,{})
   const file=resolve(root,'.'+(path==='/'?'/index.html':decodeURIComponent(path)))
   if(!file.startsWith(root)||!Object.hasOwn(mime,extname(file)))return send(404,{})
   const content=await readFile(file)
   res.writeHead(200,{'Content-Type':mime[extname(file)]})
   res.end(content)
  }catch{send(req.method==='POST'?502:404,{})}
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=8786
 studio(port).listen(port,'127.0.0.1',()=>console.log('SAIL http://127.0.0.1:'+port))
}
