import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {student} from '../docs/start.js'
import {record,makeApp} from '../docs/model.js'
import {roleAction,roleView} from '../docs/roles.js'
import {calculate,revise,validateProject} from '../docs/program.js'
import {ideas,localEdit} from '../docs/inspiration.js'
import {voices,clips} from '../docs/voice-bank.js'
import {voiceService} from '../tools/voice.mjs'
import {design} from '../tools/maker.mjs'

test('四个范例可运行，本地改编保留原稿',()=>{
 for(const p of ideas)assert.deepEqual(validateProject(p),p)
 const project=localEdit('改成海洋配色，加一个记录框',ideas[0])
 assert.equal(project.theme,'ocean')
 assert.equal(ideas[0].theme,'space')
 assert.ok(validateProject(project).lines.includes('note|memo|我的记录'))
})
test('算式按优先级计算，拒绝异常值、外部资源、未知操作及失效跳转',()=>{
 assert.equal(calculate('2*(n-3) + 2.5 / 5',{n:9}),12.5)
 for(const arg of ['n/0','missing','2**10','(1','window.name','abc()','constructor'])assert.throws(()=>calculate(arg,{n:1}))
 for(const line of ['text|<img>','text|https://example.com','button|试试|go gone','button|试试|script','ask|题目||提示','slider|q|高度|1|5']){
  assert.throws(()=>validateProject({...ideas[0],lines:['page|first|首页',line]}))
 }
})
test('作品只保存最近 12 版，重复保存不占版本，可以恢复旧稿',()=>{
 const w={history:[]}
 for(let i=0;i<15;i++)assert.ok(revise(w,{...ideas[1],title:'作品'+i},'修改'))
 assert.equal(w.history.length,12)
 assert.equal(w.history[0].project.title,'作品3')
 assert.equal(revise(w,w.history.at(-1).project,'重复'),false)
 revise(w,w.history[0].project,'恢复')
 assert.equal(w.history.at(-1).project.title,'作品3')
})
test('多轮引导仅传选定课程和作品，不携带笔记或个人题库',async()=>{
 const request={mode:'guide',messages:[{role:'user',text:'想做一个应用'}],course:'private-deck',notes:'个人笔记'}
 const next=await design(request,async input=>{
  assert.doesNotMatch(input,/private-deck|个人笔记/)
  return {message:'最想解决什么问题？',choices:['观察月球'],lines:[]}
 })
 assert.equal(next.project,null)
 const result=await design({...request,project:{...ideas[0],notes:'个人笔记'}},async input=>{
  assert.doesNotMatch(input,/个人笔记/)
  return {message:'做好了',choices:[],...ideas[1]}
 })
 assert.deepEqual(result.project,ideas[1])
})
test('家校预览使用本人记录，教师任务、家长反馈回写，隐藏个人题目和作品名',()=>{
 const p=student({name:'隐私昵称'}),other=student()
 p.decks.study={name:'个人作品',type:'cards',rows:[]}
 record(p,makeApp('cards',{deck:'study'}),['秘密问题','正确答案','解题提示'],false,'write',false,{studio:true,skill:'个人作品',course:'创作室',external:true})
 for(const role of ['teacher','parent']){
  const html=roleView(p,role,false)
  assert.match(html,/创作室练习/)
  assert.doesNotMatch(html,/隐私昵称|秘密问题|正确答案|解题提示|个人作品/)
  roleAction(p,role,'roleFeedback',{group:'topic0',choice:'1'})
  for(let i=0;i<2;i++)roleAction(p,role,'rolePlan',{choice:'2'})
 }
 assert.equal(p.tasks.length,2)
 assert.equal(p.responses[0].message,'孩子能独立讲解')
 assert.equal(p.responses[1].limit,5)
 assert.ok(!other.responses&&!other.tasks)
 assert.throws(()=>roleAction(other,'parent','roleFeedback',{group:'topic0',choice:'1'}))
})
test('所有非系统声音都有配音，在线朗读拒绝自定义文本',async()=>{
 const synth=voiceService()
 await assert.rejects(synth({text:'这是我自己的题目',voice:'marin'}),/invalid clip/)
 for(const voice of Object.keys(voices).filter(x=>x!=='system')){
  for(const id of Object.keys(clips)){
   const file=await readFile(new URL('../docs/voices/'+voice+'-'+id+'.m4a',import.meta.url))
   assert.equal(file.toString('ascii',4,8),'ftyp')
   assert.ok(file.length>2500)
  }
 }
})
