import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSchedule,normalize,weekIndex,current,permission,lessons} from '../docs/bell.js'
import {classroom,verifyTeacher} from '../tools/room.mjs'
import {editions} from '../docs/catalog.js'
import {decks,pool,seed} from '../docs/model.js'
import {startCourses,setCourses,courseApp,courseType} from '../docs/courses.js'
import {recipe} from '../docs/recipes.js'
import {entries,report} from '../docs/mistake-book.js'
import {record,makeApp} from '../docs/model.js'
const clock=s=>new Date('2026-12-14T'+s+':00')
const testRows=parseSchedule('时间,周一,周二,周三\n8:10–8:50,语文,数学,-\n09:00-09:40,英语,数学,科学')
const schedule={first:'2026-12-14',rows:testRows}
test('横排、逐行、时间边界、奇偶周与调课',()=>{
 assert.equal(testRows.length,5)
 assert.equal(parseSchedule('时间\t周一\t周二\t周三\n8:10–8:50\t英语').length,1)
 assert.equal(current(schedule,clock('08:09')),null)
 assert.equal(current(schedule,clock('08:10')).subject,'语文')
 assert.equal(current(schedule,clock('08:50')),null)
 const s={first:schedule.first,rows:parseSchedule('周一 9:00 9:40 数学 单周\n周一 9:00 9:40 英语 双周\n2026-12-28,08:00,16:00,放假')}
 assert.equal(weekIndex(clock('09:10'),s.first),1)
 assert.equal(current(s,clock('09:01')).subject,'数学')
 assert.equal(current(s,new Date('2026-12-21T09:02')).subject,'英语')
 assert.equal(lessons(s,new Date('2026-12-28T08:30')).length,0)
 assert.throws(()=>normalize([...testRows,testRows[0]]))
 assert.throws(()=>parseSchedule('周一 9:44 9:40 数学'))
})
test('上课默认锁定，指定学生限时授权到下课为止，不跨课节',()=>{
 const now=+clock('08:20')
 const grant={id:'a',mode:'math',start:now,until:+clock('11:00'),periodEnd:+clock('08:50'),target:'X'}
 assert.equal(permission(schedule,null,null,'X',now).mode,'closed')
 assert.equal(permission(schedule,null,grant,'Y',now).mode,'closed')
 assert.equal(permission(schedule,null,grant,'X',now).deadline,+clock('08:50'))
 assert.equal(permission(schedule,null,grant,'X',+clock('08:51')),null)
 assert.equal(permission(schedule,null,grant,'X',+clock('09:01')).mode,'closed')
})
test('班级隔离、身份令牌、限时收回、手动收回与进度汇总',()=>{
 const c=classroom(null)
 const now=+clock('10:00')
 const {id}=c.teacher({action:'status'},now),other=c.teacher({action:'add',name:'其他班'},now).id
 const a={id,code:'1234ABCD',token:'1234567812345678'},b={...a,code:'7777ABCD'}
 for(const x of [a,b])c.student({...x,join:true},now)
 assert.throws(()=>c.student({...a,token:'6666666666666666'},now))
 assert.throws(()=>c.student({...a,id:other},now))
 assert.throws(()=>c.teacher({action:'allow',id,mode:'all'},now))
 c.teacher({action:'begin',id,subject:'数学',minutes:35},now)
 c.teacher({action:'allow',id,target:a.code,mode:'math',minutes:1},now)
 const {live}=c.student(a,now)
 assert.equal(live.mode,'math')
 assert.equal(c.student(b,now).live.mode,'closed')
 c.student({...a,progress:{id:live.revision,total:3,right:2}},now)
 assert.equal(c.teacher({action:'status',id},now).members[0].right,2)
 assert.equal(c.student(a,now+60000).live.mode,'closed')
 c.teacher({action:'allow',id,mode:'dict',minutes:10},now+61000)
 assert.equal(c.student(b,now+61001).live.mode,'dict')
 c.teacher({action:'close',id},now+63000)
 assert.equal(c.student(a,now+63001).live.mode,'closed')
 assert.equal(c.student(a,now+36*60000).live,null)
 assert(!verifyTeacher(JSON.stringify({timestamp:Date.now()}),'AAAA'))
})
test('统一课表下发时只锁定对应教学班，临时下课不覆盖常规课',()=>{
 const c=classroom(null),at=+clock('08:13')
 const {id}=c.teacher({action:'status'},at)
 const student={id,join:true,code:'1234ABCD',token:'1234567812345678'}
 c.teacher({action:'schedule',id,...schedule},at)
 assert.equal(c.student(student,at).live.subject,'语文')
 c.teacher({action:'allow',id,mode:'dict',minutes:0},at)
 assert.equal(c.student(student,at).live.mode,'dict')
 c.teacher({action:'end',id},at)
 assert.equal(c.student(student,at).live.mode,'closed')
})
test('四册 30 个单元均可生成、启动、收藏和复练',()=>{
 const p=seed()
 startCourses(p)
 for(const b of Object.values(editions)){
  assert.equal(b.keys.length,b.units.length)
  b.keys.forEach(k=>{
   const [key,mode]=k.split(':')
   const words=b.type==='words'
   setCourses(p,{wordsDeck:words?key:'earth',wordsUnit:'',wordsBook:'',mathBook:'',mathUnit:'',mathMode:words?'divide':mode||'apply',mathDeck:words?'decimal':key})
   const a=courseApp(p,b.type)
   assert.doesNotThrow(()=>recipe(a))
   assert.equal(a.deck,key)
   const rows=pool(a,p)
   assert(rows.length>=5)
   record(p,a,rows[0],false,a.mode)
   assert(entries(p).some(x=>x.deck===key))
  })
 }
})
test('上传的私人题干、知识点、个人解答不进入家校报告',()=>{
 const p=seed(),a=makeApp('cards',{deck:'exercise',mode:'write'})
 const row=['PRIVATE','OK','SECRET']
 p.decks.exercise={type:'cards',rows:[row]}
 record(p,a,row,false,'write',false,{external:true,course:'数学',skill:'INPUT',response:'RESPONSE'})
 assert.equal(entries(p)[0].skill,'INPUT')
 assert.doesNotMatch(report(p,'teacher').file,/SECRET|PRIVATE|INPUT|RESPONSE/)
})

test('同名 Unit 6 用学生当前教材生成',()=>{
 const p=seed()
 for(const [id,deck] of [['pep','wild'],['sh','earth']]){
  const ed=editions[id]
  setCourses(p,{wordsBook:ed.name,wordsUnit:'Unit 6 · '+ed.units[5],wordsDeck:deck,mathBook:'',mathUnit:'',mathDeck:'decimal',mathMode:'divide'})
  const type=courseType('练 unit6 听写',p)
  assert.equal(type,'words')
  assert.equal(courseApp(p,type).deck,deck)
 }
})
