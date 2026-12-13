import test from 'node:test'
import assert from 'node:assert/strict'
import {entries,diagnosis,report,receive} from '../docs/mistake-book.js'
import {record,today,seed,makeApp,sameNumber,pool,mathModes} from '../docs/model.js'
import {front,startCourses,setCourses,courseApp,courseType} from '../docs/courses.js'
import {combine,challenge} from '../docs/games.js'
import {daily,timeLeft} from '../docs/reward.js'
import {Chess} from '../docs/vendor/chess.js'

test('旧账号保留原进度，教材和出题范围按学生保存',()=>{
 const p=seed(),peer=seed(true),before=JSON.stringify(p.logs)
 startCourses(p);startCourses(peer);startCourses(p)
 assert.deepEqual(p.courses,{})
 assert.equal(p.apps.length,2)
 const selected={wordsDeck:'earth',mathDeck:'decimal',mathMode:'divide'}
 setCourses(p,selected);setCourses(peer,selected)
 assert.equal(p.apps.length,4)
 assert.deepEqual(front(p).map(a=>a.deck),['earth','decimal'])
 assert.equal(before,JSON.stringify(p.logs))
 p.decks.own={type:'words',name:'自选单词',rows:[['car','车']]}
 setCourses(p,{wordsDeck:'own',mathDeck:'numbers',mathMode:'plus',wordsBook:'英语',wordsUnit:'Unit 7',mathBook:'数学',mathUnit:''})
 assert.equal(courseApp(p,'words').deck,'own')
 assert.equal(courseType('Unit 7 每天5词',p),'words')
 assert.equal(courseType('本课数学练五题',p),'math')
 assert.equal(courseApp(peer,'words').deck,'earth')
})
test('小数点有意义，允许等值小数，四则运算无精度尾数',()=>{
 assert(!sameNumber('24','2.4'))
 assert(!sameNumber('2,4','2.4'))
 assert(sameNumber('２.４０','2.4'))
 assert(sameNumber('.30','0.3'))
 for(const mode of Object.keys(mathModes('decimal'))){
  const rows=pool(makeApp('math',{deck:'decimal',mode}))
  assert.equal(new Set(rows.map(r=>r[0])).size,64)
  for(const [q,z] of rows){
   const [a,op,b]=q.split(' ')
   assert(Math.abs(({'+':+a + +b,'−':a-b,'×':a*b,'÷':a/b})[op]-z)<1e-8)
   assert(z.length<8)
  }
 }
})
test('独立保存每一步错题，使用提示不升级，跨应用隔天答对后掌握',()=>{
 const p=seed(),a=makeApp('words',{deck:'earth'}),b=makeApp('words',{deck:'earth'}),row=pool(a,p)[5]
 record(p,a,row,false,'meaning',false,{partial:true,day:today(-2)})
 record(p,a,row,false,'spell',false,{day:today(-2),response:'naturalresources'})
 assert.equal(entries(p).length,2)
 assert.match(diagnosis(entries(p)[0]),/空格/)
 record(p,b,row,true,'spell',false,{day:today(-1),usedHint:true})
 assert.equal(entries(p)[0].stage,0)
 for(let i=0;i<2;i++)record(p,b,row,true,'spell',false,{day:today(-1)})
 assert.equal(entries(p).find(x=>x.mode==='spell').stage,1)
 record(p,b,row,true,'spell')
 assert.equal(entries(p).find(x=>x.mode==='spell').stage,2)
 record(p,b,row,false,'spell')
 assert.equal(entries(p)[0].errors,2)
 assert.equal(entries(p)[0].stage,0)
})
test('家校简报不包含原始作答，回执与学生报告配对且不得重复使用',()=>{
 const p=seed(),a=makeApp('math',{deck:'decimal',mode:'divide'})
 p.playCode='AB1234CC'
 record(p,a,pool(a,p)[0],false,'divide',false,{response:'24'})
 assert.match(diagnosis(entries(p)[0]),/10 倍/)
 const r=report(p,'teacher')
 assert.doesNotMatch(r.file,/林沐|1.44 ÷|当时的答案/)
 assert.doesNotMatch(report(p,'parent').file,/待巩固或订正/)
 const data={id:r.id,group:r.groups[0],choice:'1'}
 assert.throws(()=>receive(seed(true),data))
 p.sent=[r];receive(p,data)
 assert.equal(p.responses[0].limit,5)
 assert.throws(()=>receive(p,data))
})
test('每日24点所有题可解，支持分数和除零保护',()=>{
 function canSolve(cards){
  if(cards.length===1)return cards[0].n===24*cards[0].d
  for(let i=0;i<cards.length;i++)for(let j=0;j<cards.length;j++){
   if(i===j)continue
   for(let op=0;op<4;op++){
    const result=combine(cards[i],cards[j],op)
    if(result&&canSolve([...cards.filter((_,k)=>k!==i&&k!==j),result]))return true
   }
  }
  return false
 }
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)assert(canSolve(challenge(i,today(j)).map(n=>({n,d:1,text:String(n)}))))
 assert.equal(combine({n:1},{n:0},3),null)
})
test('个人计时、跨天重置与合法棋局回放',()=>{
 const p=seed()
 daily(p).used=600
 assert.equal(timeLeft(p),0)
 daily(p).day=today(-1)
 assert.equal(timeLeft(p),600)
 const chess=new Chess()
 for(const move of ['f3','e5','g4','Qh4#'])chess.move(move)
 assert(chess.isCheckmate())
})

test('沪教五上 Unit 6 保留完整英文题名，旧示例升级时保留学生自取的名称和记录',()=>{
 const title='Why should we take care of the Earth?'
 const p=seed()
 startCourses(p)
 setCourses(p,{wordsDeck:'earth'})
 const example=p.apps[0]
 assert.equal(example.name,title)
 example.name='保护地球'
 p.courses.words.unit='Unit 6 · 保护地球'
 p.apps.push({...example,id:'custom',name:'我的听写'})
 const logs=JSON.stringify(p.logs)
 startCourses(p)
 assert.equal(p.apps[0].name,title)
 assert.equal(p.courses.words.unit,'Unit 6 · '+title)
 assert.equal(courseApp(p,'words').name,title)
 assert.equal(p.apps.at(-1).name,'我的听写')
 assert.equal(JSON.stringify(p.logs),logs)
})
