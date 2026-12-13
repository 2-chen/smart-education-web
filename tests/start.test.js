import test from 'node:test'
import assert from 'node:assert/strict'
import {student,startSpace} from '../docs/start.js'
import {startCourses,courseApp,front,setCourses,textbookForm} from '../docs/courses.js'
import {advice} from '../docs/planner.js'
test('新空间不预设年级、教材、应用与记录',()=>{
 const p=student()
 startCourses(p)
 assert.deepEqual([p.name,p.grade],['',''])
 assert.deepEqual([p.logs,p.apps,p.courses,p.decks],[[],[],{},{}])
 assert.equal(courseApp(p,'words'),null)
 assert.equal(advice(p)[1],'books')
 assert.doesNotMatch(textbookForm(p),/undefined/)
 assert.throws(()=>setCourses(p,{}))
 assert.deepEqual(front(p),[])
})
test('带昵称的入口隔离已有空间，刷新后继续自己的进度',()=>{
 const first=student({name:'小童',grade:'二年级'})
 const state={people:[first]}
 const hash='#start='+encodeURIComponent('小童')
 const i=startSpace(state,hash)
 assert.equal(i,1)
 const p=state.people[i]
 assert.equal(p.name,'小童')
 assert.notEqual(p.playCode,first.playCode)
 assert.equal(p.grade,'')
 setCourses(p,{wordsDeck:'earth'})
 assert.equal(startSpace(state,hash),i)
 assert.equal(state.people.length,2)
 assert.equal(first.apps.length,0)
 assert.deepEqual(front(p).map(a=>a.deck),['earth'])
 assert.equal(startSpace(state,'#start=%3Cbad%3E'),-1)
})
test('支持单科起步，课堂临时补选另一科保留原有设置',()=>{
 const p=student()
 setCourses(p,{mathDeck:'decimal',mathMode:'divide'})
 const math=courseApp(p,'math')
 assert.equal(math.mode,'divide')
 assert.equal(courseApp(p,'words'),null)
 assert.throws(()=>setCourses(p,{wordsBook:'未完成的教材'},'words'))
 assert.deepEqual(Object.keys(p.courses),['math'])
 setCourses(p,{wordsDeck:'wild'},'words')
 assert.equal(courseApp(p,'words').deck,'wild')
 assert.equal(courseApp(p,'math').mode,'divide')
 assert.equal(p.apps.length,2)
})
