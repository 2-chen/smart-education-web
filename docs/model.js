import {earthTitle,themeDecks} from './catalog.js?v=school2'
import {classify,pipeline} from './compose.js?v=school2'
export const types = {
  words: { subject:'英语', icon:'languages', name:'每日单词', modes:{meaning:'看词选义', spell:'中文拼写', listen:'听音辨义', dict:'单词听写',cloze:'例句填词'}, unit:'词' },
  poem: { subject:'语文', icon:'scroll-text', name:'古诗接龙', modes:{line:'接下一句', recall:'填空背诵'}, unit:'句' },
  cards: { subject:'记忆卡', icon:'layers', name:'知识闪卡', modes:{flip:'翻卡自测',pick:'选择练习',write:'填写答案'},unit:'张' },
  math: { subject:'数学', icon:'calculator', name:'口算训练', modes:{times:'乘法', plus:'加法', minus:'减法', divide:'除法',apply:'应用练习'}, unit:'题' }
}
export const decks = {
 campus: {name:'校园生活', type:'words', rows:`library 图书馆
classroom 教室
science 科学
playground 操场
subject 学科
history 历史
practice 练习
exercise 锻炼
knowledge 知识
dictionary 词典
question 问题
answer 回答
classmate 同班同学
music 音乐
art 艺术
computer 计算机
lesson 课
geography 地理
breakfast 早餐
homework 家庭作业
notebook 笔记本
schedule 日程表
pencil 铅笔
teacher 老师
student 学生
exam 考试
uniform 校服
language 语言
experiment 实验
competition 比赛`.split('\n').map(s=>s.split(' '))},
 nature:{name:'自然与天气',type:'words',rows:`forest 森林
island 岛屿
mountain 山
river 河流
thunder 雷声
weather 天气
ocean 海洋
cloud 云
sunshine 阳光
snow 雪
rainbow 彩虹
desert 沙漠
earth 地球
spring 春天
summer 夏天
autumn 秋天
winter 冬天
wind 风
storm 暴风雨
flower 花`.split('\n').map(s=>s.split(' '))},
 tang:{name:'唐诗名句',type:'poem',rows:[
 ['床前明月光','疑是地上霜','李白《静夜思》'],['白日依山尽','黄河入海流','王之涣《登鹳雀楼》'],
 ['春眠不觉晓','处处闻啼鸟','孟浩然《春晓》'],['欲穷千里目','更上一层楼','王之涣《登鹳雀楼》'],
 ['举头望明月','低头思故乡','李白《静夜思》'],['夜来风雨声','花落知多少','孟浩然《春晓》'],
 ['海内存知己','天涯若比邻','王勃《送杜少府之任蜀州》'],['谁言寸草心','报得三春晖','孟郊《游子吟》'],
 ['千山鸟飞绝','万径人踪灭','柳宗元《江雪》'],['孤舟蓑笠翁','独钓寒江雪','柳宗元《江雪》'],
 ['野火烧不尽','春风吹又生','白居易《赋得古原草送别》'],['空山不见人','但闻人语响','王维《鹿柴》'],
 ['明月松间照','清泉石上流','王维《山居秋暝》'],['飞流直下三千尺','疑是银河落九天','李白《望庐山瀑布》'],
 ['两岸猿声啼不住','轻舟已过万重山','李白《早发白帝城》'],['月落乌啼霜满天','江枫渔火对愁眠','张继《枫桥夜泊》'],
 ['大漠孤烟直','长河落日圆','王维《使至塞上》'],['随风潜入夜','润物细无声','杜甫《春夜喜雨》'],
 ['独在异乡为异客','每逢佳节倍思亲','王维《九月九日忆山东兄弟》'],['劝君更尽一杯酒','西出阳关无故人','王维《送元二使安西》']
 ]},
 geo:{name:'地理常识',type:'cards',rows:[
  ['世界上面积最大的海洋','太平洋'],['纬度为 0° 的纬线','赤道'],['世界上面积最大的洲','亚洲'],['中国最长的河流','长江'],['地球自转的方向','自西向东'],['北极点的纬度','北纬 90°'],['中国最大的岛屿','台湾岛'],['地球的天然卫星','月球'],['连接南北两极的半圆弧','经线'],['地球公转一周约需多久','一年']
 ]},
 daily:{name:'日常表达',type:'words',rows:[
 ['morning','早晨','Good morning, Lily.'],['welcome','欢迎','Welcome to our school.'],['breakfast','早餐','We eat breakfast together.'],['friend','朋友','He is my best friend.'],['family','家庭','My family lives here.'],['happy','快乐的','I am happy to see you.'],['busy','忙碌的','It is a busy day.'],['help','帮助','Can you help me?'],['learn','学习','We learn from each other.'],['remember','记住','Remember to take your key.'],['listen','听','Listen to the rain.'],['speak','说话','Please speak slowly.'],['enjoy','享受','I enjoy reading.'],['visit','拜访','We visit our cousins.'],['share','分享','Let us share this apple.'],['together','一起','We walk home together.'],['tomorrow','明天','See you tomorrow.'],['travel','旅行','I travel by train.'],['before','在……之前','Read before you sleep.'],['after','在……之后','We play after school.']
 ]},
 earth:{name:'五上 Unit 6 · '+earthTitle,title:earthTitle,type:'words',rows:[
  ['smoke','烟','There is smoke above the city.'],
  ['dirty','脏的','My shoes are dirty after the walk.'],
  ['rubbish','垃圾','Please put the rubbish in the bin.'],
  ['recycle','回收利用','We recycle paper at school.'],
  ['reduce','减少','How can we reduce waste?'],
  ['natural resources','自然资源','Water and wood are natural resources.'],
  ['call','把……叫做','We call this place our green classroom.'],
  ['wood','木材','This desk is made of wood.'],
  ['land','土地','Some animals live on land.'],
  ['why','为什么','Why do we need trees?'],
  ['clean','干净的','The air is clean here.'],
  ['hurt','伤害','Plastic bags can hurt birds.'],
  ['factory','工厂','My uncle works in a toy factory.'],
  ['near','在……附近','There is a park near my home.'],
  ['those','那些','Those trees are very old.'],
  ['turn off','关掉','Please turn off the lights.']
 ]},
 decimal:{name:'小数运算',type:'math'},
 numbers:{name:'百以内口算',type:'math'},...themeDecks
}
export function mathModes(deck){
 const {apply,...modes}=types.math.modes
 return decks[deck]?.topic?{apply}:modes
}
export const today=(offset=0)=>{
 const d=new Date();d.setDate(d.getDate()+offset)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function dateDiff(from,to=today()){return Math.round((Date.parse(to)-Date.parse(from))/86400000)}
export const periods={any:'全天',morning:'晨间',afternoon:'午后',evening:'晚上'}
export const styles={standard:'标准',large:'大字',minimal:'专注'}
export const orders={normal:'顺序练习',random:'随机练习',review:'到期优先'}
export const modeLabel=m=>m==='self'?'自评':Object.values(types).map(t=>t.modes[m]).find(Boolean)||'练习'
export function pool(app,profile){
 if(app.type!=='math'||decks[app.deck]?.topic)return (decks[app.deck]||profile.decks[app.deck]).rows
 return Array.from({length:64},(_,i)=>{
  const a=i%8+2,b=(Math.floor(i/8)+i*3)%8+2,c=(i*17)%68+11
  if(app.deck==='decimal'){
   const x=i===0?24:11+(i*17)%73,y=i===0?6:2+((i*5)%8)
   const left=x/10,right=y/10
   // Scale integers first to avoid binary floating-point artefacts.
   return {times:[left+' × '+right,x*y/100],plus:[left+' + '+right,(x+y)/10],
    minus:[left+' − '+right,(x-y)/10],divide:[x*y/100+' ÷ '+right,left]}[app.mode].map(String)
  }
  return {times:[a+' × '+b,a*b],plus:[c+' + '+b,c+b],minus:[c+' − '+b,c-b],divide:[a*b+' ÷ '+b,a]}[app.mode].map(String)
 })
}
export function makeApp(type,overrides={}){
 const deck={cards:'geo',words:'campus',poem:'tang',math:'numbers'}[type]
 return {id:Math.random().toString(36).slice(2),type,deck,name:types[type].name,mode:Object.keys(types[type].modes)[0],goal:10,steps:[],adaptive:true,period:'any',interval:2,style:'standard',order:'normal',...overrides}
}
export function seed(other=false){
 const a=makeApp('words',{id:'voc',goal:other?12:20,...(other?{name:'自然听力',deck:'nature',mode:'listen'}:{})})
 const b=other?makeApp('math',{id:'math',goal:10}):makeApp('poem',{id:'verse',goal:6})
 const p={name:other?'陈阳':'林沐',grade:other?'五年级':'七年级',apps:[a,b],decks:{},logs:[],pace:1}
 for(const app of p.apps){
  const n=app===a?(other?3:8):(other?5:2)
  pool(app,p).slice(0,n).forEach((row,i)=>record(p,app,row,i!==1,app.mode,true))
 }
 return p
}
export function record(p,a,row,ok,mode,sample=false,detail={}){
 p.logs.push({day:today(),id:a.id,deck:a.deck,row,ok,mode,sample,name:a.name,...detail})
}
export const logs=(p,a)=>p.logs.filter(l=>l.id===a.id&&l.deck===a.deck)
export const count=(p,a)=>logs(p,a).filter(l=>l.day===today()&&!l.partial).length
export function mistakes(p,a){
 const m=new Map()
 for(const l of logs(p,a).filter(l=>!l.partial)) (l.completedOK??l.ok)?m.delete(l.row[0]):m.set(l.row[0],l.row)
 return [...m.values()]
}
export function nextRow(p,a){
 const list=pool(a,p), history=logs(p,a).filter(l=>!l.partial)
 const recent=history.slice(-(a.interval||2))
 const due=mistakes(p,a).find(r=>list.some(x=>x[0]===r[0])&&!recent.some(l=>l.day===today()&&l.row[0]===r[0]))
 if(a.adaptive&&due)return due
 if(a.order==='review'){
  const dueReview=reviewSchedule(p,a).find(item=>item.due<=0&&item.streak>0)
  if(dueReview)return dueReview.row
 }
 const seen=new Map(history.map((l,i)=>[l.row[0],i]))
 if(a.order==='random'){
  const fresh=list.filter(r=>!history.some(l=>l.day===today()&&l.row[0]===r[0]))
  const choices=fresh.length?fresh:list.filter(r=>!recent.some(l=>l.row[0]===r[0]))
  if(choices.length)return choices[Math.floor(Math.random()*choices.length)]
 }
 return list.slice().sort((x,y)=>(seen.get(x[0])??-1)-(seen.get(y[0])??-1))[0]
}
// Each item becomes due after 1, 3, 7, 14 or 30 days. Only one promotion per day.
export function reviewSchedule(p,a){
 const items=new Map(),allowed=new Set(pool(a,p).map(r=>r[0]))
 for(const log of logs(p,a)){
  const q=log.row[0]
  if(log.partial||!allowed.has(q))continue
  const item=items.get(q)||{row:log.row,streak:0,errors:0}
  if(log.completedOK??log.ok){
   if(item.day!==log.day||item.streak===0)item.streak++
  }else{item.streak=0;item.errors++}
  item.day=log.day
  item.due=[0,1,3,7,14,30][Math.min(5,item.streak)]-dateDiff(log.day)
  items.set(q,item)
 }
 return [...items.values()].sort((a,b)=>a.due-b.due||b.errors-a.errors)
}
const nums='零一二三四五六七八九'
function number(str){
 if(!str)return
 if(/^\d+$/.test(str))return Number(str)
 if(!str.includes('十'))return nums.indexOf(str)
 const [a,b]=str.split('十')
 return (a?nums.indexOf(a):1)*10+(b?nums.indexOf(b):0)
}
export function parse(text,base){
 const s=text.trim().replaceAll('两','二').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248))
 const inferred=classify(s)
 let t=/卡片|闪卡|问答卡|记忆卡|地理/.test(s)?'cards':/单词|英文|英语|拼写|听写|例句填|语境填|自然|天气|校园|词汇|背词|听力|听音|日常表达/.test(s)?'words':/古诗|诗词|唐诗|接龙|背诵|诗句/.test(s)?'poem':/口算|数学|小数|[加减乘除]法|九九/.test(s)?'math':base?.type||inferred?.type
 if(!t || (base&&base.type!==t))return null
 const app=base?{...base}:makeApp(t)
 let changed=false
 const quantity=s.replace(/(?:做|创建|开发|新建|生成|想要|需要|设计|定制|给我)一(?:个|款)/g,'').replace(/(?:错题|错词)?(?:间隔|隔)[一二三四五六七八九十0-9]+道?题/g,'')
 const match=quantity.match(/(?:每天|每日|一天|每次|题量|改为|改成|每组|一天练)\D{0,8}?([零一二三四五六七八九十\d]+)\s*(?:个|道|题|首|句|词|次|张|组|$)/)||quantity.match(/([零一二三四五六七八九十\d]+)\s*(?:个|道|题|首|句|词|次|张|组)/)
 if(match){app.goal=Math.max(1,Math.min(50,number(match[1])||1));changed=true}
 const modes={cards:[['flip',/翻卡|自测/],['pick',/选择/],['write',/填写|默写|填空/]],words:[['cloze',/例句填空|例句填词|语境填空|语境填词|句子填空/],['dict',/听写|听音拼写/],['spell',/拼写|拼读/],['listen',/听力|听音|听单词/],['meaning',/选义|选择|词义|认词/]],poem:[['recall',/填空|默写/],['line',/接龙|接句|下句|下一句/]],math:[['times',/乘|九九/],['plus',/加法/],['minus',/减法/],['divide',/除法/]]}
 const steps=pipeline(s,t)
 const mode=steps[0]||modes[t].find(([,re])=>re.test(s))?.[0]||(!base&&inferred?.type===t?inferred.mode:null)
 if(mode){app.steps=steps;app.mode=mode;changed=true}
 if(t==='math'&&/小数|整数/.test(s)){
  app.deck=/小数/.test(s)?'decimal':'numbers'
  changed=true
 }
 if(t==='words'&&/天气|自然|校园/.test(s)){app.deck=/天气|自然/.test(s)?'nature':'campus';changed=true}
 if(t==='words'&&/日常|生活用语/.test(s)){app.deck='daily';changed=true}
 const options=[
  ['period',{morning:/早晨|晨间|早上|上午|晨读/,afternoon:/午后|下午|中午/,evening:/晚上|睡前|放学|晚间/,any:/全天/}],
  ['style',{large:/大字|字大|字体大|字放大/,minimal:/专注|极简|简洁/,standard:/标准|默认界面/}],
  ['order',{random:/随机|乱序|打乱/,review:/间隔复习|到期|复习优先/,normal:/顺序/}]
 ]
 for(const [key,variants] of options){
  const value=Object.keys(variants).find(k=>variants[k].test(s))
  if(value){app[key]=value;changed=true}
 }
 const gap=s.match(/(?:间隔|隔)([一二三四五六七八九十0-9]+)道?题/)
 if(gap){app.interval=Math.min(10,Math.max(1,number(gap[1])));app.adaptive=true;changed=true}
 if(/错题|错词|顺序/.test(s)){app.adaptive=!/顺序|不要|关闭|取消/.test(s);changed=true}
 if(!base)app.name=t==='words'?({spell:'单词拼写',cloze:'例句填词',dict:'每日听写',listen:'单词听力',meaning:'每日单词'}[app.mode]):t==='poem'&&app.mode==='recall'?'古诗填空':t==='math'?(app.deck==='decimal'?'小数'+types.math.modes[app.mode]:types.math.modes[app.mode]+'口算'):app.name
 const name=s.match(/(?:取名|叫做|命名为|名字叫)[“「]?([^，。！？”」]{1,16})/)
 if(name){app.name=name[1];changed=true}
 return base&&!changed?null:app
}

