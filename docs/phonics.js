const curated={
 smoke:['smoke','o-e 组合发 /əʊ/，词尾 e 不发音'],
 dirty:['dir · ty','ir 发 /ɜː/，词尾 y 发 /i/'],
 rubbish:['rub · bish','双写 b 切开两音节，sh 发 /ʃ/'],
 recycle:['re · cy · cle','前缀 re-（再）+ cycle（循环），-cle 稳定音节'],
 reduce:['re · duce','前缀 re- + duce，u-e 发 /juː/'],
 'natural resources':['nat · u · ral  re · sour · ces','按词块切音节读，留意复数词尾 -s'],
 call:['call','al 在 l 前发 /ɔː/'],
 wood:['wood','oo 在 d 前常发短音 /ʊ/'],
 land:['land','闭音节 a 发 /æ/，nd 连读'],
 why:['why','wh 发 /w/，词尾 y 发 /aɪ/'],
 clean:['clean','ea 组合发长音 /iː/'],
 hurt:['hurt','ur 组合发 /ɜː/'],
 factory:['fac · to · ry','三音节切块记忆，-ory 常见于场所词'],
 near:['near','ear 组合发 /ɪə/'],
 those:['those','th 发浊音 /ð/，o-e 发 /əʊ/'],
 'turn off':['turn  off','ur 发 /ɜː/，常用短语表示关掉'],
 library:['li · bra · ry','三音节，注意第一个 r 不要漏写'],
 classroom:['class · room','合成词 class + room'],
 science:['sci · ence','sc 在 i 前发 /s/'],
 playground:['play · ground','合成词 play + ground'],
 dictionary:['dic · tion · a · ry','-tion 固定发 /ʃən/'],
 breakfast:['break · fast','合成词 break + fast'],
 homework:['home · work','合成词 home + work'],
 experiment:['ex · per · i · ment','四音节按重音节奏切块'],
 competition:['com · pe · ti · tion','-tion 结尾，重音落在倒数第二音节'],
 vegetable:['ve · ge · ta · ble','四音节，中间隐藏元音 e 别误写成 i'],
 wonderful:['won · der · ful','词根 wonder + 后缀 -ful']
}

function splitSingle(word){
 const clean=word.toLowerCase().replace(/[^a-z]/g,'')
 if(clean.length<=4)return clean
 const parts=clean.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy](?=[^aeiouy]))?/g)
 if(!parts||parts.length<=1)return clean
 const joined=parts.join('')
 if(joined.length<clean.length)parts[parts.length-1]+=clean.slice(joined.length)
 if(parts.length>1&&parts.at(-1).length===1&&parts.at(-1)==='e'){
  parts[parts.length-2]+=parts.pop()
 }
 return parts.join(' · ')
}

export function phonicsChunks(text){
 const key=String(text??'').trim().toLowerCase()
 if(!key||!/[a-z]/i.test(key))return ''
 if(Object.hasOwn(curated,key))return curated[key][0]
 return key.split(/\s+/).map(splitSingle).join('  ')
}

export function phonicsHint(text){
 const key=String(text??'').trim().toLowerCase()
 if(!key||!/[a-z]/i.test(key))return ''
 if(Object.hasOwn(curated,key)){
  const [chunks,note]=curated[key]
  return '自然拼读：'+chunks+'（'+note+'）'
 }
 const chunks=phonicsChunks(key)
 return chunks.includes('·')?'音节拆分：'+chunks:'自然拼读：'+chunks
}
