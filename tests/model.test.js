import test from 'node:test'
import assert from 'node:assert/strict'
import {makeApp,parse,record,reviewSchedule,seed,mistakes,today,nextRow,pool,count} from '../docs/model.js'
test('忽略“一款”和“一个软件”，保留每天练习量和偏好',()=>{
 const a=parse('帮我做一个背单词的软件，每天 20 个，早上拼写，大字，错词隔三题重练，随机')
 assert.deepEqual([a.goal,a.period,a.style,a.mode,a.interval,a.order],[20,'morning','large','spell',3,'random'])
 assert.equal(parse('做一个英语学习软件').goal,10)
 assert.equal(parse('一款单词系统，每天十二个').goal,12)
 assert.equal(parse('古诗接龙，每天 ６ 句').goal,6)
 assert.equal(parse('帮我约车'),null)
})
test('每次只修改指定的应用设置',()=>{
 const a=makeApp('math',{goal:20})
 assert.deepEqual(parse('改成减法',a),{...a,mode:'minus'})
 assert.equal(parse('每日单词',a),null)
 assert.equal(parse('每天十道乘法口算').goal,10)
})
test('同一题两次隔日答对后延长到三天，答错后恢复当日复习',()=>{
 const p=seed();p.logs=[];const a=p.apps[0],row=pool(a,p)[0]
 record(p,a,row,true,a.mode,false,{day:today(-1)})
 assert.equal(reviewSchedule(p,a)[0].due,0)
 record(p,a,row,true,a.mode);record(p,a,row,true,a.mode)
 assert.equal(reviewSchedule(p,a)[0].due,3)
 record(p,a,row,false,a.mode)
 assert.equal(reviewSchedule(p,a)[0].due,0)
 assert.equal(mistakes(p,a).length,1)
 assert.equal(count(p,a),3)
})
test('各学生和应用的进度独立，间隔两题后优先重练',()=>{
 const p=seed(),other=seed(true),a=p.apps[0]
 p.logs=[]
 const row=nextRow(p,a)
 record(p,a,row,false,a.mode)
 for(let i=0;i<2;i++){
  const r=nextRow(p,a)
  assert.notEqual(r[0],row[0])
  record(p,a,r,true,a.mode)
 }
 assert.equal(nextRow(p,a)[0],row[0])
 assert.equal(count(other,other.apps[0]),3)
 assert.equal(count(p,p.apps[1]),0)
})
test('根据自然语言安排多步练习',()=>{
 const a=parse('每天 5 个单词，先认词，再拼写，最后听写')
 assert.deepEqual(a.steps,['meaning','spell','dict'])
 assert.equal(a.mode,'meaning')
 assert.equal(parse('改成听写',a).steps.length,0)
 assert.equal(parse('每天20个',a).steps.length,3)
 assert.equal(parse('古诗填空，每天一句').goal,1)
 assert.equal(parse('练习心算').type,'math')
})
