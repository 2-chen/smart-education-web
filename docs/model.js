export const types = {
  words: { subject:'英语', icon:'languages', name:'每日单词', modes:{meaning:'看词选义', spell:'中文拼写', listen:'听音辨义', dict:'单词听写'}, unit:'词' },
  poem: { subject:'语文', icon:'scroll-text', name:'古诗接龙', modes:{line:'接下一句', recall:'填空背诵'}, unit:'句' },
  math: { subject:'数学', icon:'calculator', name:'口算训练', modes:{times:'乘法', plus:'加法', minus:'减法', divide:'除法'}, unit:'题' }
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
 numbers:{name:'百以内口算',type:'math'}
}
export const today=()=>new Date().toLocaleDateString('sv-SE')
export function pool(app,profile){
 if(app.type!=='math')return (decks[app.deck]||profile.decks[app.deck]).rows
 return Array.from({length:64},(_,i)=>{
  const a=i%8+2,b=(Math.floor(i/8)+i*3)%8+2,c=(i*17)%68+11
  return {times:[a+' × '+b,a*b],plus:[c+' + '+b,c+b],minus:[c+' − '+b,c-b],divide:[a*b+' ÷ '+b,a]}[app.mode].map(String)
 })
}
export function makeApp(type,overrides={}){
 const deck={words:'campus',poem:'tang',math:'numbers'}[type]
 return {id:Math.random().toString(36).slice(2),type,deck,name:types[type].name,mode:Object.keys(types[type].modes)[0],goal:10,adaptive:true,...overrides}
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
export function record(p,a,row,ok,mode,sample=false){
 p.logs.push({day:today(),id:a.id,deck:a.deck,row,ok,mode,sample,name:a.name})
}
export const logs=(p,a)=>p.logs.filter(l=>l.id===a.id&&l.deck===a.deck)
export const count=(p,a)=>logs(p,a).filter(l=>l.day===today()).length
export function mistakes(p,a){
 const m=new Map()
 for(const l of logs(p,a)) l.ok?m.delete(l.row[0]):m.set(l.row[0],l.row)
 return [...m.values()]
}
export function nextRow(p,a){
 const list=pool(a,p), history=logs(p,a)
 const due=mistakes(p,a).find(r=>list.some(x=>x[0]===r[0])&&!history.slice(-2).some(l=>l.day===today()&&l.row[0]===r[0]))
 if(a.adaptive&&due)return due
 const seen=new Map(history.map((l,i)=>[l.row[0],i]))
 return list.slice().sort((x,y)=>(seen.get(x[0])??-1)-(seen.get(y[0])??-1))[0]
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
 const s=text.trim().replaceAll('两','二')
 let t=/单词|英文|英语|拼写|听写|自然|天气|校园|词汇|背词|听力/.test(s)?'words':/古诗|诗词|唐诗|接龙|背诵|诗句/.test(s)?'poem':/口算|数学|[加减乘除]法|九九/.test(s)?'math':base?.type
 if(!t || (base&&base.type!==t))return null
 const app=base?{...base}:makeApp(t)
 let changed=false
 const match=s.match(/([零一二三四五六七八九十\d]+)\s*(?:个|道|题|首|句|词|次|组)/)
 if(match){app.goal=Math.max(1,Math.min(50,number(match[1])||1));changed=true}
 const modes={words:[['dict',/听写|听音拼写/],['spell',/拼写|拼读/],['listen',/听力|听音|听单词/],['meaning',/选义|选择|词义|认词/]],poem:[['recall',/填空|默写/],['line',/接龙|接句|下句|下一句/]],math:[['times',/乘|九九/],['plus',/加法/],['minus',/减法/],['divide',/除法/]]}
 const mode=modes[t].find(([,re])=>re.test(s))?.[0]
 if(mode){app.mode=mode;changed=true}
 if(t==='words'&&/天气|自然|校园/.test(s)){app.deck=/天气|自然/.test(s)?'nature':'campus';changed=true}
 if(/错题|错词|顺序/.test(s)){app.adaptive=!/顺序|不要|关闭|取消/.test(s);changed=true}
 if(!base)app.name=t==='words'?({spell:'单词拼写',dict:'每日听写',listen:'单词听力',meaning:'每日单词'}[app.mode]):t==='poem'&&app.mode==='recall'?'古诗填空':t==='math'?types.math.modes[app.mode]+'口算':app.name
 const name=s.match(/(?:取名|叫做|命名为|名字叫)[“「]?([^，。！？”」]{1,16})/)
 if(name){app.name=name[1];changed=true}
 return base&&!changed?null:app
}
