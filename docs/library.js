import {screenText,messages} from './guardian.js'
import {btn,icon,esc,select,head,empty,ib} from './ui.js'
import {decks,types,pool,makeApp} from './model.js?v=school2'
import {extract,readFile} from './importer.js?v=school2'
const formats={words:'英语词表',poem:'古诗接句',cards:'问答闪卡'}
const samples={
 words:'garden 花园\ntake off 起飞\nplayground 操场',
 poem:'海上生明月，天涯共此时。\n春眠不觉晓，处处闻啼鸟。',
 cards:'地球的卫星？月球\n太阳从【东方】升起'
}
function collection(p,tab){
 const list=tab==='stars'?(p.stars||[]):Object.values(p.notes||{}).reverse()
 if(!list.length)return empty(tab==='stars'?'答题时点「收藏」，就能在这里集中复习。':'答题时点「记笔记」，把自己的解题方法留在这里。')
 return list.map((item,i)=>{
  const a=p.apps.find(x=>x.deck===item.deck&&x.id===item.id)||p.apps.find(x=>x.deck===item.deck)
  return `<div class="row searchable"><div class="grow"><b>${esc(item.row[0])}</b>　${esc(item.row[1])}
  ${item.text?`<p class="memo">${esc(item.text)}</p>`:''}<small>${item.day} · ${esc(a?.name||'历史练习')}</small></div>
  ${a?btn('recallItem:'+i,'练习','soft'):''}${ib('dropItem:'+i,'trash-2',tab==='stars'?'取消收藏':'删除笔记','plain')}</div>`
 }).join('')
}
export function library(p,tab){
 const options={decks:'全部资料',mine:'我的资料',stars:'收藏',notes:'笔记'}
 const rows=Object.entries({...p.decks,...decks}).filter(([id])=>tab!=='mine'||!decks[id]).map(([id,d])=>`
 <div class="row searchable"><div class="tile ${d.type}">${icon(types[d.type].icon,23)}</div>
 <div class="grow"><b>${esc(d.name)}</b><small>${types[d.type].subject} · ${d.rows?.length||64} 条 · ${decks[id]?'内置':'我的资料'}</small></div>
 ${btn('inspect:'+id,'查看','text')}${btn('use:'+id,'创建练习','soft')}</div>`).join('')
 return head('我的知识库',btn('import',icon('file-up',18)+'导入资料','primary'))+
 `<div class="filterBar"><div class="tabs">${Object.entries(options).map(([k,v])=>btn('libraryTab:'+k,v,tab===k?'soft':'')).join('')}</div>
 <div class="find">${icon('search',17)}<input id="find" placeholder="搜索资料、题目或笔记" aria-label="搜索资料、题目或笔记"></div></div>
 <div class="panel">${['stars','notes'].includes(tab)?collection(p,tab):rows||empty('还没有个人资料。导入词表、诗句或问答，制作自己的练习。')}<p hidden class="nothing">没有匹配的内容，换个关键词试试。</p></div>`
}
export function filterRows(input){
 const term=input.value.trim().toLowerCase()
 const container=input.closest('dialog,main')
 let count=0
 for(const row of container.querySelectorAll('.searchable')){
  row.hidden=!row.textContent.toLowerCase().includes(term)
  if(!row.hidden)count++
 }
 container.querySelector('.nothing').hidden=!term||count>0
}
export function showImport(modal,d,toast){
 const type=d?.type||'words'
 modal(d?'编辑资料':'导入学习资料',`<form id="import">
 <div class="fields"><label>资料名称<input name="name" required maxlength="20" placeholder="例如，Unit 3" value="${esc(d?.name||'')}"></label>
 <label>转换成<select name="format" ${d?'disabled':''}>${select(formats,type)}</select></label></div>
 <label class="filebox">${icon('file-up')} 从本机选择文件<input type="file" id="file" accept=".pdf,.docx,.xlsx,.csv,.tsv,.md,.txt"></label>
 <small>支持文字版 PDF 前 20 页、Word、Excel 首张表及 CSV、TXT，最多 12 MB。原文件留在本机。</small>
 <label>粘贴或修改内容<textarea rows="5" name="content" required maxlength="50000" placeholder="${samples[type]}">${esc(d?.rows.map(r=>r.join('\t')).join('\n')||'')}</textarea></label>
 <div class="title">${btn('sample','填入示例','text')}${btn('normalize','整理成可编辑的两列','text')}</div>
 <div id="extracted"></div>
 <div class="actions"><button class="primary">${d?'保存修改':'保存资料'}</button></div></form>`)
 const f=document.querySelector('#import'),input=f.elements.content,sel=f.elements.format
 function update(){
  const {rows,skipped}=extract(input.value,sel.value)
  const out=document.querySelector('#extracted')
  if(!out)return
  const risk=screenText(input.value)
  if(risk){out.textContent=messages[risk][1];return}
  out.innerHTML=`<b>核对预览 · ${rows.length} 条</b> ${skipped?`<small class="bad">忽略 ${skipped} 条重复、不完整或超限的内容</small>`:''}
  ${rows.slice(0,4).map(r=>`<div class="pair"><span>${esc(r[0])}</span><span>${esc(r[1])}</span></div>`).join('')}
  ${rows.length>4?'<small>仅展示前 4 条。整理后可以在上方逐行核对。</small>':''}
  ${!rows.length?'<small>每行一组，前后用空格、逗号或制表符隔开。最多 300 条。</small>':''}`
 }
 input.oninput=update;sel.onchange=()=>{input.placeholder=samples[sel.value];update()}
 f.querySelector('[data-act="sample"]').onclick=()=>{if(input.value.trim()){input.value+='\n'}input.value+=samples[sel.value];update()}
 f.querySelector('[data-act="normalize"]').onclick=()=>{
  const {rows}=extract(input.value,sel.value)
  if(!rows.length)return toast('请先输入题目和答案。')
  input.value=rows.map(r=>r.join('\t')).join('\n');update()
 }
 f.querySelector('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  const submit=f.querySelector('button.primary')
  submit.disabled=true;submit.textContent='正在读取…'
  try{
   const content=await readFile(file)
   if(!f.isConnected)return
   const risk=screenText(content)
   if(risk){toast(messages[risk][1]);return}
   input.value=(input.value.trim()?input.value+'\n':'')+content
   if(!f.elements.name.value)f.elements.name.value=file.name.replace(/\.[^.]+$/,'').slice(0,20)
   update()
  }catch(error){toast(error.message.length>60?'读取失败，请改用粘贴文字。':error.message)}
  finally{submit.disabled=false;submit.textContent='保存资料'}
 }
 update()
}
export function inspectBody(id,d,p){
 const rows=d.rows||pool(makeApp('math',{deck:id}),p)
 return `<div class="title">${d.rows?rows.length+' 条':'乘法示例'}${btn('use:'+id,'用这份资料创建','soft')}</div>
 ${!decks[id]?`<div class="actions deckActions">${btn('editDeck:'+id,'编辑','text')}${btn('deleteDeck:'+id,'删除','danger')}</div>`:''}
 <div class="find">${icon('search',16)}<input id="find" placeholder="搜索内容" aria-label="搜索内容"></div>
 ${rows.map((r,i)=>`<div class="row searchable"><div class="grow"><b>${esc(r[0])}</b>${r[2]?`<small>${esc(r[2])}</small>`:''}</div>${esc(r[1])}${ib('sayRow:'+i,'volume-2','朗读','plain')}</div>`).join('')}
 <p hidden class="nothing">没有匹配的内容。</p>`
}
