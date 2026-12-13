import {mathModes,decks,types,parse,makeApp,pool,today,orders,periods,styles} from './model.js?v=school2'
import {stepsOf} from './compose.js?v=school2'
export const output={tablet:'平板',audio:'耳机',bear:'玩偶音响',watch:'手表'}
export const focusOptions={normal:'按练习设置',weak:'跨应用错题优先',yesterday:'昨天错题优先'}
export const scenes={plain:'简洁进度',earth:'地球植树'}
export const contexts={none:'只读题目和答案',sentence:'跟读例句'}
const has=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
const between=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
export function recipe(a){
 // Only portable instructions. Never serialize a student's entire app, logs or custom deck.
 if(!a||!has(decks,a.deck))throw Error('请选择内置资料，个人资料只留在自己的学习空间。')
 const type=decks[a.deck].type
 const {deck,mode,goal,adaptive,order,interval,period,style,steps=[],target='tablet',focus='normal',scene='plain',context='none',gap=0}=a
 if(!has(type==='math'?mathModes(deck):types[type].modes,mode)||!Array.isArray(steps)||steps.length>5||
  steps.some(k=>!has(types[type].modes,k))||new Set(steps).size!==steps.length||
  (steps.length&&steps[0]!==mode)||(type==='math'&&steps.length>1)||
  !between(goal,1,50)||typeof adaptive!=='boolean'||!between(interval,1,10)||
  !has(orders,order)||!has(periods,period)||!has(styles,style)||!has(output,target)||
  !has(focusOptions,focus)||!has(scenes,scene)||!has(contexts,context)||!between(gap,0,10))throw Error('请检查练习设置。')
 return {type,deck,mode,steps:steps.length>1?[...steps]:[],goal,adaptive,order,interval,period,style,target,focus,scene,context,gap}
}
export function planText(a){
 const tasks=stepsOf(a).map(m=>types[a.type].modes[m]).join(' → ')
 return ['audio','bear'].includes(a.target)?'听题 → '+(a.gap?'回想 '+a.gap+' 秒':'自己回想')+' → 核对'+(a.context==='sentence'&&a.type==='words'?' → 跟读例句':''):a.target==='watch'?'看题 → 翻面自评':tasks
}
export function createLocal(text,base){
 const earth=!/数学|小数|[乘除加减]法/.test(text)&&/unit\s*0?6\b|第?六单元|第?6单元|保护地球|环保单词/i.test(text)
 const extra=/耳机|路上|无屏|语音|平板|手表|玩偶|音响|昨天|昨日|地球|种树|植树|例句|停顿|错的|错过/.test(text)
 const init=earth&&!base?makeApp('words',{deck:'earth',goal:8,name:decks.earth.title}):base
 const parsed=parse(text,init)
 if(!parsed&&!earth&&!(base&&extra))return null
 const a={...(parsed||init)}
 if(earth&&!base&&a.type==='words')a.deck='earth'
 if(/平板|改回屏幕/.test(text))a.target='tablet'
 else if(/手表/.test(text))a.target='watch'
 else if(/玩偶|音响/.test(text))a.target='bear'
 else if(/耳机|路上|无屏|语音版|语音交互/.test(text))a.target='audio'
 if(/昨天|昨日/.test(text))a.focus='yesterday'
 else if(/错过|错词|错题|错的/.test(text))a.focus=/取消|不要|关闭/.test(text)?'normal':'weak'
 if(/种树|植树|一棵树|地球.*树/.test(text))a.scene='earth'
 if(/去掉.*树|简洁进度/.test(text))a.scene='plain'
 if(/跟读例句|读例句|带例句|念例句|不要例句/.test(text))a.context=/不要例句/.test(text)?'none':'sentence'
 const gap=text.match(/(?:停顿?|留出|等待?)\s*([一二三四五六七八九十\d]+)\s*秒/)
 if(gap)a.gap=Math.max(1,Math.min(10,+gap[1]||'零一二三四五六七八九十'.indexOf(gap[1])))
 return a
}
export function priorityRows(p,a){
 if(!['weak','yesterday'].includes(a.focus))return []
 const pending=new Set(), yesterday=today(-1)
 for(const l of p.logs){
  if(l.deck!==a.deck||l.partial)continue
  const key=l.row[0]
  if(l.completedOK??l.ok)pending.delete(key)
  else if(a.focus==='weak'||l.day===yesterday)pending.add(key)
 }
 return pool(a,p).filter(row=>pending.has(row[0]))
}
export const wordings={remember:'记住新知识',spell:'练准拼写',listen:'少看屏幕',review:'巩固易错题',apply:'放进句子里学'}
export const audiences={first:'第一次学',repeat:'容易忘记',road:'路上听练',quiet:'想专心练习'}
export function defaultMeta(a){
 const audio=['audio','bear'].includes(a.target)
 return {why:audio?'listen':stepsOf(a).includes('cloze')?'apply':a.focus&&a.focus!=='normal'?'review':stepsOf(a).includes('spell')?'spell':'remember',who:audio?'road':a.adaptive?'repeat':'first'}
}
export const nickname=id=>['云朵','星河','远帆','飞鸟','小岛','晨光','海风','落日'][parseInt(id[0],16)%8]+' '+id.slice(-4).toUpperCase()
export const unique=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')
export function titleOf(r){
 const a=r.app
 return (a.deck==='earth'?'Unit 6':decks[a.deck].name)+' · '+({audio:'随身听',bear:'小帆跟读',watch:'腕上复习'}[a.target]||
  (a.scene==='earth'?'单词星球':stepsOf(a).length>1?'分步练习':types[a.type].modes[a.mode]))
}
export function snapshot(a,author,meta){
 const app=recipe(a)
 return {id:unique(),author,parent:a.parent||null,app,why:meta.why,who:meta.who}
}
export function ancestry(list,item){
 const path=[]
 while(item&&!path.includes(item)){
  path.unshift(item)
  item=list.find(x=>x.id===item.parent)
 }
 return path
}
export function pack(list,item){
 const data=ancestry(list,item).slice(-6).map(({id,author,why,who,app})=>[id,author,why,who,Object.values(recipe(app))])
 return btoa(JSON.stringify(data)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
}
export function unpack(data){
 if(data.length>4096||!/^[a-zA-Z0-9_-]+$/.test(data))throw Error()
 const items=JSON.parse(atob(data.replaceAll('-','+').replaceAll('_','/')))
 if(!Array.isArray(items)||!items.length||items.length>6)throw Error()
 const ids=new Set(), keys=Object.keys(recipe(makeApp('words')))
 return items.map(([id,author,why,who,values],i)=>{
  if(![id,author].every(x=>typeof x==='string'&&/^[a-f0-9]{16}$/.test(x))||ids.has(id)||!has(wordings,why)||!has(audiences,who)||!Array.isArray(values)||values.length!==keys.length)throw Error()
  ids.add(id)
  const app=recipe(Object.fromEntries(keys.map((key,n)=>[key,values[n]])))
  return {id,author,why,who,app,parent:i?items[i-1][0]:null,external:true}
 })
}
