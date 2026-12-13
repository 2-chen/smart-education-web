import {btn,esc,head,ib,icon,select} from './ui.js'
import {today} from './model.js?v=courses1'
const specs={
 graph:{label:'函数图像',title:'函数实验室',icon:'chart-spline',params:{a:['二次项 a',-4,4,.1,1],b:['一次项 b',-10,10,.1,-2],c:['常数项 c',-10,10,.1,-3],x:['观察点 x',-8,8,.1,2],range:['坐标范围',4,20,1,8]}},
 fraction:{label:'分数比较',title:'分数实验室',icon:'layers',params:{a:['左边的分子',0,16,1,2],b:['左边的分母',1,16,1,3],c:['右边的分子',0,16,1,3],d:['右边的分母',1,16,1,5]}},
 triangle:{label:'勾股定理',title:'直角三角形',icon:'ruler',params:{a:['直角边 a',1,12,.5,3],b:['直角边 b',1,12,.5,4]}},
 motion:{label:'路程与时间',title:'相遇问题',icon:'timer',params:{s:['初始距离（米）',20,400,10,120],u:['甲的速度（米/秒）',1,10,.5,4],v:['乙的速度（米/秒）',1,10,.5,2],t:['经过时间（秒）',0,60,.5,10]}}
}
const initial=k=>Object.fromEntries(Object.entries(specs[k].params).map(([x,v])=>[x,v[4]]))
const round=x=>Number(x.toFixed(3))
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const purple='#79378e',rose='#c34073',ink='#51425b',orange='#df8b36'
const text=(x,y,t,color=ink,size=16,anchor='middle')=>`<text x="${x}" y="${y}" font-size="${size}" font-weight="500" fill="${color}" text-anchor="${anchor}">${esc(t)}</text>`
const line=(x,y,u,v,color,width=1,dash='')=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
const dot=(x,y,c,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2"/>`
const point=(x,y)=>round(x)+', '+round(y)
function gcd(a,b){return b?gcd(b,a%b):a}
export function equation({a,b,c}){
 let s=''
 for(const [n,key] of [[a,'x²'],[b,'x'],[c,'']]){
  if(!n)continue
  s+=n<0?(s?' − ':'−'):s?' + ':''
  s+=(key&&Math.abs(n)===1?'':Math.abs(n))+key
 }
 return 'y = '+(s||0)
}
function graph({a,b,c,x,range},compare){
 let svg=''
 const scale=310/range,px=v=>320+v*scale,py=v=>220-v*scale
 const vertex=a?-b/(2*a):0,fn=i=>a*i*i+b*i+c
 const stride=range>12?4:range>7?2:1
 for(let i=-range;i<=range;i++){
  const col=i===0?'#9d8da8':'#efe9f3'
  svg+=line(px(i),0,px(i),440,col,i?1:1.6)+line(0,py(i),640,py(i),col,i?1:1.6)
  if(i%stride===0){
   if(i)svg+=text(px(i),240,i,ink,13)
   if(i<range*.63&&i>-range*.68)svg+=text(311,py(i)+5,i,ink,13,'end')
  }
 }
 svg+=text(628,212,'x')+text(333,16,'y')
 function plot(p,color){
  const xy=[]
  for(let i=0;i<=640;i+=2){
   const v=(i-320)/scale
   xy.push(i+','+round(py(p.a*v*v+p.b*v+p.c)))
  }
  return `<polyline points="${xy.join(' ')}" stroke="${color}" stroke-width="3.6" fill="none" stroke-linejoin="round"/>`
 }
 if(compare)svg+=plot(compare,rose)
 if(a)svg+=line(px(vertex),0,px(vertex),440,'#e2a05c',1.5,'5 5')
 svg+=plot({a,b,c},purple)
 if(a)svg+=dot(px(vertex),py(fn(vertex)),orange)
 svg+=line(px(x),220,px(x),py(fn(x)),purple,1.4,'4 4')+dot(px(x),py(fn(x)),purple,7)
 const delta=b*b-4*a*c
 const roots=!a?b?round(-c/b):c?'无':'任意实数':delta< -1e-8?'无实根':Math.abs(delta)<1e-8?round(vertex):[round((-b-Math.sqrt(delta))/(2*a)),round((-b+Math.sqrt(delta))/(2*a))].sort((i,j)=>i-j).join('，')
 const values=[['观察点','('+point(x,fn(x))+')'],['零点 x',roots],...(a?[['顶点','('+point(vertex,fn(vertex))+')'],['对称轴','x = '+round(vertex)]]:[['斜率',b],['截距',c]])]
 return {svg,title:equation({a,b,c}),values,hint:a?'橙色虚线是对称轴。试着只改 c，观察顶点沿哪个方向移动。':'二次项是 0，图像变成直线。改变 b，观察直线倾斜的方向。'}
}
function fraction({a,b,c,d}){
 let svg=''
 for(const [n,m,x,color] of [[a,b,170,purple],[c,d,470,rose]]){
  const pt=i=>(x+110*Math.sin(i*Math.PI*2/m))+','+(190-110*Math.cos(i*Math.PI*2/m))
  for(let i=0;i<m;i++){
   const fill=i<n?color:'#f4edf5'
   svg+=m===1?`<circle cx="${x}" cy="190" r="110" fill="${fill}"/>`:`<path d="M${x} 190L${pt(i)}A110 110 0 0 1 ${pt(i+1)}Z" stroke="#fff" stroke-width="2.5" fill="${fill}"/>`
  }
  svg+=text(x,345,n+' / '+m,color,27)+text(x,382,round(n/m*100)+'%',ink,20)
 }
 const sign=a*d===c*b?'=':a*d>c*b?'>':'<',lcm=b*d/gcd(b,d)
 return {svg:svg+text(320,205,sign,ink,36),title:a+'/'+b+' '+sign+' '+c+'/'+d,
 values:[['最小公分母',lcm],['左边通分',a*lcm/b+'/'+lcm],['右边通分',c*lcm/d+'/'+lcm],['相差',Math.abs(a*lcm/b-c*lcm/d)+'/'+lcm]],hint:'两个圆大小相同。滑动分母时，观察每一份的大小。通分后，直接比较分子。'}
}
function triangle({a,b}){
 const scale=330/Math.max(a,b),x=(640-a*scale)/2,y=(440+b*scale)/2,u=x+a*scale,v=y-b*scale,z=Math.hypot(a,b)
 const svg=`<path d="M${x} ${y} H${u} L${x} ${v}Z" fill="#ebd9f3" stroke="${purple}" stroke-width="3"/><path d="M${x} ${y-16}h16v16" stroke="${purple}" stroke-width="2" fill="none"/>`+
 line(x,v,u,y,rose,4)+text(320,y+32,'a = '+a,ink,18)+text(x-12,224,'b = '+b,ink,18,'end')+text(333,193,'c ≈ '+round(z),rose,18,'start')
 return {svg,title:'a² + b² = c²',values:[['两边平方和',a*a+' + '+b*b+' = '+(a*a+b*b)],['斜边长',round(z)],['面积',a*b/2],['周长',round(a+b+z)]],hint:'改变任意一条直角边，观察斜边的变化。试试边长 5 和 12，斜边是多少？'}
}
function motion({s,u,v,t}){
 const meet=s/(u+v),time=Math.min(meet,t),x=60+520*u*time/s,y=580-520*v*time/s
 const svg=line(60,208,580,208,'#e6dfec',10)+line(60,208,x,208,purple,10)+line(580,208,y,208,rose,10)+dot(x,208,purple,12)+dot(y,208,rose,12)+text(60,245,'起点 A')+text(580,245,'起点 B')+text(clamp(x,85,555),157,'甲 '+u+' m/s',purple,22)+text(clamp(y,85,555),294,'乙 '+v+' m/s',rose,22)+text(320,362,meet<=t?'已相遇，停在相遇点':'还相距 '+round(s-(u+v)*t)+' 米',ink,23)
 return {svg,title:'相遇时间 = 距离 ÷ 速度和',values:[['相遇用时',round(meet)+' 秒'],['速度和',round(u+v)+' 米/秒'],['甲已走',round(time*u)+' 米'],['乙已走',round(time*v)+' 米']],hint:'甲和乙同时从两端出发。把经过时间调到相遇时刻，检查两人走过的路程之和。'}
}
export function calculate(kind,param,compare){return {graph,fraction,triangle,motion}[kind](param,compare)}
let kind='graph',params=initial('graph'),compared=null
export function resetLab(k='graph',data){kind=k;params=data?{...data}:initial(kind);compared=null}
export function fromPrompt(s){
 if(!/函数|抛物线|分数比较|比较分数|勾股|直角三角形|相遇问题|路程|坐标系|一次图像/.test(s))return false
 resetLab(/分数/.test(s)?'fraction':/勾股|三角形/.test(s)?'triangle':/相遇|路程/.test(s)?'motion':'graph')
 if(/一次函数/.test(s))Object.assign(params,{a:0,b:1,c:1})
 for(const [k,[,min,max]] of Object.entries(specs[kind].params)){
  const n=s.match(new RegExp(k+'\\s*(?:=|＝|为|是)\\s*(-?\\d+(?:\\.\\d+)?)','i'))
  if(n)params[k]=clamp(+n[1],min,max)
 }
 if(kind==='fraction')normalize()
 return true
}
function normalize(){
 if(kind==='fraction'){
  params.a=Math.min(params.a,params.b);params.c=Math.min(params.c,params.d)
 }
}
export function experiment(){return {kind,params:{...params},day:today(),name:kind==='graph'?equation(params):specs[kind].title}}
export function compareGraph(){compared=compared?null:{...params}}
export function lab(p){
 const spec=specs[kind]
 return head('学习实验室',btn('saveLab',icon('bookmark',17)+'保存实验','primary'))+
 `<div class="filterBar labTabs"><div class="tabs">${Object.entries(specs).map(([k,v])=>btn('lab:'+k,icon(v.icon,17)+v.label,kind===k?'soft':'')).join('')}</div></div>
 <div class="split lab">
 <section class="panel"><div class="title"><h2 id="eq"></h2>${kind==='graph'?btn('compare',icon('copy',16)+(compared?'取消对比':'固定曲线对比'),'text'):''}</div>
 ${compared?`<small class="compare">玫红曲线　${equation(compared)}</small>`:''}
 <svg id="plot" role="img" aria-label="${spec.title}" viewBox="0 0 640 440"></svg>
 <div class="values" id="values"></div></section>
 <section class="panel"><div class="title"><h2>${icon('sliders-horizontal')}调整参数</h2>${btn('lab:'+kind,icon('rotate-ccw',16)+'重置','text')}</div>
 ${Object.entries(spec.params).map(([k,[label,min,max,step]])=>`<label class="slider"><span>${label}</span><output id="value-${k}"></output><input type="range" data-key="${k}" min="${min}" max="${max}" step="${step}" value="${params[k]}"></label>`).join('')}
 <p class="note" id="hint"></p>
 ${kind==='graph'?`<div class="presets">${btn('preset:0','一次函数','soft')}${btn('preset:1','开口向上','soft')}${btn('preset:2','开口向下','soft')}</div>`:''}
 </section></div>
 ${p.experiments?.length?`<section class="panel"><h2>我的实验</h2>${p.experiments.map((e,i)=>`<div class="row"><div class="grow"><b>${esc(e.name)}</b><small>${e.day} · ${specs[e.kind].label}</small></div>${btn('loadLab:'+i,'打开','soft')}${ib('dropLab:'+i,'trash-2','删除实验','plain')}</div>`).join('')}</section>`:''}`
}
export function preset(id){Object.assign(params,[{a:0,b:2,c:1},{a:1,b:0,c:0},{a:-1,b:0,c:2}][id])}
export function bindLab(){
 const svg=document.querySelector('#plot')
 if(!svg)return
 const controls=[...document.querySelectorAll('.slider input')]
 function draw(){
  normalize()
  const {title,values,hint,svg:plot}=calculate(kind,params,compared)
  svg.innerHTML=plot
  document.querySelector('#eq').textContent=title
  document.querySelector('#hint').textContent=hint
  document.querySelector('#values').innerHTML=values.map(([label,v])=>`<div><small>${label}</small><b>${esc(v)}</b></div>`).join('')
  for(const input of controls){
   const key=input.dataset.key
   if(kind==='fraction'&&(key==='a'||key==='c'))input.max=key==='a'?params.b:params.d
   if(kind==='motion'&&key==='t')input.max=Math.max(60,Math.ceil(params.s/(params.u+params.v)))
   params[key]=Math.min(+input.max,params[key])
   input.value=params[key]
   document.querySelector('#value-'+key).textContent=params[key]
  }
 }
 for(const input of controls)input.oninput=()=>{params[input.dataset.key]=+input.value;draw()}
 if(kind==='graph'){
  svg.style.touchAction='pan-y';svg.style.cursor='crosshair'
  const probe=e=>{
   const r=svg.getBoundingClientRect()
   params.x=clamp(Math.round(((e.clientX-r.left)/r.width-.5)*640/310*params.range*10)/10,-8,8)
   draw()
  }
  svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);probe(e)}
  svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))probe(e)}
 }
 draw()
}