export function blankSentence([word,meaning,sentence]){
 if(!sentence||!word)return meaning
 const key=word.toLowerCase(),text=sentence.toLowerCase()
 let pos=text.indexOf(key)
 while(pos!==-1){
  if(!/[a-z]/.test(text[pos-1]||'')&&!/[a-z]/.test(text[pos+key.length]||'')){
   return sentence.slice(0,pos)+'_____'+sentence.slice(pos+word.length)+' · '+meaning
  }
  pos=text.indexOf(key,pos+1)
 }
 return meaning
}

export function sameNumber(input,expected){
 const s=input.normalize('NFKC').trim()
 if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s))return false
 const tidy=value=>value.replace(/^\+/,'').replace(/^0+(?=\d)/,'').replace(/^\./,'0.').replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'')
 return tidy(s)===tidy(expected)
}
export function decimalMethod([q,z],hint=false){
 const [a,op,b]=q.split(' ')
 const x=Math.round(Number(a)*10),y=Math.round(Number(b)*10)
 if(op==='÷'){
  if(hint)return '除数有一位小数。被除数和除数的小数点都向右移一位，商不变。'
  return '同时乘 10，原式变成 '+Math.round(Number(a)*100)/10+' ÷ '+y+' = '+z+'。'
 }
 if(op==='×'){
  if(hint)return '把两个因数都扩大到原来的 10 倍，再想一想积要缩小多少倍。'
  return x+' × '+y+' = '+x*y+'，再除以 100，得到 '+z+'。'
 }
 if(hint)return '先对齐小数点，再把相同数位上的数字相加或相减。'
 return '用十分之一作单位，'+x+' '+op+' '+y+' = '+Math.round(Number(z)*10)+'，换回小数是 '+z+'。'
}
