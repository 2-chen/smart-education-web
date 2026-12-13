// An arithmetic grammar, with no dynamic evaluation or access to the host environment.
export function calculate(input,vars){
 const text=String(input).replace(/\s+/g,'')
 if(!text||text.length>90)throw Error('算式长度不合适')
 const tokens=text.match(/\d+(?:\.\d+)?|[a-zA-Z][\w]*|[()+*/%\-]/g)||[]
 if(tokens.join('')!==text)throw Error('算式只能用数字、变量和四则运算')
 let pos=0
 function atom(){
  const t=tokens[pos++]
  if(t==='-')return -atom()
  if(t==='+')return atom()
  if(t==='('){
   const v=add()
   if(tokens[pos++]!==')')throw Error('请补全括号')
   return v
  }
  if(t&&/^\d/.test(t))return Number(t)
  if(t&&Object.hasOwn(vars,t))return vars[t]
  throw Error('请检查变量名和算式')
 }
 function product(){
  let v=atom()
  while(['*','/','%'].includes(tokens[pos])){
   const op=tokens[pos++],n=atom()
   v=op==='*'?v*n:op==='/'?v/n:v%n
  }
  return v
 }
 function add(){
  let v=product()
  while(['+','-'].includes(tokens[pos]))v+=tokens[pos++]==='+'?product():-product()
  return v
 }
 const value=add()
 if(pos!==tokens.length||!Number.isFinite(value)||Math.abs(value)>1e10)throw Error('请调整数字，检查是否除以零')
 return Math.round(value*10000)/10000
}
export function validateProject({title,icon,theme,lines}){
 const clean=(v,len)=>typeof v==='string'&&v.trim().length&&v.length<=len&&!/[<>\r\n]|https?:|www\.|@|\d{8}|sk-[\w-]{12}/i.test(v)
 const fail=msg=>{throw Error(msg)}
 if(!clean(title,42)||!clean(icon,14)||!['berry','ocean','space','sun'].includes(theme)||!Array.isArray(lines)||lines.length<2||lines.length>72||!lines.every(l=>clean(l,340)))fail('请检查作品标题、主题和指令长度')
 const sizes={var:2,page:2,hero:3,text:1,stat:3,bar:3,slider:4,button:2,talk:1,ask:3,card:2,plot:1,note:2,check:2,clock:2}
 const parts=lines.map(line=>line.split('|').map(s=>s.trim()))
 const ids=new Set(),targets=[],vars={},names=/^[a-zA-Z][\w]{0,23}$/
 let count=0
 for(const [i,[op,...f]] of parts.entries()){
  const [a,b,c,d]=f
  const bad=()=>fail('第 '+(i+1)+' 行指令不完整，请检查 '+op)
  if(!Object.hasOwn(sizes,op)||!a||f.length!==sizes[op])bad()
  if(op==='var'){
   if(!names.test(a)||Object.hasOwn(vars,a)||!Number.isFinite(+b)||Math.abs(+b)>1e9)bad()
   vars[a]=+b;continue
  }
  if(op==='page'){
   if(!names.test(a)||ids.has(a)||!b||ids.size>=8||ids.size&&!count)bad()
   ids.add(a);count=0;continue
  }
  if(!ids.size)bad()
  count++
  if(op==='slider'&&(!Object.hasOwn(vars,a)||!Number.isInteger(+c)||!Number.isInteger(+d)||+c>=+d||+d-+c>100000||vars[a]<+c||vars[a]>+d))bad()
  if(op==='clock'&&(!Number.isInteger(+a)||+a<1||+a>1800))bad()
  if(['note','check'].includes(op)&&!names.test(a))bad()
  if(op==='stat'||op==='bar')calculate(b,vars)
  if(op==='bar'&&calculate(c,vars)<=0)bad()
  if(op==='plot')calculate(a,{...vars,x:1})
  if(op==='ask'&&!b)bad()
  if(op==='ask'&&b.startsWith('='))calculate(b.slice(1),vars)
  if(op==='button'){
   for(const action of b.split(';').map(t=>t.trim()).filter(Boolean)){
    if(action==='reset'||/^say .+/.test(action))continue
    const [,cmd,key,expr]=action.match(/^(go|set) (\w+)(?: (.+))?$/)||[]
    if(cmd==='go'&&!expr)targets.push(key)
    else if(cmd==='set'&&Object.hasOwn(vars,key)&&expr)calculate(expr,vars)
    else bad()
   }
   if(!b)bad()
  }
 }
 if(!ids.size||!count||targets.some(id=>!ids.has(id)))fail('请检查页面名称和跳转目标')
 return {title:title.trim(),icon:icon.trim(),theme,lines:parts.map(x=>x.join('|'))}
}
export const version=(project,label)=>({project:validateProject(project),label:String(label).slice(0,56),date:Date.now()})
export function revise(work,project,label){
 const entry=version(project,label)
 if(JSON.stringify(work.history.at(-1)?.project)===JSON.stringify(entry.project))return false
 work.history=[...work.history.slice(-11),entry]
 return true
}
