// Small, local example-based intent classifier. Match character n-grams against
// labeled examples, including a student's confirmed custom templates.
const examples={
 'words:meaning':['背单词','记英语词汇','看英文选意思','帮我准备词汇测验','复习词义','英语词汇卡片','认词','认单词','生词本','英语单词选择题','学英语单词','先看英文猜中文','英译汉'],
 'words:spell':['看中文拼英文','单词拼写','中文写英语','看意思默单词','中译英','记字母顺序','英文怎么写','把单词打出来','默单词'],
 'words:dict':['听写','英语听写','听发音把单词拼出来','听声音默写','报单词让我写','听音拼写'],
 'words:listen':['听力训练','听英语辨意思','听英文选中文','听单词选择意思','练听力','听音辨义'],
 'poem:line':['古诗接龙','下一句是什么','接下句','背古诗','背诗词','对诗','背唐诗','给上句答下句'],
 'poem:recall':['古诗填空','默写诗句','默写古诗','古诗文默写','古诗挖空','写出下一句'],
 'cards:flip':['做翻面卡','记忆卡','闪卡','自测卡','地理知识','正反面卡片','地理常识','翻转卡片','问答卡','做抽认卡'],
 'cards:pick':['地理选择题','知识选择题'],
 'cards:write':['地理填空','知识填空题'],
 'math:times':['乘法练习','九九表','背乘法表','九九乘法口诀','乘法计算题','口算','练习心算','数学速算','计算两数相乘'],
 'math:plus':['加法','算加法','相加','进位加法','求和'],
 'math:minus':['减法','练习减法口算','退位减法','求差','两数相减'],
 'math:divide':['除法','整除','相除','除法口算','求商']
}
function tokens(text){
 const clean=text.toLowerCase().replace(/[^a-z\u3400-\u9fff]/g,'')
 const out=new Set()
 for(let n=1;n<=3;n++)for(let i=0;i+n<=clean.length;i++)out.add(clean.slice(i,i+n))
 return out
}
function similarity(a,b){
 let weight=0,totalA=0,totalB=0
 for(const x of a){const n=x.length**2;totalA+=n;if(b.has(x))weight+=n}
 for(const x of b)totalB+=x.length**2
 return weight/Math.sqrt(totalA*totalB||1)
}
const trained=Object.entries(examples).flatMap(([key,list])=>list.map(s=>({key,input:tokens(s)})))
export function classify(text){
 const input=tokens(text)
 let best=0,label
 for(const item of trained){
  const score=similarity(input,item.input)
  if(score>best){best=score;label=item.key}
 }
 if(!label||best<.34)return null
 const [type,mode]=label.split(':')
 return {type,mode}
}
export function pipeline(s,type){
 const definitions={
  words:[['cloze',/例句填空|例句填词|语境填空|语境填词|句子填空/g],['dict',/听写|听音拼写|听声音默写|听音写词/g],['listen',/听力|听音|听词|听单词|听发音/g],['spell',/拼写|中译英|拼单词|默单词|默写|中文写英文/g],['meaning',/认词|认识词义|看词|词义|选义|认单词|看英文|英译汉|猜意思|看意思|选择/g]],
  poem:[['recall',/填空|默写|挖空/g],['line',/接龙|接句|接下句|选下句|下一句|选择/g]],
  cards:[['flip',/翻卡|翻面|自测/g],['pick',/选择/g],['write',/写答案|填空|默写|填写/g]]
 }
 if(!(type in definitions))return []
 const steps=[]
 const occupied=new Set()
 for(const [mode,re] of definitions[type]){
  for(const m of s.matchAll(re)){
   if(occupied.has(m.index))continue
   steps.push([mode,m.index])
   for(let i=m.index;i<m.index+m[0].length;i++)occupied.add(i)
  }
 }
 const seq=[...new Set(steps.sort((a,b)=>a[1]-b[1]).map(x=>x[0]))]
 return seq.length>1&&/然后|接着|再|最后|→|之后|和|、|分步/.test(s)?seq:[]
}
export function stepsOf(a){return a.steps?.length>1?a.steps:[a.mode]}
