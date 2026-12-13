// All times are campus-local. Specific dates replace the usual schedule for that day.
export const weekdays=['','周一','周二','周三','周四','周五','周六','周日']
export const modes={closed:'暂停使用',english:'英语选义',dict:'英语听写',math:'数学练习',create:'AI 创作',games:'益智乐园',all:'自由学习'}
export const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
export const hhmm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')
export function dateOK(s){
 return /^\d{4}-\d\d-\d\d$/.test(s)&&localDate(new Date(s+'T12:00'))===s
}
const dayNum=s=>{
 const day=String(s).trim().replace(/^(星期|周|礼拜)/,'').replace('天','日')
 return /^[1-7]$/.test(day)?+day:' 一二三四五六日'.indexOf(day)||-1
}
const clockOK=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t)
export function normalize(rows){
 if(!Array.isArray(rows)||rows.length>180)throw Error('每份课表最多 180 节。')
 const clean=[]
 for(const [i,row] of rows.entries()){
  const {day,date='',start,end,subject,repeat='all'}=row
  if((date?!dateOK(date):!Number.isInteger(day)||day<1||day>7)||!clockOK(start)||!clockOK(end)||start>=end||typeof subject!=='string'||!subject.trim()||subject.length>24||!['all','odd','even'].includes(repeat))
   throw Error('请检查第 '+(i+1)+' 行的星期、起止时间和课程名。')
  const item={day:date?new Date(date+'T12:00').getDay()||7:day,date,start,end,subject:subject.trim(),repeat:date?'all':repeat}
  if(clean.some(x=>x.day===item.day&&x.date===date&&(x.repeat===item.repeat||[x.repeat,item.repeat].includes('all'))&&start<x.end&&end>x.start))throw Error('第 '+(i+1)+' 行与其他课程时间重叠。')
  clean.push(item)
 }
 return clean.sort((a,b)=>a.day-b.day||a.start.localeCompare(b.start))
}
const pad=s=>s.padStart(5,'0')
export function parseSchedule(text){
 const rows=[],lines=text.normalize('NFKC').replaceAll('"','').split(/\r?\n/).filter(l=>l.trim())
 let days=null
 for(const [i,line] of lines.entries()){
  const split=line.trim().split(/[\t,|]/).map(v=>v.trim())
  const fields=split.length===1?line.trim().split(/\s+/):split
  const times=line.match(/\d{1,2}:\d{2}/g)||[]
  if(!times.length){
   const cols=fields.filter(v=>/^(周|星期|礼拜)/.test(v)&&dayNum(v)>0)
   if(cols.length>1){days=cols.map(dayNum);continue}
   if(/开始|课程表|结束|星期.*科目|课程名称/.test(line))continue
  }
  if(times.length!==2)throw Error('第 '+(i+1)+' 行需要起止时间，例如 08:10-08:50。')
  const [start,end]=times.map(pad)
  if(days){
   const tail=line.slice(line.lastIndexOf(times[1])+times[1].length).replace(/^[ \t,|]/,'')
   const cells=tail.split(/[\t,|]/)
   const values=cells.length===1?tail.trim().split(/\s+/):cells
   if(line.includes('\t'))while(values.length<days.length)values.push('')
   if(values.length!==days.length)throw Error('第 '+(i+1)+' 行科目数与表头不符，空课请用 - 占位。')
   days.forEach((day,j)=>{const subject=values[j].trim();if(subject&&!/^[-—无]$/.test(subject))rows.push({day,start,end,subject})})
  }else{
   const head=fields[0],date=dateOK(head)?head:''
   const subject=line.slice(line.lastIndexOf(times[1])+times[1].length).replace(/^[ \t,|]+/,'').replace(/[ \t,|]*(单周|双周|每周)\s*$/,'').trim()
   rows.push({day:dayNum(head),date,start,end,subject,repeat:line.includes('单周')?'odd':line.includes('双周')?'even':'all'})
  }
 }
 if(!rows.length)throw Error('没有找到课程。请参考导入示例。')
 return normalize(rows)
}
export function weekIndex(date,first){
 if(!dateOK(first))return 1
 const base=new Date(first+'T12:00')
 const monday=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7))
 return 1+Math.round((monday(date)-monday(base))/604800000)
}
export function lessons(schedule,date=new Date()){
 if(!schedule?.rows)return []
 const specific=schedule.rows.filter(x=>x.date===localDate(date))
 if(specific.length)return specific.filter(x=>x.subject!=='放假')
 const week=weekIndex(date,schedule.first)
 return schedule.rows.filter(x=>!x.date&&x.day===(date.getDay()||7)&&(x.repeat==='all'||x.repeat===(week%2?'odd':'even')))
}
export function current(schedule,date=new Date()){
 const time=hhmm(date)
 const active=lessons(schedule,date).find(x=>x.start<=time&&time<x.end)
 if(!active)return null
 const until=new Date(date);until.setHours(...active.end.split(':').map(Number),0,0)
 return {...active,until:until.valueOf()}
}
export function permission(schedule,manual,permit,student,now=Date.now()){
 const period=current(schedule,new Date(now))
 const lesson=period||(manual?.until>now?manual:null)
 if(!lesson)return null
 const valid=permit&&permit.until>now&&permit.start<lesson.until&&(!permit.target||permit.target===student)&&permit.periodEnd===lesson.until
 return {subject:lesson.subject,until:lesson.until,mode:valid?permit.mode:'closed',deadline:valid?Math.min(permit.until,lesson.until):lesson.until,revision:valid?permit.id:''}
}
