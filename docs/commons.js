import {esc,icon,btn,ib,select,empty} from './ui.js'
import {makeApp,decks,types,styles,orders,periods} from './model.js?v=school2'
import {output,wordings,audiences,planText,unique,defaultMeta,titleOf,nickname,ancestry,priorityRows,focusOptions,snapshot,pack} from './recipes.js?v=school2'

const examples=[
 ['words',{deck:'earth',goal:6,scene:'earth',steps:['meaning','spell']},'spell','first'],
 ['poem',{target:'bear',goal:5,gap:4},'listen','road'],
 ['math',{mode:'times',goal:8,order:'random',focus:'weak'},'review','repeat']
]
export function setup(state){
 for(const p of state.people)p.author??=unique()
 state.shelf??=examples.map(([t,props,why,who],i)=>({
  ...snapshot(makeApp(t,props),'0000000000000000',{why,who}),sample:true,id:'000000000000000'+i
 }))
}
export const deviceIcon={audio:'headphones',bear:'paw-print',watch:'watch',tablet:'tablet'}
export const ideas={audio:'改成耳机听练',spell:'加上拼写',weak:'优先复习错题',large:'改用大字'}
export function planet(n){
 // A tree stands for a distinct item answered correctly in this practice.
 return `<svg class="planet" viewBox="-103 -96 206 192" role="img" aria-label="星球上有 ${n} 棵树">
 <defs><radialGradient id="world" cx="28%" cy="16%" r="90%"><stop stop-color="#fff0fb"/><stop offset=".45" stop-color="#e1b4fa"/><stop offset="1" stop-color="#9972d8"/></radialGradient></defs>
 <circle r="55" fill="url(#world)"/><g fill="#fff5f9" opacity=".82"><path d="M-44 -26Q-29 -48 -10 -44L-12 -31L3 -21L-2 -12L-22 -12L-28 2L-39 -3Z M-20 1L-1 5L4 19L-14 40L-19 21L-27 11Z M16 -24L34 -36L48 -15L37 -4L39 8L27 26L17 9L21 -4L10 -7Z"/></g>
 <path d="M-53 -9C-137 46 60 31 85 -8Q91 -21 54 -18" transform="rotate(-16)" fill="none" stroke="#ffe1f6" stroke-width="4"/>
 ${Array.from({length:n},(_,i)=>`<g transform="rotate(${(i*137.508)%360}) translate(0,-54) scale(${n>26?.45:n>14?.68:1})"><path d="M0 2V-14" stroke="#7c486f" stroke-width="3"/><path d="M-9 -9Q-4 -34 1 -32Q5 -34 10 -9Q1 -5 -9 -9" fill="${i%2?'#db5094':'#8846ac'}"/><path d="M0 -29L2 -10L8 -11Z" fill="#fff" opacity=".35"/></g>`).join('')}
 </svg>`
}
const author=(r,p)=>r.sample?'SAIL 示例':r.external?'外部 · '+nickname(r.author):r.author===p.author?'我':nickname(r.author)
const own=(r,p)=>r.author===p.author&&!r.external
const starred=(r,p)=>p.savedApps?.includes(r.id)
const star=(r,p)=>btn('collect:'+r.id,icon('star',18)+(starred(r,p)?'已收藏':'收藏'),starred(r,p)?'text chosen':'text',`aria-pressed="${!!starred(r,p)}"`)
const device=a=>icon(deviceIcon[a.target],17)+output[a.target]
const line=a=>decks[a.deck].name+' · '+a.goal+' '+types[a.type].unit
export function commons(state,p,tab,subject,offset){
 const visible=state.shelf.filter(r=>!r.hidden)
 const candidates=visible.filter(r=>(tab==='all'||(tab==='saved'?starred(r,p):own(r,p)))&&(subject==='all'||subject===r.app.type))
 const scores=new Map(candidates.map(r=>[r,priorityRows(p,{...r.app,focus:'weak'}).length]))
 if(tab==='all')candidates.sort((a,b)=>Number(!!scores.get(b))-Number(!!scores.get(a)))
 const page=Math.max(0,Math.min(offset,Math.ceil(candidates.length/6)-1))
 const list=candidates.slice(page*6,page*6+6)
 return `<section class="commons">
 <div class="commonsHead"><div><div class="date">SAIL COMMONS</div><h1>同学的学习方法</h1>
 <p>选一个方法试一试，再按自己的习惯改一版。</p>
 ${btn('pickShare',icon('share-2',17)+'分享我的应用','primary')}</div>
 <div class="orbit">${planet(7)}${icon('headphones',30)}${icon('languages',28)}${icon('book-open',28)}</div></div>
 <div class="shelfTools"><div class="tabs">${Object.entries({all:'发现',saved:'我的收藏',mine:'我的分享'}).map(([k,v])=>btn('shelf:'+k,v,k===tab?'soft':'')).join('')}</div>
 <select aria-label="按学科筛选" id="subject">${select({all:'全部学科',words:'英语',poem:'语文',math:'数学',cards:'记忆卡'},subject)}</select></div>
 <div class="shelfGrid">${list.map(r=>{
  const a=r.app
  return `<article class="shelfCard panel"><div class="title"><span class="tag">${device(a)}</span>${star(r,p)}</div>
  <button class="openRecipe" data-act="detail:${r.id}"><strong>${esc(titleOf(r))}</strong><small>${esc(line(a))}</small>
  <span>${planText(a)}</span></button>
  <div class="title"><small>${r.parent?icon('git-fork',15):icon('user-round',15)} ${author(r,p)}</small>
  ${btn('detail:'+r.id,'查看方法'+icon('arrow-right',15),'text')}</div>
  ${scores.get(r)?'<div class="matched">这份资料里有你待复习的题</div>':''}</article>`
 }).join('')}</div>
 ${!list.length?empty(tab==='saved'?'点一下星星，把想试的方法留在这里。':tab==='mine'?'选择自己的应用，分享学习方法。':'这个学科还没有分享。'):''}
 ${candidates.length>6?`<div class="pages">${page?btn('offset:'+(page-1),'上一页','soft'):''} 第 ${page+1} 页 ${(page+1)*6<candidates.length?btn('offset:'+(page+1),'下一页','soft'):''}</div>`:''}
 <div class="shelfFoot">${icon('lock-keyhole',15)} 收藏仅自己可见。当前书架由本浏览器的学习空间共用，也可以复制方法链接给同学。</div>
 </section>`
}
export function publishForm(a){
 const meta=defaultMeta(a)
 return `<form id="publish" data-id="${a.id}" data-deck="${a.deck}"><div class="note"><b>${esc(titleOf({app:a}))}</b><span>${line(a)}</span></div>
 <label>想解决什么问题？<select name="why">${select(wordings,meta.why)}</select></label>
 <label>适合谁？<select name="who">${select(audiences,meta.who)}</select></label>
 <p>练习方法　${planText(a)}<br>使用匿名署名，只分享内置资料和练习设置。原应用名、个人记录和笔记留在自己的空间。</p>
 <div class="actions">${btn('close','取消','text')}<button class="primary">分享到共创社区</button></div></form>`
}
function contribution(before,after){
 if(!before||before.hidden)return ''
 const a=before.app,b=after.app,changes=[]
 if(a.deck!==b.deck)changes.push('换用'+decks[b.deck].name)
 if(a.target!==b.target)changes.push('改用'+output[b.target])
 if(a.focus!==b.focus)changes.push(focusOptions[b.focus])
 if(a.mode!==b.mode||a.steps.join()!==b.steps.join())changes.push((b.steps.length?b.steps:[b.mode]).map(m=>types[b.type].modes[m]).join(' → '))
 if(a.goal!==b.goal)changes.push('每天 '+b.goal+' '+types[b.type].unit)
 if(a.gap!==b.gap)changes.push(b.gap?'停顿 '+b.gap+' 秒':'跟随个人停顿设置')
 if(a.context!==b.context)changes.push(b.context==='sentence'?'加入例句':'只听词义')
 if(a.scene!==b.scene)changes.push(b.scene==='earth'?'加入地球植树':'简洁进度')
 if(a.style!==b.style)changes.push(styles[b.style]+'显示')
 if(a.period!==b.period)changes.push(periods[b.period]+'练习')
 if(a.order!==b.order)changes.push(orders[b.order])
 if(a.adaptive!==b.adaptive||a.interval!==b.interval)changes.push('调整复习规则')
 return changes.length?'<span class="difference">'+esc(changes.join(' · '))+'</span>':''
}
export function details(state,p,r){
 const a=r.app,path=ancestry(state.shelf,r)
 const relatives=[...path,...state.shelf.filter(item=>item.parent===r.id&&!item.hidden)]
 const pending=priorityRows(p,a).length
 return `<div class="recipe"><div class="title"><span class="tag">${device(a)}</span>${star(r,p)}</div>
 <b>${esc(line(a))}</b><p>${wordings[r.why]} · 适合${audiences[r.who]}的同学</p>
 <div class="note">${planText(a)}<small>${focusOptions[a.focus]}${a.focus!=='normal'?(pending?' · 你有 '+pending+' 道待复习':' · 你暂无对应错题，先练新题'):''}</small></div>
 <div class="actions">${btn('trial:'+r.id,icon('play',16)+'试一组','soft')}${btn('shelfWatch:'+r.id,icon('watch',16)+'同步到手表','soft')}${btn('remix:'+r.id,icon('git-fork',17)+'基于此创作','primary')}</div>
 <h3>${relatives.length===1?'创作来源':'这个方法是怎么改的'}</h3><div class="branches">${relatives.map(item=>btn('detail:'+item.id,`<small>${item.hidden?'原版已撤回':author(item,p)}</small>${item.hidden?'':esc(titleOf(item))+contribution(state.shelf.find(t=>t.id===item.parent),item)}`,item===r?'current':'',item.hidden?'disabled':'')).join('')}</div>
 ${r.ideas?.length?'<p>改进建议　'+r.ideas.map(k=>ideas[k]).join('、')+'</p>':''}
 <div class="actions">${btn('link:'+r.id,icon('copy',15)+'复制链接','text')}
 ${own(r,p)?btn('retract:'+r.id,'撤回分享','danger'):r.external?btn('retract:'+r.id,'从本机移除','danger'):btn('suggest:'+r.id,'提改进建议','text')}</div></div>`
}
export function shareLink(state,r){
 const host=typeof location==='undefined'||location.hostname==='127.0.0.1'?'https://zhichao-chang.github.io/smart-education-web/':location.origin+location.pathname
 return host+'#method='+pack(state.shelf.filter(s=>!s.hidden),r)
}
