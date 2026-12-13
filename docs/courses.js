import {editions,unitName} from './catalog.js?v=school2'
import {mathModes,decks,types,makeApp} from './model.js?v=school2'
import {btn,icon,select,esc} from './ui.js'

const english=deck=>makeApp('words',{
 deck,goal:6,name:decks[deck]?.title||decks[deck]?.name.split(' · ')[0]||'本课单词',
 steps:decks[deck]?.rows?.some(r=>r[2])?['meaning','cloze']:['meaning','spell'],
 context:'sentence',focus:'weak'
})
const arithmetic=(deck,mode)=>makeApp('math',{
 deck,mode,goal:8,name:decks[deck]?.topic?decks[deck].name.split(' · ')[0]:(deck==='decimal'?'小数':'整数')+types.math.modes[mode],focus:'weak'
})
export function startCourses(p){
 p.courses??={}
 const c=p.courses.words
 if(c?.deck==='earth'&&c.unit==='Unit 6 · 保护地球')c.unit=unitName(editions.sh,5)
 for(const app of p.apps){
  if(app.deck==='earth'&&['保护地球','地球英语 · Unit 6'].includes(app.name))app.name=decks.earth.title
 }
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
 if(unit&&d.endsWith(unit))return [book,unit].filter(Boolean).join(' · ')
 return [book,unit,d].filter(Boolean).join(' · ')
}
export function courseApp(p,type){
 if(!p.courses[type])return null
 const {deck,mode}=p.courses[type]
 if(type==='math')return arithmetic(deck,mode)
 const a=english(deck)
 if(p.decks[deck]){
  a.name=p.decks[deck].name.slice(0,12)+'练习'
  if(p.decks[deck].rows.some(r=>r[2]))a.steps=['meaning','cloze']
 }
 return a
}
export function setCourses(p,data,only=''){
 const next=only?{...p.courses}:{}
 for(const type of only?[only]:['words','math']){
  const deck=data[type+'Deck'],book=data[type+'Book']?.trim()||'',unit=data[type+'Unit']?.trim()||''
  if(!deck&&!book&&!unit)continue
  if((decks[deck]||p.decks[deck])?.type!==type)throw Error(type==='words'?'请选择英语单元或本课词表。':'请选择数学单元或出题范围。')
  next[type]={deck,book,unit}
  if(type==='math'){
   if(!Object.hasOwn(mathModes(deck),data.mathMode))throw Error('请选择数学练习类型。')
   next.math.mode=data.mathMode
  }
 }
 if(!Object.keys(next).length||(only&&!next[only]))throw Error('请至少选择一份学习资料，或取消返回。')
 p.courses=next
 const selected=Object.keys(next).map(type=>p.apps.find(a=>a.type===type&&matchesCourse(p,a))||courseApp(p,type))
 p.apps=[...selected,...p.apps.filter(a=>!selected.includes(a))]
 delete p.pin
}
export function courseType(text,p){
 const compact=s=>s.replace(/\s+/g,'').toLowerCase()
 const unit=s=>s?.match(/unit\s*0?(\d+)/i)?.[1]
 if(unit(text)&&unit(text)===unit(p?.courses?.words?.unit)&&!/数学|小数/.test(text))return 'words'
 const matching=Object.entries(p?.courses||{}).filter(([,c])=>c.unit&&compact(text).includes(compact(c.unit)))
 if(matching.length===1&&!(/数学|小数/.test(text)&&matching[0][0]==='words')&&!(/英语|单词/.test(text)&&matching[0][0]==='math'))return matching[0][0]
 if(!/本课|本单元|这(?:节|一)?课|这个单元|(?:现在|当前)的?(单元|教材|课)|我的(教材|课本)|今天学的|课内|这本书/.test(text))return
 if(/数学|口算|计算|小数|[乘除加减]法/.test(text))return 'math'
 if(/英语|单词|英语课|英文|词汇|选义|拼写|听写|填词|背词/.test(text))return 'words'
 return 'choose'
}
function shelf(t,c){
 const books=Object.entries(editions).filter(([,b])=>b.type===t)
 const id=books.find(([,b])=>b.name===c.book)?.[0]
 const opts=Object.fromEntries(books.map(([k,b])=>[k,b.name]))
 return `<div class="catalogPick"><label>五上教材目录<select data-edition="${t}">${select({'':'自定义或选择版本',...opts},id)}</select></label><label>单元主题<select data-topic="${t}" ${id?'required':''}>${units(id,c.unit)}</select></label></div>`
}
function units(id,value){
 const b=editions[id]
 const options=(b?.units||[]).map((_,i)=>unitName(b,i))
 const index=options.indexOf(value)
 return '<option value="">选择单元</option>'+select(Object.fromEntries(options.entries()),String(index))
}
export function bindShelf(f){
 const math=()=>{
  const key=f.elements.mathDeck.value
  f.elements.mathMode.innerHTML=select(key?{'':'选择题型',...mathModes(key)}:{'':'请先选择出题范围'},'')
  if(decks[key]?.topic)f.elements.mathMode.value='apply'
 }
 if(f.elements.mathDeck)f.elements.mathDeck.onchange=math
 for(const choice of f.querySelectorAll('[data-edition]')){
  const t=choice.dataset.edition
  const topic=f.querySelector('[data-topic="'+t+'"]')
  choice.onchange=()=>{
   topic.innerHTML=units(choice.value)
   topic.required=!!choice.value
   f.elements[t+'Book'].value=editions[choice.value]?.name||''
   topic.onchange()
  }
  topic.onchange=()=>{
   const b=editions[choice.value],i=topic.value===''?-1:Number(topic.value)
   if(!b||i<0){
    f.elements[t+'Unit'].value=''
    f.elements[t+'Deck'].value=''
    if(t==='math')math()
    return
   }
   const [deck,mode]=b.keys[i].split(':')
   f.elements[t+'Book'].value=b.name
   f.elements[t+'Unit'].value=unitName(b,i)
   f.elements[t+'Deck'].value=deck
   if(t==='math'){math();f.elements.mathMode.value=mode||'apply'}
  }
 }
}
export function textbookForm(p,online=false,only=''){
 const data=Object.fromEntries((only?[only]:['words','math']).map(type=>[type,p.courses[type]||{}]))
 return `<form id="books">
 <p>${only?'请先为课堂选择'+types[only].subject+'资料。':'可以只选一门课。'}选择版本和单元，或手动关联自己的资料。</p>
 ${online?btn('scan:textbook',icon('image',16)+'识别封面、目录或英语词表','soft'):''}
 ${Object.entries(data).map(([t,c])=>{
 const words=t==='words',options=Object.fromEntries(Object.entries({...decks,...p.decks}).filter(([,d])=>d.type===t).map(([k,d])=>[k,d.name]))
 return `<fieldset><legend>${icon(types[t].icon,17)} ${types[t].subject}</legend>${shelf(t,c)}
 <div class="fields"><label>教材版本与册次<input name="${t}Book" maxlength="30" value="${esc(c.book||'')}" placeholder="按封面填写"></label>
 <label>当前单元<input name="${t}Unit" maxlength="96" value="${esc(c.unit||'')}" placeholder="${words?'例如 Unit 6':'例如 小数除法'}"></label></div>
 <div class="${words?'':'fields'}"><label>${words?'本课词表':'出题范围'}<select name="${t}Deck">${select({'':'选择资料',...options},c.deck)}</select></label>
 ${words?'':'<label>运算类型<select name="mathMode">'+select(c.deck?{'':'选择题型',...mathModes(c.deck)}:{'':'请先选择出题范围'},c.mode)+'</select></label>'}</div>
 </fieldset>`
 }).join('')}
 <small>目录按 2026 秋主题整理，练习为自编示例。请对照手中的课本确认。</small>
 <div class="actions">${btn('close','取消','text')}<button class="primary">保存并更新首页</button></div></form>`
}
