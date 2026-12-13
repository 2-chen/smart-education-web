import {screenText,projectRisk,messages} from './guardian.js'
import {calculate,validateProject} from './program.js'

// Only this fixed runtime executes. Project fields always enter through textContent.
function run(model,calculate,screenText){
 const {project,mode,initial}=model
 const $=sel=>document.querySelector(sel)
 const root=$('main'),vars={},pages={},notes=Object.create(null),ticks={}
 const send=(kind,value)=>parent.postMessage({kind,value},'*')
 let active,first
 const value=text=>text.replace(/\{(\w+)\}/g,(_,k)=>Object.hasOwn(vars,k)?String(vars[k]):'…')
 for(const [i,line] of project.lines.entries()){
  const [op,a,b,...params]=line.split('|')
  if(op==='var')vars[a]=+b
  else if(op==='page'){active=a;first??=a;pages[a]={title:b,items:[]}}
  else pages[active].items.push({op,args:[a,b,...params],i})
 }
 active=first
 const fresh={...vars}
 if(initial){
  for(const k of Object.keys(vars))if(Number.isFinite(initial.vars?.[k]))vars[k]=initial.vars[k]
  if(Object.hasOwn(pages,initial.page))active=initial.page
  for(const [key,v] of Object.entries(initial.notes||{}))if(/^[a-zA-Z]\w{0,23}$/.test(key)&&typeof v==='string'&&!screenText(v))notes[key]=v.slice(0,300)
 }
 const calc=exp=>calculate(exp,vars)
 const save=()=>send('memory',{vars,page:active,notes})
 const speak=line=>send('speak',value(line))
 const checkText=text=>{const code=screenText(text);if(code)send('hold',code);return !code}
 const el=(tag,text='',to=root)=>{
  const n=document.createElement(tag)
  n.textContent=text;to.append(n)
  return n
 }
 function draw(){
  const page=pages[active],old=root.scrollTop
  if(!checkText(page.items.flatMap(x=>x.args.filter(Boolean).map(value)).join('\n'))){root.replaceChildren();return}
  const prev=document.activeElement?.id
  root.replaceChildren()
  const title=el('header',page.title)
  if(active!==first)el('button','返回首页',title).onclick=()=>{active=first;save();draw()}
  const say=[]
  for(const {op,args,i} of page.items){
   const [a,b,c,d]=args
   try{
    if(op==='hero'){
     const n=el('section')
     el('div',a,n);el('h1',value(b),n);el('p',value(c),n)
     say.push(value(b),value(c))
    }
    if(op==='text'){el('p',value(a));say.push(value(a))}
    if(op==='talk'){
     el('button','◖))　'+value(a)).onclick=()=>speak(a)
     say.push(value(a))
    }
    if(op==='stat'||op==='bar'){
     const field=el('article',value(a))
     const v=calc(b)
     el('b',v+(op==='stat'?' '+value(c):''),field)
     if(op==='bar'){
      const bar=el('progress','',field);bar.max=calc(c);bar.value=v
     }
     say.push(value(a)+' '+v+(op==='stat'?c:''))
    }
    if(op==='slider'){
     const label=el('label',value(b))
     el('b',vars[a],label)
     const input=el('input','',label)
     input.type='range';input.min=+c;input.max=+d;input.value=vars[a];input.id='r'+i
     input.oninput=()=>{
      vars[a]=+input.value
      label.querySelector('b').textContent=input.value
      for(const n of root.querySelectorAll('[data-refresh]'))n.refresh()
     }
     input.onchange=()=>{save();draw()}
    }
    if(op==='button'){
     el('button',value(a)).onclick=()=>{
      for(const action of b.split(';').map(v=>v.trim())){
       const [cmd,key,...rest]=action.split(' ')
       if(cmd==='go'){send('stop');active=key}
       if(cmd==='reset')reset()
       if(cmd==='set')try{vars[key]=calc(rest.join(' '))}catch{el('p','请检查输入的数字。');return}
       if(cmd==='say')speak(action.slice(4))
      }
      save();draw()
     }
    }
    if(op==='ask'){
     const form=el('form')
     el('strong',value(a),form)
     const input=el('input','',form);input.required=true;input.maxLength=100;input.placeholder='写下你的答案';input.autocomplete='off'
     const check=el('button','核对',form)
     check.type='button'
     input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();check.click()}}
     const hint=el('small','',form)
     check.onclick=()=>{
      if(!input.value.trim())return input.reportValidity()
      if(!checkText(input.value)){input.value='';return}
      let right
      try{right=b.startsWith('=')?String(calc(b.slice(1))):value(b)}catch{hint.textContent='请先调整数字。';return}
      const v=input.value.trim().toLowerCase()
      const ok=v===right.trim().toLowerCase()||!!v&&Number.isFinite(+v)&&Number.isFinite(+right)&&+right===+v
      hint.textContent=ok?'答对了！':'再想一想。'+value(c)
      if(ok)form.querySelector('button').disabled=true
      const context=b.startsWith('=')?page.items.filter(x=>x.op==='slider'&&b.match(/[a-zA-Z]\w*/g)?.includes(x.args[0])).map(x=>x.args[1]+' '+vars[x.args[0]]).join('，'):''
      send('answer',{question:(context?context+'。':'')+value(a),right,hint:value(c),ok,ref:i})
     }
     say.push(value(a))
    }
    if(op==='card'){
     const box=el('details')
     el('summary',value(a)+'　＋',box);el('p',value(b),box)
     say.push(value(a),value(b))
    }
    if(op==='note'||op==='check'){
     const label=el('label',value(b))
     const n=el(op==='note'?'textarea':'input','',label)
     if(op==='check'){n.type='checkbox';n.checked=notes[a]==='yes'}
     else{n.value=notes[a]||'';n.maxLength=300}
     n.oninput=()=>{if(op==='note'&&!checkText(n.value)){n.value='';delete notes[a];save();return}notes[a]=op==='check'?(n.checked?'yes':'no'):n.value;save()}
    }
    if(op==='clock'){
     const timer=el('button')
     const display=()=>{timer.textContent=b+' · '+(ticks[i]?Math.max(0,Math.ceil((ticks[i]-Date.now())/1000))+' 秒　停止':'开始 '+a+' 秒')}
     timer.onclick=()=>{ticks[i]=ticks[i]?0:Date.now()+a*1000;display()}
     timer.tick=()=>{if(ticks[i]&&ticks[i]<=Date.now()){timer.textContent='时间到啦 · '+b;ticks[i]=0}else if(ticks[i])display()}
     display()
    }
    if(op==='plot'){
     const n=el('canvas');n.width=640;n.height=300
     const ctx=n.getContext('2d')
     ctx.strokeStyle='#b18aae';ctx.lineWidth=1;ctx.beginPath()
     for(let j=0;j<640;j+=32){ctx.moveTo(j,0);ctx.lineTo(j,300);ctx.moveTo(0,150+j);ctx.lineTo(640,150+j);ctx.moveTo(0,150-j);ctx.lineTo(640,150-j)}
     ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#9a76aa';ctx.beginPath();ctx.moveTo(0,150);ctx.lineTo(640,150);ctx.moveTo(320,0);ctx.lineTo(320,300);ctx.stroke()
     ctx.strokeStyle='#dc3984';ctx.lineWidth=5;ctx.beginPath()
     for(let j=0;j<=640;j+=2)try{ctx.lineTo(j,150-32*calculate(a,{...vars,x:(j-320)/32}))}catch{}
     ctx.stroke()
    }
    if(['stat','bar'].includes(op)){
     const n=root.lastChild
     n.dataset.refresh='1'
     n.refresh=()=>{
      try{const v=calc(b);n.querySelector('b').textContent=v+(op==='stat'?' '+value(c):'');if(op==='bar')n.querySelector('progress').value=v}catch{}
     }
    }
   }catch{el('p','这里需要调整数字。')}
  }
  if(['bear','audio'].includes(mode)&&say.length){
   const read=el('button','▶　听这一页')
   read.onclick=()=>send('read',say.slice(0,12))
   title.after(read)
  }
  root.scrollTop=active===root.dataset.last?old:0;root.dataset.last=active
  if(prev)document.getElementById(prev)?.focus({preventScroll:true})
 }
 function reset(){
  Object.assign(vars,fresh);active=first
  for(const bag of [ticks,notes])for(const key of Object.keys(bag))delete bag[key]
 }
 $('footer button').onclick=()=>{reset();save();draw();send('stop')}
 setInterval(()=>root.querySelectorAll('button').forEach(b=>b.tick?.()),400)
 draw()
}
const styles=`
 *{box-sizing:border-box} body{margin:0;--accent:#9d347f;--pale:#ffedf7;--ink:#3b2247;--base:#fffafc;--paper:#fff;font:15px/1.55 system-ui,sans-serif;color:var(--ink);background:var(--base);overflow-wrap:anywhere}
 body.space{--accent:#7444c1;--base:#201d43;--paper:#35305b;--ink:#fff;--pale:#3f366b}
 body.sun{--accent:#af4c26;--pale:#ffebcd;--base:#fff9ed;--ink:#643522}
 body.ocean{--accent:#5255b8;--pale:#e2eaff;--base:#f5f8ff;--ink:#272866}
 main{padding:16px clamp(12px,5vw,30px);height:calc(100dvh - 44px);overflow:auto;scrollbar-width:thin}
 main>*{margin:0 0 11px} header{font-weight:600;display:flex;align-items:center;justify-content:space-between}
 section{background:radial-gradient(circle at 12% 5%,#e78ebb33,transparent 55%),var(--pale);border-radius:22px;text-align:center;padding:16px}
 section div{font-size:50px;line-height:1.3} h1{margin:5px 0;font-size:23px}section p{margin:0;font-size:14px}
 article,details,form,label{display:block;border-radius:15px;padding:13px 16px;background:var(--paper);box-shadow:0 2px 10px #5735780d}
 b{float:right} p{white-space:pre-wrap}summary{cursor:pointer}
 input,textarea,button{color:inherit;font:inherit;border:0;accent-color:var(--accent)}
 input:not([type=checkbox]),textarea{padding:9px;background:var(--base);border-radius:10px;width:100%;margin:9px 0}
 input[type=checkbox]{float:right;width:20px;height:20px}
 input[type=range]{display:block;padding:0} button{font-weight:600;color:white;background:var(--accent);border-radius:13px;cursor:pointer;padding:11px 14px;width:100%}
 button:hover{filter:brightness(1.1)}button:disabled{opacity:.45} header button,footer button{background:none;width:auto;color:inherit;padding:2px;font-size:13px}
 progress,canvas{width:100%;display:block;accent-color:var(--accent)} small{display:block;font-size:14px;margin-top:7px}footer{text-align:center;padding:7px}
 @media(max-width:280px){body{font-size:13px}section{padding:8px}section div{font-size:30px}h1{font-size:17px}section p{font-size:12px}button,label,article{padding:8px}}
`
export function mountStage(holder,project,mode,initial,handler){
 const risk=projectRisk(project)
 if(risk)throw Error(messages[risk][1])
 const frame=document.createElement('iframe')
 frame.setAttribute('sandbox','allow-scripts')
 frame.setAttribute('title','作品实时预览')
 frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; autoplay 'none'")
 const payload=JSON.stringify({project:validateProject(project),mode,initial}).replaceAll('<','\\u003c')
 frame.srcdoc=`<!doctype html><html lang="zh"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><style>${styles}</style><body class="${project.theme}"><main></main><footer><button>重新开始</button></footer><script>${calculate.toString()};(${run.toString()})(${payload},calculate,${screenText.toString()})<\/script></body></html>`
 const listen=e=>{if(frame.isConnected&&e.source===frame.contentWindow&&e.origin==='null')handler(e.data)}
 window.addEventListener('message',listen)
 holder.replaceChildren(frame)
 return ()=>{window.removeEventListener('message',listen);frame.remove()}
}
