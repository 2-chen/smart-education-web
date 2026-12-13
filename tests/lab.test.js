import {test} from 'node:test'
import assert from 'node:assert/strict'
import {calculate,equation,fromPrompt,experiment} from '../docs/lab.js'
test('二次函数、一次函数、常函数图像',()=>{
 const p={a:1,b:-2,c:-3,range:8,x:2}
 const view=calculate('graph',p)
 assert.equal(view.title,'y = x² − 2x − 3')
 assert.equal(view.values[1][1],'-1，3')
 assert.equal(view.values[2][1],'(1, -4)')
 assert.equal(equation({a:0,b:-1,c:0}),'y = −x')
 assert.equal(equation({a:0,b:0,c:0}),'y = 0')
 assert.ok(fromPrompt('一次函数，b=2，c=-4'))
 assert.equal(experiment().name,'y = 2x − 4')
})
test('分数通分、勾股定理与相遇时间',()=>{
 assert.equal(calculate('fraction',{a:2,b:3,c:3,d:5}).values[0][1],15)
 assert.equal(calculate('triangle',{a:3,b:4}).values[1][1],5)
 assert.equal(calculate('motion',{s:120,u:4,v:2,t:30}).values[0][1],'20 秒')
})
