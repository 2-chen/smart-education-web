import {inspect,projectRisk,bandNames} from '../docs/guardian.js'

export class Hold extends Error{
 constructor(code){super('safety hold');this.code=code}
}
export async function moderate(text,images=[]){
 const input=images.length?[...(text?[{type:'text',text}]:[]),...images.map(url=>({type:'image_url',image_url:{url}}))]:text
 const res=await fetch('https://api.openai.com/v1/moderations',{
  method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.OPENAI_API_KEY},
  signal:AbortSignal.timeout(12000),body:JSON.stringify({model:'omni-moderation-latest',input})
 })
 if(!res.ok)throw Error()
 const {results}=await res.json()
 if(!Array.isArray(results)||!results.length||results.some(r=>typeof r?.flagged!=='boolean'))throw Error()
 const match=results.find(r=>r.flagged)
 if(!match)return ''
 if(match.categories?.['self-harm/intent']||match.categories?.['self-harm/instructions'])return 'help'
 return 'review'
}
export async function verifyContent(data,images=[],check=moderate){
 const local=inspect(data)|| (data?.project&&projectRisk(data.project))
 if(local)throw new Hold(local)
 let flag
 try{flag=await check(typeof data==='string'?data:JSON.stringify(data),images)}
 catch{throw new Hold('unavailable')}
 if(flag!=='')throw new Hold(flag||'unavailable')
}
export async function guarded(path,data,run,check=moderate){
 const scan=path==='/api/scan'
 const band=Object.hasOwn(bandNames,data.band)?data.band:'guided'
 if(band==='early')throw new Hold('age')
 const images=scan?data.images:[]
 if(!Array.isArray(images)||images.length>5||images.some(s=>typeof s!=='string'||!/^data:image\/jpeg;base64,[a-z0-9+/]+=*$/i.test(s)))throw new Hold('review')
 if(scan&&(typeof data.text!=='string'||data.text.length>15000))throw new Hold('review')
 await verifyContent(scan?data.text:data,images,check)
 if(path==='/api/check')return {ok:true}
 const result=await run(bandNames[band])
 await verifyContent(result,[],check)
 return result
}
