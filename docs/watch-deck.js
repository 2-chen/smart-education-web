const clean=(v,max)=>String(v??'').replace(/[\r\n\t"\\<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,max)

function hashText(text){
 let h=2166136261>>>0
 for(let i=0;i<text.length;i++){
  h^=text.charCodeAt(i)
  h=Math.imul(h,16777619)>>>0
 }
 return h.toString(16).padStart(8,'0')
}

function makeDistractors(answer,pool){
 const out=[]
 for(const item of pool){
  if(item&&item!==answer&&!out.includes(item))out.push(item)
  if(out.length===2)break
 }
 const numeric=Number(answer)
 if(out.length<2&&/^-?\d+(\.\d+)?$/.test(answer)&&Number.isFinite(numeric)){
  for(const delta of [1,-1,2,10,-2]){
   const candidate=String(Number((numeric+delta).toFixed(2)))
   if(candidate!==answer&&!out.includes(candidate))out.push(candidate)
   if(out.length===2)break
  }
 }
 for(const fallback of ['再想一想','另一个答案','先看看提示']){
  if(out.length>=2)break
  if(fallback!==answer&&!out.includes(fallback))out.push(fallback)
 }
 return out.slice(0,2)
}

export function extractWatchDeck(project){
 if(!project||!Array.isArray(project.lines))return null
 const title=clean(project.title||'我的小工具',24)
 const raw=[]
 for(const line of project.lines){
  if(typeof line!=='string')continue
  const parts=line.split('|')
  if(parts[0]==='ask'&&parts[1]&&parts[2]){
   const q=clean(parts[1],48),a=clean(parts[2],32),hint=clean(parts[3]||'再想一想，核对关键步骤。',64)
   if(q&&a&&!raw.some(x=>x[0]===q&&x[1]===a))raw.push([q,a,hint])
  }
  if(raw.length>=16)break
 }
 if(!raw.length)return null
 const answers=raw.map(x=>x[1])
 const cards=raw.map(([q,a,hint],idx)=>{
  const shifted=answers.slice(idx+1).concat(answers.slice(0,idx))
  const [d1,d2]=makeDistractors(a,shifted)
  return [q,a,d1,d2,hint]
 })
 return {title,cards,version:hashText(JSON.stringify([title,cards]))}
}

export function validateWatchDeck(input,inspectFn){
 if(!input||typeof input!=='object')throw Error('手表卡组格式无效。')
 const title=clean(input.title,24)
 if(!title)throw Error('请填写手表小工具标题。')
 if(!Array.isArray(input.cards)||!input.cards.length||input.cards.length>16)throw Error('手表小工具需要 1 至 16 张卡片。')
 const cards=input.cards.map(row=>{
  if(!Array.isArray(row)||row.length<4)throw Error('卡片格式不完整。')
  const q=clean(row[0],48),a=clean(row[1],32),d1=clean(row[2],32),d2=clean(row[3],32),hint=clean(row[4]||'',64)
  if(!q||!a||!d1||!d2||new Set([a,d1,d2]).size!==3)throw Error('每张卡片需包含题目与三个不同选项。')
  return [q,a,d1,d2,hint]
 })
 if(inspectFn){
  if(inspectFn(title))throw Error('内容未通过儿童安全检查，无法同步到手表。')
  for(const row of cards){
   for(const field of row){
    if(inspectFn(field))throw Error('内容未通过儿童安全检查，无法同步到手表。')
   }
   if(inspectFn(row[0]+' | '+row[4]))throw Error('内容未通过儿童安全检查，无法同步到手表。')
  }
 }
 return {title,cards,version:hashText(JSON.stringify([title,cards]))}
}
