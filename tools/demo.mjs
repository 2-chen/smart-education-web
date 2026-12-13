// Static rehearsal server. No credentials, dependencies, API calls or writable classroom endpoints.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname} from 'node:path'
import {execFile} from 'node:child_process'

const root=fileURLToPath(new URL('../docs/',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.m4a':'audio/mp4','.wasm':'application/wasm'}
const server=createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if(req.headers.host!=='127.0.0.1:'+server.address().port||req.method!=='GET'){res.writeHead(403);return res.end()}
 try{
  const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
  const file=resolve(root,'.'+(path==='/'?'/index.html':path))
  if(!file.startsWith(root)||!Object.hasOwn(types,extname(file)))throw Error()
  const body=await readFile(file)
  res.writeHead(200,{'Content-Type':types[extname(file)]});res.end(body)
 }catch{res.writeHead(404);res.end()}
})
server.listen(0,'127.0.0.1',()=>{
 const address='http://127.0.0.1:'+server.address().port+'/?demo=1#teacher'
 console.log('SAIL 离线演示已启动。展示期间请保留本窗口，结束后按 Control+C。')
 console.log(address)
 if(!process.env.SAIL_TEST)execFile('open',[address])
})
