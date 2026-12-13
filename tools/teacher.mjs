import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {randomBytes,sign} from 'node:crypto'
import {execFile} from 'node:child_process'
import {today} from '../docs/model.js?v=school2'

const key=readFileSync(new URL('../teacher-key.local',import.meta.url))
const path='/'+randomBytes(24).toString('hex')
const page=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="referrer" content="no-referrer">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>SAIL · 教师课堂</title>
<style>
body{background:linear-gradient(120deg,#fbeef4,#f4effd);min-height:100vh;margin:0;display:grid;place-items:center;font:16px/1.7 system-ui;color:#382440}
main{background:white;padding:32px;width:min(78vw,470px);border-radius:24px;box-shadow:0 20px 65px #71386715}
b{color:#98377d;letter-spacing:2px}h1{margin:5px 0}p{color:#6c6274;font-size:14px}
input,select,button,textarea{box-sizing:border-box;width:100%;font:inherit;border:1px solid #ddd0e6;border-radius:12px;padding:12px;margin:6px 0 16px}
button{background:#863880;color:white;border:0;cursor:pointer}textarea{font-size:13px;resize:none}
</style><main><details style="margin-bottom:20px"><summary style="cursor:pointer;color:#863880;font-weight:600">授权教学工作台</summary>
<p>请在自己正在使用的教学工作台打开“教师授权”，输入该页的 16 位核对码。授权可在 15 分钟内处理当前工作台的任务和作品。不要替别人签发。</p>
<input id="nonce" maxlength="16" placeholder="工作台核对码" aria-label="工作台核对码"><button type="button" id="permit">签发临时授权</button>
<textarea id="accessToken" aria-label="临时授权" readonly hidden></textarea><button type="button" id="copyAccess" hidden>复制授权</button></details><b>SAIL　教师工具</b><h1>奖励益智时间</h1>
<p>请学生打开「益智乐园 → 领取奖励」，核对学习码。奖励限今天领取，每人每天最多增加 10 分钟。</p>
<form><label>学生学习码<input required name="code" maxlength="8" pattern="[A-Fa-f0-9]{8}" autocomplete="off" placeholder="8 位学习码"></label>
<label>增加时长<select name="amount"><option value="3">3 分钟</option><option selected value="5">5 分钟</option><option value="10">10 分钟</option></select></label>
<button>签发奖励</button></form><section hidden><strong></strong><p>把奖励链接交给这名学生。在原学习空间打开，或把链接粘贴到「领取奖励」。</p><textarea readonly rows="4"></textarea><button id="copy">复制奖励链接</button></section></main>
<script>
const permit=document.querySelector('#permit'),out=document.querySelector('#accessToken'),copyAccess=document.querySelector('#copyAccess')
permit.onclick=async()=>{
 const nonce=document.querySelector('#nonce').value.trim()
 const r=await fetch(location.pathname+'/access',{method:'POST',body:nonce})
 if(!r.ok){out.hidden=copyAccess.hidden=true;return alert('请核对 16 位核对码。')}
 out.value=await r.text();out.hidden=copyAccess.hidden=false
}
copyAccess.onclick=async()=>{out.select();await navigator.clipboard.writeText(out.value)}
const form=document.querySelector('form'),result=document.querySelector('section'),box=document.querySelector('section textarea')
form.oninput=()=>result.hidden=true
form.onsubmit=async e=>{
 e.preventDefault()
 const body=new URLSearchParams(new FormData(form))
 const response=await fetch(location.pathname,{method:'POST',body})
 if(!response.ok)return alert('请检查学习码和时长')
 box.value=await response.text()
 document.querySelector('section strong').textContent='已为 '+body.get('code').toUpperCase()+' 签发 '+body.get('amount')+' 分钟'
 result.hidden=false
}
document.querySelector('#copy').onclick=async()=>{box.select();await navigator.clipboard.writeText(box.value)}
</script></html>`
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 const host='127.0.0.1:'+server.address().port
 const modules=['bell.js','importer.js','vendor/fflate.js']
 if(req.headers.host===host&&req.method==='GET'&&modules.some(file=>req.url===path+'/'+file)){
  res.setHeader('Content-Type','text/javascript')
  return res.end(readFileSync(new URL('../docs/'+req.url.slice(path.length+1),import.meta.url)))
 }
 if(req.headers.host!==host||![path,path+'/class',path+'/access'].includes(req.url)){res.writeHead(404);return res.end()}
 if(req.method==='GET'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end(page.replace('<main>','<main>'+readFileSync(new URL('./control.html',import.meta.url),'utf8')))}
 if(req.method!=='POST'||req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
 req.setEncoding('utf8')
 let body=''
 for await(const chunk of req){body+=chunk;if(body.length>64000){res.writeHead(413);return res.end()}}
 if(req.url.endsWith('/access')){
  const nonce=body.trim().toUpperCase()
  if(!/^[A-F0-9]{16}$/.test(nonce)){res.writeHead(400);return res.end()}
  const payload='SAIL-review-v1.'+nonce+'.'+(Date.now()+900000)
  const sig=sign('sha256',Buffer.from(payload),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
  res.setHeader('Cache-Control','no-store')
  return res.end(payload+'.'+sig)
 }
 if(req.url.endsWith('/class')){
  try{
   const payload=JSON.stringify({...JSON.parse(body),timestamp:Date.now()})
   const response=await fetch('http://127.0.0.1:8786/api/teacher',{method:'POST',headers:{'x-signature':sign('sha256',Buffer.from(payload),key).toString('base64'),'content-type':'application/json'},body:payload,signal:AbortSignal.timeout(3000)})
   res.writeHead(response.status,{'content-type':'application/json'})
   return res.end(await response.text())
  }catch{res.writeHead(503);return res.end(JSON.stringify({error:'请启动 SAIL 本机版。'}))}
 }
 const params=new URLSearchParams(body),code=params.get('code')?.toUpperCase(),amount=params.get('amount')
 if(!/^[A-F0-9]{8}$/.test(code||'')||!['3','5','10'].includes(amount)){res.writeHead(400);return res.end()}
 const data=[code,today(),amount,randomBytes(8).toString('hex')].join('.')
 const sig=sign('sha256',Buffer.from(data),{key,dsaEncoding:'ieee-p1363'}).toString('base64url')
 res.end('https://zhichao-chang.github.io/smart-education-web/#reward='+data+'.'+sig)
})
server.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+server.address().port+path
 if(process.env.SAIL_TEST)process.send?.(url)
 else execFile('open',[url])
 console.log('SAIL 教师工具已启动，关闭终端窗口或按 Control+C 停止。')
})
