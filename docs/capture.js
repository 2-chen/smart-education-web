import {screenText} from './guardian.js'
import {esc,btn,icon,select} from './ui.js'
import {readFile} from './importer.js?v=school2'
import {unique} from './recipes.js?v=school2'
import {record,makeApp} from './model.js?v=school2'

export const local=location.origin==='http://127.0.0.1:8786'
export function scanForm(kind){
 return `<form id="scan" data-kind="${kind}">
 <p>只选需要识别的区域，先遮住姓名、学校、学号和人像。请由监护人确认后发送。</p>
 <label>照片、图片或 PDF（最多 5 页）<input name="files" required multiple type="file" accept="image/jpeg,image/png,image/webp,.pdf,.docx,.xlsx,.txt,.csv"></label>
 <label class="checkbox"><input type="checkbox" required>同意将所选内容发给 OpenAI 识别</label>
 <p>原文件不写入 SAIL 存储，识别后请核对。</p><small role="status"></small>
 <div class="actions">${btn('close','取消','text')}<button class="primary">用 Astra 识别</button></div></form>`
}
async function imagePages(f){
 const canvas=document.createElement('canvas')
 const ctx=canvas.getContext('2d')
 const output=[]
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
  const lib=await import('./vendor/pdf.js')
  lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.js',import.meta.url).href
  const job=lib.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false,useSystemFonts:true})
  try{
   const pdf=await job.promise
   if(pdf.numPages>5)throw Error('请截取需要的页面，每次最多 5 页。')
   for(let i=1;i<=pdf.numPages;i++){
    const page=await pdf.getPage(i),v=page.getViewport({scale:1})
    const viewport=page.getViewport({scale:1750/Math.max(v.width,v.height)})
    canvas.width=viewport.width;canvas.height=viewport.height
    await page.render({canvasContext:ctx,viewport}).promise
    output.push(canvas.toDataURL('image/jpeg',.85))
   }
  }finally{await job.destroy()}
 }else{
  const bitmap=await createImageBitmap(f)
  const scale=Math.min(1,1750/Math.max(bitmap.width,bitmap.height))
  canvas.width=bitmap.width*scale;canvas.height=bitmap.height*scale
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
  output.push(canvas.toDataURL('image/jpeg',.85))
 }
 return output
}
export async function scan(f,band){
 const files=Array.from(f.elements.files.files),kind=f.dataset.kind
 const images=[];let text=''
 if(files.length>5||files.some(file=>file.size>12582912))throw Error('每次最多 5 个文件，单个不超过 12 MB。')
 for(const file of files){
  if(/\.(docx|xlsx|txt|csv)$/i.test(file.name))text+='\n'+await readFile(file,true)
  else images.push(...await imagePages(file))
 }
 if(images.length>5||text.length>15000||images.join('').length>11500000)throw Error('材料过多，请分批识别。')
 if(!f.isConnected||!f.closest('dialog')?.open)return
 if(screenText(text))return {hold:screenText(text)}
 const res=await fetch('/api/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({images,text,kind,band}),signal:AbortSignal.timeout(85000)})
 if(res.status===422)return res.json()
 if(!res.ok)throw Error('识别未完成，请检查材料或稍后重试。')
 return res.json()
}
const subjects=['英语','数学','语文','其他']
export function mistakeForm(online,rows=[{}]){
 return `<form id="outside">
 <p>填写原题，或导入老师批改过的作业。保存后可在错题本里复练。</p>
 <div class="intakeTools">${online?btn('scan:mistakes',icon('image',16)+'拍照或整卷识别','soft'):''}${btn('sheet','导入题目表','soft')}</div>
 ${rows.map((r,i)=>`<fieldset class="paperQuestion">
 <legend><label class="checkbox"><input checked type="checkbox" data-keep> 收录第 ${i+1} 题</label></legend>
 <div class="fields"><label>学科<select data-key="subject">${select(Object.fromEntries(subjects.map(s=>[s,s])),r.subject)}</select></label>
 <label>知识点<input maxlength="30" data-key="skill" value="${esc((r.skill||'').slice(0,30))}" placeholder="如 小数除法"></label></div>
 <label>原题<textarea rows="2" data-key="question" maxlength="350">${esc(r.question||'')}</textarea></label>
 <div class="fields"><label>我的原答案<input maxlength="120" data-key="response" value="${esc(r.response||'')}"></label><label>正确答案<input maxlength="160" data-key="answer" value="${esc(r.answer||'')}"></label></div>
 <label>解题提示<input maxlength="200" data-key="tip" value="${esc(r.tip||'')}"></label>
 </fieldset>`).join('')}
 <div class="actions">${btn('close','取消','text')}<button class="primary">核对并保存</button></div></form>`
}
export function addMistakes(f,p){
 const fields=Array.from(f.querySelectorAll('.paperQuestion')).filter(node=>node.querySelector('[data-keep]').checked)
 const rows=fields.map(node=>Object.fromEntries([...node.querySelectorAll('[data-key]')].map(el=>[el.dataset.key,el.value.trim()])))
 if(!rows.length||rows.some(r=>!r.question||!r.answer))throw Error('请补全勾选题目的题干和正确答案。')
 p.paperDeck??=unique()
 const deck=p.decks[p.paperDeck]??={type:'cards',name:'纸面错题',rows:[]}
 for(const r of rows){
  const row=[r.question,r.answer,r.tip]
  if(!deck.rows.some(x=>x[0]===r.question&&x[1]===r.answer))deck.rows.push(row)
  const a=makeApp('cards',{id:p.paperDeck,deck:p.paperDeck,name:r.subject+' · 纸面错题',mode:'write'})
  record(p,a,row,false,'write',false,{response:r.response,external:true,skill:r.skill||'课外练习',course:r.subject,at:Date.now()})
 }
 return rows.length
}
export function readPaperText(text){
 const rows=text.trim().split(/\r?\n/).map(line=>line.split(/\t|,|，/).map(s=>s.trim())).filter(parts=>parts.length>1&&parts[0]!=='题目').map(([question,answer,response,subject,skill,tip])=>({question,answer,response,subject,skill,tip}))
 if(!rows.length||rows.length>30)throw Error('请提供 1 到 30 道题，每行至少有题目和答案两列。')
 return rows
}
