import test from 'node:test'
import assert from 'node:assert/strict'
import {extract} from '../docs/importer.js'
test('词表清理标题、重复项和不完整行，保留短语、例句',()=>{
 assert.deepEqual(extract('英文,中文\ntake off 起飞\nApple,苹果\napple 苹果\ninvalid\nbird\t鸟\tA little bird.','words'),{rows:[['take off','起飞'],['Apple','苹果'],['bird','鸟','A little bird.']],skipped:2})
})
test('从连续诗句与问答提取卡片',()=>{
 assert.equal(extract('千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。','poem').rows[1][1],'独钓寒江雪')
 assert.deepEqual(extract('地球的卫星？月球\n太阳从【东方】升起','cards').rows,[['地球的卫星','月球'],['太阳从____升起','东方']])
})
