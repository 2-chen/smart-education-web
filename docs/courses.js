import {decks,types,makeApp} from './model.js?v=courses1'
import {btn,icon,select,esc} from './ui.js'

const english=deck=>makeApp('words',{
 deck,goal:6,name:deck==='earth'?'保护地球':'本课单词',
 steps:decks[deck]?.rows?.some(r=>r[2])?['meaning','cloze']:['meaning','spell'],
 context:'sentence',focus:'weak'
})
const arithmetic=(deck,mode)=>makeApp('math',{
 deck,mode,goal:8,name:(deck==='decimal'?'小数':'整数')+types.math.modes[mode],focus:'weak'
})
export function startCourses(p){
 if(p.courses)return
 const en=english('earth'),math=arithmetic('decimal','divide')
 p.courses={words:{deck:en.deck,book:'',unit:''},math:{deck:math.deck,mode:math.mode,book:'',unit:''}}
 p.apps.unshift(en,math)
}
export function front(p){
 const pins=[p.apps.find(a=>a.id===p.pin),p.apps.find(a=>a.type==='words'),p.apps.find(a=>a.type==='math')]
 return [...new Set([...pins,...p.apps].filter(Boolean))].slice(0,2)
}
export function matchesCourse(p,a){
 const c=p.courses[a.type]
 return c&&c.deck===a.deck&&(a.type!=='math'||a.mode===c.mode)
}
export function source(p,a){
 const d=(decks[a.deck]||p.decks[a.deck]).name
 if(!matchesCourse(p,a))return d
 const {book,unit}=p.courses[a.type]
 return [book,unit,d].filter(Boolean).join(' · ')
}
export function courseApp(p,type){
 const {deck,mode}=p.courses[type]
 if(type==='math')return arithmetic(deck,mode)
 const a=english(deck)
 if(p.decks[deck]){
  a.name=p.decks[deck].name.slice(0,12)+'练习'
  if(p.decks[deck].rows.some(r=>r[2]))a.steps=['meaning','cloze']
 }
 return a
}
export function setCourses(p,data){
 const next={
  words:{deck:data.wordsDeck,book:data.wordsBook.trim(),unit:data.wordsUnit.trim()},
  math:{deck:data.mathDeck,mode:data.mathMode,book:data.mathBook.trim(),unit:data.mathUnit.trim()}
 }
 if((decks[next.words.deck]||p.decks[next.words.deck])?.type!=='words'||decks[next.math.deck]?.type!=='math'||!Object.hasOwn(types.math.modes,data.mathMode))throw Error('请检查资料和题型')
 p.courses=next
 const selected=Object.keys(next).map(type=>p.apps.find(a=>a.type===type&&matchesCourse(p,a))||courseApp(p,type))
 p.apps=[...selected,...p.apps.filter(a=>!selected.includes(a))]
 delete p.pin
}
export function courseType(text,p){
 const compact=s=>s.replace(/\s+/g,'').toLowerCase()
 const matching=Object.entries(p?.courses||{}).filter(([,c])=>c.unit&&compact(text).includes(compact(c.unit)))
 if(matching.length===1&&!(/数学|小数/.test(text)&&matching[0][0]==='words')&&!(/英语|单词/.test(text)&&matching[0][0]==='math'))return matching[0][0]
 if(!/本课|本单元|这(?:节|一)?课|这个单元|(?:现在|当前)的?(单元|教材|课)|我的(教材|课本)|今天学的|课内|这本书/.test(text))return
 if(/数学|口算|计算|小数|[乘除加减]法/.test(text))return 'math'
 if(/英语|单词|英语课|英文|词汇|选义|拼写|听写|填词|背词/.test(text))return 'words'
 return 'choose'
}
export function textbookForm(p){
 const data=p.courses
 return `<form id="books">
 <p>按课本填写版本、册次和单元，再选实际出题用的资料。留空时使用示例，设置只保存在这个学习空间。</p>
 ${Object.entries(data).map(([t,c])=>{
 const words=t==='words',options=Object.fromEntries(Object.entries({...decks,...p.decks}).filter(([,d])=>d.type===t).map(([k,d])=>[k,d.name]))
 return `<fieldset><legend>${icon(types[t].icon,17)} ${types[t].subject}</legend>
 <div class="fields"><label>教材版本与册次<input name="${t}Book" maxlength="30" value="${esc(c.book)}" placeholder="按封面填写"></label>
 <label>当前单元<input name="${t}Unit" maxlength="24" value="${esc(c.unit)}" placeholder="${words?'例如 Unit 6':'例如 小数除法'}"></label></div>
 <div class="${words?'':'fields'}"><label>${words?'本课词表':'出题范围'}<select name="${t}Deck">${select(options,c.deck)}</select></label>
 ${words?'':'<label>运算类型<select name="mathMode">'+select(types.math.modes,c.mode)+'</select></label>'}</div>
 </fieldset>`
 }).join('')}
 <small>自己的词表可以先在知识库导入。修改书名不会下载教材内容。</small>
 <div class="actions">${btn('close','取消','text')}<button class="primary">保存并更新首页</button></div></form>`
}
