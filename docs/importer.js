// Files stay in this browser. Extract only text from a bounded set of pages or cells.
async function pdfText(file){
 const pdfjs=await import('./vendor/pdf.js')
 pdfjs.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.js',import.meta.url).href
 const loading=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useSystemFonts:false})
 try{
  const pdf=await loading.promise
  const lines=[]
  for(let i=1;i<=Math.min(20,pdf.numPages);i++){
   const page=await pdf.getPage(i)
   const text=await page.getTextContent()
   let line='',lastY
   for(const item of text.items){
    if(!('str' in item))continue
    const y=item.transform[5]
    if(line&&Math.abs(lastY-y)>4){lines.push(line);line=''}
    line+=item.str
    if(item.hasEOL){lines.push(line);line=''}
    lastY=y
   }
   if(line)lines.push(line)
   page.cleanup()
  }
  if(!lines.join('').trim())throw new Error('这份 PDF 没有可提取的文字。请先识别扫描件，再粘贴文字。')
  return lines.join('\n')
 }finally{await loading.destroy()}
}
async function officeText(file,wide=false){
 const {unzipSync,strFromU8}=await import('./vendor/fflate.js')
 const buf=new Uint8Array(await file.arrayBuffer())
 let size=0
 const map=unzipSync(buf,{filter(info){
  if(!['word/document.xml','xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(info.name))return false
  size+=info.originalSize
  if(size>8e6)throw new Error('解压后的内容超过 8 MB，请分批导入。')
  return true
 }})
 const xml=key=>new DOMParser().parseFromString(strFromU8(map[key]),'application/xml')
 const all=(doc,tag)=>[...doc.getElementsByTagNameNS('*',tag)]
 const txt=el=>all(el,'t').map(t=>t.textContent).join('')
 if(map['word/document.xml']){
  const doc=xml('word/document.xml')
  const lines=[]
  for(const child of all(doc,'body')[0].children){
   if(child.localName==='tbl')lines.push(...all(child,'tr').map(tr=>all(tr,'tc').map(txt).join('\t')))
   else if(child.localName==='p')lines.push(child.textContent)
  }
  return lines.join('\n')
 }
 if(!map['xl/worksheets/sheet1.xml'])throw new Error('未找到工作表。可把前两列复制到输入框中。')
 const strings=map['xl/sharedStrings.xml']?all(xml('xl/sharedStrings.xml'),'si').map(txt):[]
 return all(xml('xl/worksheets/sheet1.xml'),'row').slice(0,301).map(row=>{
  const columns=[]
  for(const cell of all(row,'c').slice(0,wide?14:3)){
   const ref=cell.getAttribute('r')?.match(/^[A-Z]+/)?.[0]
   const idx=wide&&ref?ref.charCodeAt(0)-65:columns.length
   if(wide&&ref?.length>1)continue
   const value=all(cell,'v')[0]?.textContent
   let s=cell.getAttribute('t')==='s'?strings[+value]:value||txt(cell)
   if(wide&&Number(s)>0&&Number(s)<1){
    const mins=Math.round(Number(s)*1440)
    s=Math.floor(mins/60)+':'+String(mins%60).padStart(2,'0')
   }
   columns[idx]=s
  }
  return columns.join('\t')
 }).join('\n')
}
export async function readFile(file,wide=false){
 if(file.size>12*1024*1024)throw new Error('文件超过 12 MB，请分批导入。')
 const ext=file.name.split('.').pop().toLowerCase()
 const raw=ext==='pdf'?await pdfText(file):['docx','xlsx'].includes(ext)?await officeText(file,wide):await file.text()
 if(!raw.trim())throw new Error('没有读到文字，请粘贴题目和答案。')
 return raw.normalize('NFKC').replace(/^\uFEFF/,'').slice(0,50000)
}
const splitRow=s=>s.split(/\t+|\s*[，,：:|＝=]\s*|\s+[-—–]\s+|\s{2,}/).map(x=>x.trim().replace(/^"|"$/g,'')).filter(Boolean)
export function extract(content,type){
 let rows=[],skipped=0
 const seen=new Set()
 function keep(parts){
  const [front,back,extra]=parts.map(v=>v?.trim())
  const key=front?.toLowerCase()
  if(!front||!back||seen.has(key)||front.length>100||back.length>120||type==='words'&&!/^[a-z][a-z '.-]{0,49}$/i.test(front)||rows.length>=300){skipped++;return}
  rows.push(extra?[front,back,extra.slice(0,130)]:[front,back]);seen.add(key)
 }
 for(const text of content.split(/[\r\n]+/)){
  const s=text.trim().replace(/^\d+[.、)]\s*/,'')
  if(!s)continue
  if(/^(word|英文|单词|题目|问题|上句)[,，\s]+(翻译|中文|释义|meaning|答案|下句)/i.test(s))continue
  if(type==='poem'){
   for(const line of s.split(/[。！？；]/).filter(Boolean))keep(splitRow(line.trim()))
   continue
  }
  if(s.includes('\t')){keep(s.split('\t'));continue}
  if(type==='words'){
   const parts=s.match(/^([A-Za-z][A-Za-z.' -]*?)\s*[,，:：=—|\s]?\s*([\u3400-\u9fff].*)$/)
   if(parts){keep(parts.slice(1));continue}
  }
  if(type==='cards'){
   const qa=s.match(/^(.+?)[?？:：]\s*(.+)$/)
   if(qa){keep(qa.slice(1));continue}
   const gap=s.match(/^(.+?)?【(.+?)】(.*)$/)
   if(gap){keep([(gap[1]||'')+'____'+gap[3],gap[2]]);continue}
   if(!/[，,|=\t]/.test(s)&&s.length>12){
    const i=Math.floor(s.length*.62)
    keep([s.slice(0,i)+'…',s.slice(i)]);continue
   }
  }
  const cols=splitRow(s)
  keep(cols.length>1?cols:s.split(/\s+/))
 }
 return {rows,skipped}
}
