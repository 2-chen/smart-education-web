import {btn,ib,esc,select,icon} from './ui.js'
import {weekdays,localDate,lessons,weekIndex,normalize,hhmm,modes,current} from './bell.js?v=school2'
export const sample='时间,周一,周二,周三,周四,周五\n08:10-08:50,英语,数学,语文,英语,数学\n09:00-09:40,数学,英语,科学,语文,音乐'
const local=typeof location!=='undefined'&&location.origin==='http://127.0.0.1:8786'
export function schoolDay(p,date=new Date(),sharedSchedule=null){
 return sharedSchedule||p.room?.schedule||p.schedule||{rows:[],first:localDate(date)}
}
export function weekly(p,online,offset=0,sharedSchedule=null){
 const t=schoolDay(p,new Date(),sharedSchedule),start=new Date()
 start.setDate(start.getDate()-((start.getDay()+6)%7)+7*offset)
 const dates=weekdays.slice(1).map((_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);return d})
 const now=new Date()
 const synced=!!(sharedSchedule?.rows?.length||p.room?.schedule)
 const edit=btn('editSchedule',icon('pen-line',16)+'编辑课表','soft')
 return `<div class="title timetableTitle"><h1>我的课程表</h1><div class="intakeTools">${local?btn('pair',icon('users-round',16)+(p.room?'班级设置':'加入班级'),'soft'):''}
 ${btn('importSchedule',icon('file-up',16)+'导入课表','primary')}</div></div>
 <section class="panel weekSheet">
 <div class="title"><div><div class="date">${esc(p.room?.name||(synced?'班级课表':'个人课表'))} · ${synced?'老师已同步课表':'个人安排'}</div>
 <h2>${start.getFullYear()} 年 ${start.getMonth()+1} 月　${weekIndex(start,t.first)%2?'单周':'双周'}</h2></div>
 <div class="intakeTools">${ib('week:-1','chevron-left','上周','plain')}${btn('week:0','本周','soft')}${ib('week:1','chevron-right','下周','plain')}</div></div>
 <div class="daysGrid">${dates.map((d,i)=>{
  const rows=lessons(t,d),today=localDate(d)===localDate(now)
  return `<div class="schoolDay ${today?'isToday':''}"><b>${weekdays[i+1]}　${d.getDate()}</b>${rows.map(r=>`<div class="lesson ${today&&hhmm(now)>=r.start&&hhmm(now)<r.end?'inClass':''}"><strong>${esc(r.subject)}</strong><small>${r.start}–${r.end}</small></div>`).join('')||'<small>暂无课程</small>'}</div>`
 }).join('')}</div>
 <p>${icon('lock-keyhole',15)} 上课自动暂停，到点恢复。老师可按课堂需要限时开放。${synced?'正在使用班级课表。编辑和导出仅针对个人课表。':''}</p>
 <div class="intakeTools">${edit}${p.schedule?.rows?.length?btn('exportSchedule','导出班级课表','text'):''}${online?btn('scan:schedule',icon('image')+'拍照识别','text'):''}</div>
 </section>`
}
export function importForm(online){
 return `<form id="timetableImport"><p>可导入 Excel、文字 PDF、Word、CSV 或直接粘贴。时间段放在第一列，空课用 - 占位。图片和扫描件请用本机版识别。 <a download="SAIL-课程表.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(sample)}">下载 CSV 模板</a></p>
 ${online?btn('scan:schedule',icon('image')+'拍照或扫描件识别','soft'):''}
 <label>选择课表文件<input type="file" name="file" accept=".xlsx,.csv,.tsv,.txt,.docx,.pdf,.json"></label>
 <label>或粘贴表格<textarea rows="6" name="table" placeholder="${esc(sample)}"></textarea></label>
 <div class="actions">${btn('exampleSchedule','填入示例','text')}<button class="primary">核对课程</button></div></form>`
}
export function timetableRow(r={}){
 return `<div class="scheduleRow"><select aria-label="星期" data-field="day">${select({...Object.fromEntries(weekdays.slice(1).map((d,i)=>[i+1,d])),date:'指定日期'},r.date?'date':String(r.day||1))}</select>
 <input type="date" aria-label="指定日期" data-field="date" ${r.date?'':'hidden'} value="${esc(r.date||'')}">
 <select aria-label="单双周" data-field="repeat" ${r.date?'hidden':''}>${select({all:'每周',odd:'单周',even:'双周'},r.repeat||'all')}</select>
 <input data-field="start" aria-label="开始时间" type="time" required value="${esc(r.start??'08:10')}">
 <input data-field="end" aria-label="结束时间" type="time" required value="${esc(r.end??'08:50')}">
 <input data-field="subject" aria-label="课程" required maxlength="24" value="${esc(r.subject||'')}" placeholder="科目">
 ${ib('deleteRow','x','删除这节课','plain')}</div>`
}
export function editor(rows,first){
 return `<form id="editTime"><label>第一周内任意一天（用于单双周）<input type="date" name="first" required value="${esc(first||localDate(new Date()))}"></label>
 <p>指定日期的安排会替代当天全部常规课。整天休息请在指定日期填写「放假」。保存后将替换个人课表，当前上课会立即暂停使用。</p>
 <div id="schoolRows">${rows.map(timetableRow).join('')}</div>
 <div class="actions">${btn('insertRow',icon('plus',16)+'添加一节','text')}<button class="primary">保存课表</button></div></form>`
}
export function readSchedule(f){
 return normalize([...f.querySelectorAll('.scheduleRow')].map(el=>{
  const data=Object.fromEntries([...el.querySelectorAll('[data-field]')].map(input=>[input.dataset.field,input.value]))
  if(data.day!=='date')data.date=''
  return {...data,day:Number(data.day)}
 }))
}
export function classBanner(lesson){
 return `<div class="classBanner">${icon('clock-3',18)} ${esc(lesson.subject)} · ${modes[lesson.mode]} <b>${hhmm(new Date(lesson.deadline))} 结束</b></div>`
}
export function lockView(p,lesson,stale){
 return `<section class="panel bellLock"><span>${icon('lock-keyhole',36)}</span><div class="date">${esc(p.room?.name||'我的课程表')}　·　上课中</div>
 <h1>${esc(lesson.subject)}</h1><p>现在先听老师讲课。<br>${p.room?'老师开放活动时，页面会自动切换。':'下课后自动恢复学习。'}</p>
 <b>${hhmm(new Date(lesson.until))} 下课</b>
 <p>${stale?'正在重新连接课堂…':''}</p>
 ${!p.room?.schedule&&current(p.schedule)&&!p.room?.live?btn('editSchedule','校正个人课表','text'):''}
 ${!p.room&&local?btn('pair','输入老师的班级码','soft'):''}</section>`
}
