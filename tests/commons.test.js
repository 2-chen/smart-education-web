import test from 'node:test'
import assert from 'node:assert/strict'
import {makeApp,decks,blankSentence,today,record,seed} from '../docs/model.js?v=commons1'
import {createLocal,recipe,unique,defaultMeta,snapshot,pack,unpack,priorityRows} from '../docs/recipes.js'
import {setup} from '../docs/commons.js'
import {validate} from '../tools/studio.mjs'

test('Unit 6 完整例句与短语，分步填词和设备改编',()=>{
 const a=createLocal('五上 Unit 6 每天 5 词，先选义再例句填词，答对就种树')
 assert.equal(a.goal,5)
 assert.deepEqual(a.steps,['meaning','cloze'])
 assert.equal(a.scene,'earth')
 assert.equal(decks.earth.rows.length,16)
 for(const row of decks.earth.rows)assert.ok(blankSentence(row).includes('_____'))
 assert.equal(blankSentence(['land','土地','An island.']),'土地')
 const b=createLocal('改成在上学路上用耳机，停顿五秒，跟读例句，先听昨天背错的单词',a)
 assert.deepEqual([b.target,b.focus,b.gap,b.context],['audio','yesterday',5,'sentence'])
 assert.deepEqual(b.steps,a.steps)
 assert.equal(b.deck,'earth')
})
test('个人记忆跨应用，按天和资料筛选，不带入其他学生的记录',()=>{
 const p=seed(),peer=seed(true)
 const a=makeApp('words',{deck:'earth'}),b=makeApp('words',{deck:'earth',focus:'yesterday'})
 const rows=decks.earth.rows
 for(let i=0;i<3;i++)record(p,a,rows[i],false,'spell',false,{day:today(i===2?-2:-1)})
 record(p,b,rows[0],true,'meaning')
 record(p,b,rows[1],true,'meaning',false,{partial:true})
 assert.deepEqual(priorityRows(p,b),[rows[1]])
 assert.deepEqual(priorityRows(peer,b),[])
 assert.deepEqual(priorityRows(p,{...b,focus:'weak'}),[rows[1],rows[2]])
 assert.deepEqual(priorityRows(p,{...b,deck:'nature'}),[])
})
test('只传练习设置，收藏、旧版、姓名与个人题库留在本机',()=>{
 const a=makeApp('words',{name:'PRIVATE',steps:['meaning','cloze'],notes:'PRIVATE',previous:{name:'PRIVATE'},logs:['PRIVATE']})
 const r=snapshot(a,unique(),defaultMeta(a))
 a.steps.pop()
 assert.deepEqual(r.app.steps,['meaning','cloze'])
 const b={...r.app,parent:r.id,target:'watch'}
 const child=snapshot(b,unique(),defaultMeta(b))
 const path=unpack(pack([child,r],child))
 assert.deepEqual(path.map(v=>v.id),[r.id,child.id])
 assert.equal(path[1].parent,r.id)
 assert.equal(path[1].app.target,'watch')
 assert(!JSON.stringify(path).includes('PRIVATE'))
 assert.throws(()=>recipe({...a,deck:'personal'}))
 assert.throws(()=>recipe({...a,deck:'constructor'}))
 assert.throws(()=>recipe({...a,target:'<script>'}))
 assert.throws(()=>unpack('%%%'))
 assert.throws(()=>unpack('a'.repeat(4500)))
})
test('兼容已有空间，多次启动不会覆盖用户作品',()=>{
 const state={people:[seed(),seed(true)]}
 setup(state)
 const existing=JSON.stringify(state)
 setup(state)
 assert.equal(JSON.stringify(state),existing)
 assert.notEqual(state.people[0].author,state.people[1].author)
})
test('GPT 方案只可组合受支持步骤，不能执行代码或混入外链',()=>{
 const d={...makeApp('words'),flow:['meaning','cloze'],name:'练习',code:'alert(1)'}
 assert.equal(validate(d).a.code,undefined)
 for(const change of [{goal:100},{flow:['delete']},{name:'<img>'},{deck:'newWords',rows:[]},{flow:['times']}])assert.throws(()=>validate({...d,...change}))
})
