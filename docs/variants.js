import {decks,pool,decimalMethod,blankSentence} from './model.js?v=school2'
import {inspect} from './guardian.js'
import {validateWatchDeck} from './watch-deck.js'
import {magnitudeHint} from './number-sense.js'
import {phonicsHint} from './phonics.js'
import {priorityRows,titleOf} from './recipes.js?v=school2'

const clean=(v,max)=>String(v??'').replace(/[\r\n\t"\\<>|]/g,' ').replace(/\s+/g,' ').trim().slice(0,max)

function hashSeed(text){
 let h=2166136261>>>0
 for(let i=0;i<text.length;i++){
  h^=text.charCodeAt(i)
  h=Math.imul(h,16777619)>>>0
 }
 return h
}

export function parseMathExpr(expr){
 const normalized=String(expr??'').replace(/^\[变式\]\s*/,'').trim()
 const m=normalized.match(/^(\d+(?:\.\d+)?)\s*([×*xX÷/+−-])\s*(\d+(?:\.\d+)?)\s*(?:=\s*\??)?$/)
 if(!m)return null
 const rawOp=m[2]
 const op=['*','x','X'].includes(rawOp)?'×':rawOp==='/'?'÷':rawOp==='-'?'−':rawOp
 const dp=s=>(s.split('.')[1]||'').length
 return {
  left:Number(m[1]),leftRaw:m[1],dpA:dp(m[1]),
  op,
  right:Number(m[3]),rightRaw:m[3],dpB:dp(m[3])
 }
}

export function hasMathVariant(expr){
 const p=parseMathExpr(expr)
 return !!(p&&Number.isFinite(p.left)&&Number.isFinite(p.right)&&(p.op!=='÷'||p.right>0))
}

export function formatScaled(intVal,scaleDp){
 const rounded=Math.round(intVal)
 if(scaleDp<=0)return String(rounded)
 const sign=rounded<0?'-':''
 const abs=String(Math.abs(rounded)).padStart(scaleDp+1,'0')
 const whole=abs.slice(0,-scaleDp)
 const frac=abs.slice(-scaleDp).replace(/0+$/,'')
 return sign+(frac?whole+'.'+frac:whole)
}

function candidateInts(origInt,dp,origVal,seed){
 const out=[]
 if(dp>0&&origVal>0&&origVal<1){
  const max=10**dp-1
  const base=dp===1?[2,3,4,6,7,8,9,5]:[12,15,24,25,35,45,65,75,85]
  for(let i=0;i<base.length;i++){
   const v=base[(i+seed)%base.length]
   if(v>=1&&v<=max&&v!==origInt&&!out.includes(v))out.push(v)
  }
 }else if(dp>0){
  const min=10**dp+1
  const deltas=[8,-6,12,-8,14,18,-12,22,6,-4]
  for(let i=0;i<deltas.length;i++){
   let v=origInt+deltas[(i+seed)%deltas.length]
   if(v<min)v=min+((i*3+seed)%17)+1
   if(v%10===0)v+=2
   if(v!==origInt&&!out.includes(v))out.push(v)
  }
 }else{
  const deltas=[2,-1,3,-2,4,5,-3,6,7]
  for(let i=0;i<deltas.length;i++){
   let v=origInt+deltas[(i+seed)%deltas.length]
   if(v<2)v=2+((i+seed)%7)
   if(v!==origInt&&!out.includes(v))out.push(v)
  }
 }
 if(!out.length)out.push(origInt+1)
 return out
}

export function generateMathVariants(expr,count=2){
 const p=parseMathExpr(expr)
 if(!p||!Number.isFinite(p.left)||!Number.isFinite(p.right)||(p.op==='÷'&&p.right<=0))return []
 const seed=hashSeed(expr)
 const out=[]
 if(p.op==='×'){
  const intA=Math.round(p.left*(10**p.dpA)),intB=Math.round(p.right*(10**p.dpB))
  const candA=candidateInts(intA,p.dpA,p.left,seed)
  const candB=candidateInts(intB,p.dpB,p.right,seed>>>3)
  for(let i=0;i<Math.max(candA.length,candB.length)&&out.length<count;i++){
   const aVar=candA[i%candA.length],bVar=candB[i%candB.length]
   const q=formatScaled(aVar,p.dpA)+' × '+formatScaled(bVar,p.dpB)
   if(q===p.leftRaw+' × '+p.rightRaw||out.some(r=>r[0]===q))continue
   const ans=formatScaled(aVar*bVar,p.dpA+p.dpB)
   const sense=magnitudeHint(q)
   const method=p.dpA===1&&p.dpB===1?decimalMethod([q,ans],true):'先按整数相乘算出积，再核对小数位数与估算范围。'
   out.push([q,ans,[sense,method].filter(Boolean).join(' ')])
  }
  return out
 }
 if(p.op==='÷'){
  const origQ=p.left/p.right
  const qFixed=Number(origQ.toFixed(2)).toString()
  const dpQ=Math.min(2,(qFixed.split('.')[1]||'').length)
  const intQ=Math.round(origQ*(10**dpQ)),intB=Math.round(p.right*(10**p.dpB))
  const candB=candidateInts(intB,p.dpB,p.right,seed)
  const candQ=candidateInts(intQ,dpQ,origQ,seed>>>4)
  for(let i=0;i<Math.max(candB.length,candQ.length)&&out.length<count;i++){
   const bVar=candB[i%candB.length],qVar=candQ[i%candQ.length]
   const leftStr=formatScaled(qVar*bVar,dpQ+p.dpB)
   const rightStr=formatScaled(bVar,p.dpB)
   const ans=formatScaled(qVar,dpQ)
   const q=leftStr+' ÷ '+rightStr
   if(q===p.leftRaw+' ÷ '+p.rightRaw||out.some(r=>r[0]===q))continue
   const sense=magnitudeHint(q)
   const method=p.dpB===1?decimalMethod([q,ans],true):'可用「商 × 除数 = 被除数」反向验算。'
   out.push([q,ans,[sense,method].filter(Boolean).join(' ')])
  }
  return out
 }
 const maxDp=Math.max(p.dpA,p.dpB),scale=10**maxDp
 const intA=Math.round(p.left*scale),intB=Math.round(p.right*scale)
 const needBorrow=p.op==='−'&&(intA%10)<(intB%10)
 const needCarry=p.op==='+'&&((intA%10)+(intB%10)>=10)
 const candA=candidateInts(intA,maxDp,p.left,seed)
 const candB=candidateInts(intB,maxDp,p.right,seed>>>2)
 for(let i=0;i<candA.length&&out.length<count;i++){
  for(let j=0;j<candB.length&&out.length<count;j++){
   let aVar=candA[i],bVar=candB[j]
   if(p.op==='−'&&aVar<=bVar)aVar=bVar+Math.max(scale,3)
   if(needBorrow&&(aVar%10)>=(bVar%10))continue
   if(needCarry&&((aVar%10)+(bVar%10)<10))continue
   const q=formatScaled(aVar,maxDp)+' '+p.op+' '+formatScaled(bVar,maxDp)
   if(out.some(r=>r[0]===q))continue
   const ans=formatScaled(p.op==='+'?aVar+bVar:aVar-bVar,maxDp)
   const tip=maxDp>0?'对齐小数点后按位计算，再用逆运算验算。':'按相同数位对齐计算，留意进位或退位。'
   out.push([q,ans,tip])
  }
 }
 if(out.length<count){
  for(let k=0;k<candA.length&&out.length<count;k++){
   const bVar=candB[k%candB.length]
   const aVar=p.op==='−'?Math.max(candA[k],bVar+scale+2):candA[k]
   const q=formatScaled(aVar,maxDp)+' '+p.op+' '+formatScaled(bVar,maxDp)
   if(out.some(r=>r[0]===q))continue
   const ans=formatScaled(p.op==='+'?aVar+bVar:aVar-bVar,maxDp)
   out.push([q,ans,maxDp>0?'对齐小数点后按位计算，再用逆运算验算。':'按数位对齐计算并验算。'])
  }
 }
 return out
}

function numericDistractors(expr,answer){
 const val=Number(answer)
 if(!/^-?\d+(\.\d+)?$/.test(answer)||!Number.isFinite(val))return []
 const out=[]
 const dp=(answer.split('.')[1]||'').length
 const p=parseMathExpr(expr)
 if((dp>0||p?.op==='×'||p?.op==='÷')&&val>0){
  const up=formatScaled(Math.round(val*(10**dp))*10,dp)
  const down=formatScaled(Math.round(val*(10**dp)),dp+1)
  for(const cand of [up,down]){
   if(cand!==answer&&!out.includes(cand))out.push(cand)
  }
 }
 const step=dp>0?1/(10**dp):1
 for(const delta of [step,-step,2*step,10*step,-2*step,1,-1,2]){
  const cand=String(Number((val+delta).toFixed(Math.max(dp,2))))
  if(Number(cand)>=0&&cand!==answer&&!out.includes(cand))out.push(cand)
  if(out.length>=2)break
 }
 return out.slice(0,2)
}

function textDistractors(answer,poolAnswers){
 const isEnglish=/^[a-zA-Z][a-zA-Z\s'-]*$/.test(answer)
 const out=[]
 for(const cand of poolAnswers){
  if(!cand||cand===answer||out.includes(cand))continue
  if(isEnglish===/^[a-zA-Z][a-zA-Z\s'-]*$/.test(cand))out.push(cand)
  if(out.length===2)return out
 }
 const fallbackPool=isEnglish
  ?(decks.earth?.rows||[]).map(r=>r[0])
  :(decks.earth?.rows||[]).map(r=>r[1])
 for(const cand of fallbackPool){
  const c=clean(cand,32)
  if(c&&c!==answer&&!out.includes(c))out.push(c)
  if(out.length===2)return out
 }
 for(const cand of ['再想一想','核对提示','换个思路']){
  if(cand!==answer&&!out.includes(cand))out.push(cand)
  if(out.length===2)break
 }
 return out.slice(0,2)
}

export function rowsToWatchDeck(title,rawRows){
 const trimmed=[]
 for(const r of rawRows||[]){
  if(!Array.isArray(r)||r.length<2)continue
  const q=clean(r[0],48),a=clean(r[1],32)
  const hint=clean(r[2]||'先回想关键方法，再核对答案。',64)||'先回想关键方法，再核对答案。'
  if(q&&a&&!trimmed.some(x=>x[0]===q))trimmed.push([q,a,hint])
  if(trimmed.length>=16)break
 }
 if(!trimmed.length)return null
 const allAnswers=trimmed.map(x=>x[1])
 const cards=trimmed.map(([q,a,hint],idx)=>{
  let pair=numericDistractors(q.replace(/^\[变式\]\s*/,''),a)
  if(pair.length<2){
   const shifted=allAnswers.slice(idx+1).concat(allAnswers.slice(0,idx))
   for(const c of textDistractors(a,shifted)){
    if(pair.length<2&&c!==a&&!pair.includes(c))pair.push(c)
   }
  }
  return [q,a,pair[0],pair[1],hint]
 })
 return validateWatchDeck({title:clean(title||'我的腕上卡',24),cards},inspect)
}

function formatEntryForWatch(x){
 const row=x.row||[]
 if(x.type==='words'&&['spell','dict'].includes(x.mode)){
  const ph=phonicsHint(row[0])
  return ['拼写：'+clean(row[1],38),row[0],[ph,x.tip].filter(Boolean).join(' · ')]
 }
 if(x.type==='words'&&x.mode==='cloze'&&row[2]){
  return [blankSentence(row),row[0],[phonicsHint(row[0]),row[1]].filter(Boolean).join(' · ')]
 }
 if(x.type==='words'){
  return [row[0],row[1],[phonicsHint(row[0]),row[2]||x.tip].filter(Boolean).join(' · ')]
 }
 if(x.type==='poem'){
  return [row[0]+'，____',row[1],row[2]||x.tip]
 }
 if(hasMathVariant(row[0])){
  const sense=magnitudeHint(row[0])
  return [row[0],row[1],[sense,x.tip].filter(Boolean).join(' ')]
 }
 return [row[0],row[1],row[2]||x.tip||'先独立回想思路，再核对答案。']
}

export function buildMistakeWatchDeck(p,mistakeItems=[]){
 const rows=[]
 const flagged=(p?.watchFlags||[]).filter(f=>!f.resolved&&Array.isArray(f.row)&&f.row[0]&&f.row[1])
 for(const f of flagged){
  const q=f.row[0],a=f.row[1]
  const tip=hasMathVariant(q)?[magnitudeHint(q),f.row[2]||'手表标疑题，留意关键步骤。'].filter(Boolean).join(' ')
   :/^[a-zA-Z]/.test(q)?[phonicsHint(q),f.row[2]||'手表标疑词，分段拼读记忆。'].filter(Boolean).join(' · ')
   :(f.row[2]||'手表标疑题，先回想解题思路。')
  rows.push([q,a,tip])
  if(hasMathVariant(q)&&rows.length<15){
   const [v]=generateMathVariants(q,1)
   if(v)rows.push(['[变式] '+v[0],v[1],v[2]])
  }
  if(rows.length>=16)break
 }
 let variantQuota=4
 for(const x of mistakeItems.filter(item=>item.stage<2)){
  if(rows.length>=16)break
  const formatted=formatEntryForWatch(x)
  if(!formatted[0]||!formatted[1])continue
  if(!rows.some(r=>r[0]===formatted[0]))rows.push(formatted)
  if(variantQuota>0&&hasMathVariant(x.row?.[0])&&rows.length<16){
   const [v]=generateMathVariants(x.row[0],1)
   if(v&&!rows.some(r=>r[0]==='[变式] '+v[0])){
    rows.push(['[变式] '+v[0],v[1],v[2]])
    variantQuota--
   }
  }
 }
 if(!rows.length)return null
 return rowsToWatchDeck('错题与变式微练',rows)
}

export function recipeToWatchDeck(r,p){
 if(!r?.app||!decks[r.app.deck])return null
 const a=r.app
 const weak=priorityRows(p,{...a,focus:'weak'})
 const all=pool(a,p)
 const merged=[...weak,...all.filter(row=>!weak.some(w=>w[0]===row[0]))]
 const limit=Math.min(12,Math.max(3,a.goal||8))
 const rows=merged.slice(0,limit).map(row=>formatEntryForWatch({
  type:a.type,mode:a.mode,row,
  tip:a.deck==='decimal'?decimalMethod(row,true):(row[2]||'按方法提示独立作答。')
 }))
 return rowsToWatchDeck(titleOf(r),rows)
}

export function classifyStudentTier(p,mistakeItems=[]){
 const hasFlags=(p?.watchFlags||[]).some(f=>!f.resolved)
 const open=mistakeItems.filter(x=>x.stage<2)
 const stage0=open.filter(x=>x.stage===0).length
 const recent=(p?.logs||[]).filter(l=>!l.sample&&!l.partial).slice(-15)
 const acc=recent.length?recent.filter(l=>l.completedOK??l.ok).length/recent.length:1
 if(hasFlags||(stage0>=6&&acc<0.75)||(stage0>=9&&acc<0.85))return 'repair'
 if(open.length===0||(!hasFlags&&acc>=0.85&&stage0<=9))return 'challenge'
 return 'consolidate'
}

export function summarizeClassTiers(people,entriesFn){
 const counts={repair:0,consolidate:0,challenge:0,total:people.length}
 for(const p of people){
  const tier=classifyStudentTier(p,entriesFn(p))
  counts[tier]++
 }
 return counts
}

export function buildPersonalizedWatchDeck(p,mistakeItems=[],fallbackHotspots=[]){
 const tier=classifyStudentTier(p,mistakeItems)
 if(tier==='repair'||tier==='consolidate'){
  const base=buildMistakeWatchDeck(p,mistakeItems)
  if(base){
   const title=tier==='repair'?'专属靶向补弱卡':'专属变式巩固卡'
   return {...rowsToWatchDeck(title,base.cards.map(c=>[c[0],c[1],c[4]])),tier}
  }
 }
 const challengeRows=[]
 for(const x of mistakeItems.filter(item=>item.stage<2).slice(0,2)){
  const formatted=formatEntryForWatch(x)
  if(formatted[0]&&formatted[1])challengeRows.push(formatted)
 }
 for(const h of fallbackHotspots){
  if(h?.row?.[0]&&h?.row?.[1]&&challengeRows.length<3&&!challengeRows.some(r=>r[0]===h.row[0])){
   challengeRows.push([h.row[0],h.row[1],h.row[2]||'班级高频易混点，检验是否稳固掌握。'])
  }
 }
 for(const seedExpr of ['3.6 × 0.4','1.68 ÷ 0.7']){
  const [v]=generateMathVariants(seedExpr,1)
  if(v)challengeRows.push(['[拔高] '+v[0],v[1],v[2]])
 }
 const earthRows=decks.earth?.rows||[]
 for(const row of earthRows.filter(r=>r[0].includes(' ')||r[0].length>=7).slice(0,2)){
  challengeRows.push([blankSentence(row),row[0],[phonicsHint(row[0]),row[1]].filter(Boolean).join(' · ')])
 }
 return {...rowsToWatchDeck('拔高迁移挑战卡',challengeRows),tier:'challenge'}
}
