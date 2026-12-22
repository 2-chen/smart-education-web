import {esc} from './ui.js'
import {today} from './model.js?v=school2'
import {entries} from './mistake-book.js?v=studio1'
import {pointsState,streakState} from './reward.js?v=school2'

export function weeklyDigest(p,state={}){
 const start=today(-6),prevStart=today(-13),prevEnd=today(-7)
 const logs=(p.logs||[]).filter(x=>!x.sample)
 const thisWeek=logs.filter(x=>x.day>=start)
 const prevWeek=logs.filter(x=>x.day>=prevStart&&x.day<=prevEnd)
 const focusMins=(p.focus||[]).filter(x=>x.day>=start).reduce((s,x)=>s+(x.minutes||0),0)
 const listenCount=(p.listens||[]).filter(x=>x.day>=start).length
 const teachCount=(p.teachLogs||[]).filter(x=>x.day>=start).length
 const flags=p.watchFlags||[]
 const openFlags=flags.filter(f=>!f.resolved).length
 const resolvedFlags=flags.filter(f=>f.resolved&&f.day>=start).length
 const needs=entries(p).filter(x=>x.stage<2)
 const mastered=entries(p).filter(x=>x.stage===2&&x.last>=start).length
 const st=streakState(p),pts=pointsState(p).total
 const creations=(state?.artworks||[]).filter(w=>w.author===p.author).length
 const delta=thisWeek.length-prevWeek.length
 let highlight
 if(st.days>=3&&teachCount>0)highlight='本周连续航海 '+st.days+' 天，并主动给家人讲了 '+teachCount+' 道题，学习节奏和表达信心都很稳！'
 else if(resolvedFlags>0||mastered>0)highlight='本周攻克了 '+(resolvedFlags+mastered)+' 个曾经卡壳的知识点，每一次复盘都在扎实长本事。'
 else if(focusMins>=15)highlight='本周累计安静专注 '+focusMins+' 分钟，自律习惯正在悄悄养成。'
 else if(delta>0)highlight='本周完成 '+thisWeek.length+' 题次，比上周多坚持了 '+delta+' 题次，稳步前进中！'
 else highlight='本周已完成 '+thisWeek.length+' 题次，保持轻松节奏，每天 3 分钟就是很棒的积累。'
 let nextStep
 if(openFlags>0)nextStep='晚饭前和孩子打开平板错题本，一起看看手表带回的 '+openFlags+' 道卡壳题，请他先讲讲卡在哪一步。'
 else if(needs.length>0)nextStep='本周不用加题量，挑 1 道待巩固的题，让孩子当小老师讲给你听，讲完记得在家长端点个赞。'
 else if(teachCount===0)nextStep='试试让孩子用手表「讲给家人听」功能口头复述一道题，不录音不打分，轻松强化记忆。'
 else nextStep='鼓励孩子在 SAIL Studio 把下周新学的词或算式做成手表小工具，从“做题”走向“创造工具”。'
 return {
  period:start+' 至 '+today(),
  attempts:thisWeek.length,
  prevAttempts:prevWeek.length,
  delta,
  focusMins,
  listenCount,
  teachCount,
  openFlags,
  resolvedFlags,
  mastered,
  needsCount:needs.length,
  streakDays:st.days,
  freezes:st.freezes,
  points:pts,
  creations,
  highlight,
  nextStep
 }
}

export function digestHtml(p,state={}){
 const d=weeklyDigest(p,state)
 const name=esc(p.name||'同学')
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>SAIL 本周成长周报 · ${name}</title>
<style>body{font:16px/1.7 system-ui,-apple-system,sans-serif;max-width:640px;margin:32px auto;padding:0 20px;background:#faf7f4;color:#2c2530}
.hero{background:linear-gradient(125deg,#fff0f4,#f2e8fc);border-radius:22px;padding:24px 26px;margin-bottom:18px}
.hero small{color:#7c4f7f;font-weight:600}.hero h1{margin:6px 0 10px;font-size:24px;color:#3d1f3e}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:16px 0}
.card{background:#fff;border-radius:16px;padding:16px 18px;border:1px solid #eee4ee}
.card small{color:#73667a;display:block}.card strong{font-size:24px;color:#7a3380}
.tip{background:#f3fbf7;border:1px solid #d4efe3;border-radius:16px;padding:18px 20px;margin-top:16px}
.foot{color:#85778c;font-size:13px;margin-top:20px;text-align:center}</style>
<section class="hero"><small>SAIL 无焦虑成长周报 · ${esc(d.period)}</small><h1>${name}的本周高光</h1><p>${esc(d.highlight)}</p></section>
<div class="grid">
<div class="card"><small>本周自主练习</small><strong>${d.attempts} 题次</strong><small>${d.delta>=0?'较上周 +'+d.delta+' 题次':'保持轻松节奏'}</small></div>
<div class="card"><small>连续航海与专注</small><strong>${d.streakDays} 天 / ${d.focusMins} 分钟</strong><small>无屏护眼听练 ${d.listenCount} 次 · 护航卡 ${d.freezes} 张</small></div>
<div class="card"><small>亲子「讲给家人听」</small><strong>${d.teachCount} 次</strong><small>不录音不打分 · 费曼复述</small></div>
<div class="card"><small>攻克卡壳与积分</small><strong>${d.resolvedFlags+d.mastered} 项</strong><small>当前航海积分 ${d.points} 分</small></div>
</div>
<section class="tip"><b>下周 1 件 5 分钟陪伴小事</b><p>${esc(d.nextStep)}</p></section>
<p class="foot">本报告仅关注孩子自身的纵向微进步与学习习惯，不做横向排名，不含原始隐私输入。</p></html>`
}
