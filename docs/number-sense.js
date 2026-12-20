function parseBinary(expr){
 const m=String(expr??'').trim().match(/^(\d+(?:\.\d+)?)\s*([×÷+−-])\s*(\d+(?:\.\d+)?)$/)
 if(!m)return null
 return {left:Number(m[1]),leftRaw:m[1],op:m[2]==='-'?'−':m[2],right:Number(m[3]),rightRaw:m[3]}
}

export function magnitudeHint(expr){
 const p=parseBinary(expr)
 if(!p)return ''
 const {left,leftRaw,op,right,rightRaw}=p
 if(op==='×'){
  if(right>0&&right<1)return '数感预判：'+rightRaw+' 比 1 小，积一定比 '+leftRaw+' 小。'
  if(left>0&&left<1)return '数感预判：'+leftRaw+' 比 1 小，积一定比 '+rightRaw+' 小。'
  return '估算范围：'+leftRaw+' ≈ '+Math.round(left)+'，'+rightRaw+' ≈ '+Math.round(right)+'，结果应在 '+(Math.round(left)*Math.round(right))+' 附近。'
 }
 if(op==='÷'){
  if(right>0&&right<1)return '数感预判：除以小于 1 的 '+rightRaw+'，商一定比 '+leftRaw+' 更大。'
  if(right>1)return '数感预判：除以大于 1 的 '+rightRaw+'，商一定比 '+leftRaw+' 更小。'
 }
 return ''
}

export function diagnoseMagnitude(expr,expectedRaw,wrongRaw){
 const p=parseBinary(expr)
 const expected=Number(expectedRaw),wrong=Number(wrongRaw)
 if(!p||!Number.isFinite(expected)||!Number.isFinite(wrong)||expected===0)return ''
 const {left,leftRaw,op,right,rightRaw}=p
 if(op==='×'&&right>0&&right<1&&wrong>left){
  return '数感自检：乘小于 1 的 '+rightRaw+'，结果不可能比 '+leftRaw+' 还大（'+wrongRaw+'）。'
 }
 if(op==='×'&&left>0&&left<1&&wrong>right){
  return '数感自检：乘小于 1 的 '+leftRaw+'，结果不可能比 '+rightRaw+' 还大（'+wrongRaw+'）。'
 }
 if(op==='÷'&&right>0&&right<1&&wrong<left){
  return '数感自检：除以小于 1 的 '+rightRaw+'（看里面包含几个 '+rightRaw+'），商应该比 '+leftRaw+' 更大。'
 }
 return ''
}
