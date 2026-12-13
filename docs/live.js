import {unique} from './recipes.js?v=school2'

// Only pairing links use this transport. Credentials stay in the paired tab.
export async function connectLive(){
 if(new URLSearchParams(location.search).get('live')!=='1')return null
 const ticket=new URLSearchParams(location.hash.slice(1)).get('pair')
 if(ticket){
  history.replaceState(null,'',location.pathname+location.search)
  sessionStorage.removeItem('sailSession')
 }
 let token=sessionStorage.getItem('sailSession'),rev,first,change,disconnect
 let busy=0,tail=Promise.resolve(),down=false,expired=false,last=Date.now()
 async function request(data){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),3500)
  try{
   const res=await fetch('/sync',{method:'POST',cache:'no-store',signal:controller.signal,
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify({...data,active:!document.hidden})})
   if(res.status===401){expired=true;sessionStorage.removeItem('sailSession')}
   if(!res.ok)throw Object.assign(Error('操作未生效，请检查连接和当前课堂状态。'),{invalid:res.status<500})
   return await res.json()
  }finally{clearTimeout(timer)}
 }
 try{
  if(!ticket&&!token)throw Error()
  first=await request(ticket?{ticket}:{})
  token=first.token||token
  sessionStorage.setItem('sailSession',token)
  rev=first.rev
 }catch{
  document.querySelector('#app').innerHTML='<section class="cpLock"><h1>未能连接演示班</h1><p>请确认主机已开启并连接同一网络。配对码仅可用一次，请在配对台重新生成。</p></section>'
  return {failed:true}
 }
 async function exchange(action){
  if(expired)throw Error('配对已结束。')
  const packet={action,id:action?unique():undefined,since:down?undefined:rev}
  let r
  for(let attempt=0;attempt<2;attempt++){
   try{r=await request(packet);break}
   catch(err){
    if(expired){disconnect('配对已结束，请重新扫码');throw err}
    if(err.invalid)throw err
    if(!action||attempt)throw Error('连接暂时中断，请稍后核对操作结果。')
   }
  }
  last=Date.now()
  const restore=down
  down=false
  if(r.view||restore)change(r.view,restore,action)
  rev=r.rev
  return r.message
 }
 function send(action){
  busy++
  const result=tail.then(()=>exchange(action)).finally(()=>busy--)
  tail=result.catch(()=>{})
  return result
 }
 function start(update,stop){
  change=update;disconnect=stop
  function poll(){
   if(expired)return
   if(!down&&Date.now()-last>5500){down=true;disconnect('连接中断，正在重新连接…')}
   if(!busy)send()
  }
  setInterval(poll,950)
  document.addEventListener('visibilitychange',poll)
  window.addEventListener('online',poll)
 }
 return {role:first.role,device:first.device,initial:first.view,send,start}
}
