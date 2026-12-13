// Sample originally authored with Astra in Studio. No student input.
export const cafe={
 "title": "星际英语餐厅",
 "icon": "🛸",
 "theme": "space",
 "lines": [
  "var|juice|2",
  "var|cookie|3",
  "var|total|12",
  "page|shop|星际餐厅",
  "hero|🛸|Space Café 星际餐厅|欢迎来到银河系第七号空间站！",
  "talk|Hello! Welcome to Space Café!",
  "text|🤖 我是机器人服务员 Bobo，今天想吃点什么？",
  "text|🍎 Apple juice 苹果汁 · 每杯 3 星币",
  "slider|juice|🍹 苹果汁杯数|1|10",
  "stat|苹果汁小计|juice*3|星币",
  "text|🍪 Cookies 饼干 · 每块 2 星币",
  "slider|cookie|🍪 饼干块数|1|10",
  "stat|饼干小计|cookie*2|星币",
  "ask|苹果汁每杯 3 星币，饼干每块 2 星币，总共要多少星币？|=juice*3+cookie*2|果汁每杯 3 星币，饼干每块 2 星币。",
  "stat|💰 订单总价|juice*3+cookie*2|星币",
  "button|🗣️ 用英语点单|set total juice*3+cookie*2;go order",
  "button|📖 学习餐厅英语|go learn",
  "button|🤖 和 Bobo 聊天|go chat",
  "page|order|英语点单",
  "hero|🤖|What would you like?|你想要点什么？",
  "text|你的订单：🍹 × {juice}　🍪 × {cookie}",
  "text|试着跟读下面的英文点单句子吧！",
  "talk|I would like {juice} cups of apple juice and {cookie} cookies, please.",
  "text|我想要 {juice} 杯苹果汁和 {cookie} 块饼干，谢谢。",
  "button|✅ 确认点单 Order, please!|go bill",
  "button|✏️ 修改数量|go shop",
  "page|bill|星际账单",
  "hero|🧾|Your Bill|Bobo 已经收到你的订单啦！",
  "stat|🍹 苹果汁|juice*3|星币",
  "stat|🍪 饼干|cookie*2|星币",
  "stat|💰 Total 总价|total|星币",
  "talk|That will be {total} star coins, please.",
  "text|计算方法：{juice} × 3 + {cookie} × 2 = {total}",
  "button|🍽️ 领取太空餐|go enjoy",
  "button|返回菜单|go shop",
  "page|enjoy|太空用餐区",
  "hero|🌌|Enjoy your meal!|一边看星星，一边享用美食吧！",
  "text|🍹 苹果汁 × {juice}　🍪 饼干 × {cookie}",
  "talk|Here you are! Enjoy your meal!",
  "button|😋 Delicious! 真好吃！|say Thank you! I am so happy!",
  "button|😊 Thank you! 谢谢！|say You are welcome!",
  "button|🚀 重新点单|reset;go shop",
  "page|learn|英语词汇舱",
  "hero|📖|Space English|翻开卡片，认识餐厅里的英语。",
  "card|🍎 Apple juice|苹果汁",
  "card|🍪 Cookie|饼干",
  "card|How much is it?|多少钱？",
  "card|I would like...|我想要……",
  "card|Here you are.|给你。",
  "talk|May I have a cup of apple juice, please?",
  "button|🛸 回到餐厅|go shop",
  "page|chat|机器人聊天角",
  "hero|🤖|Hi, I am Bobo!|选择一句英语和我聊天吧！",
  "button|👋 Hello, Bobo!|say Hello, my friend!",
  "button|🪐 Where are you from?|say I am from Mars!",
  "button|🍪 Do you like cookies?|say Yes! I love cookies!",
  "button|🌟 How are you?|say I am great, thank you!",
  "button|👋 Goodbye!|say See you next time!",
  "button|🛸 回到餐厅|go shop"
 ]
}
export const ideas=[cafe,
 {title:'月球弹跳实验',icon:'🌙',theme:'ocean',lines:[
 'var|height|30','page|lab|月球实验室','hero|🧑‍🚀|换个星球，能跳多高？|假设起跳速度一样，忽略空气阻力。','slider|height|地球上的起跳高度（厘米）|5|100','bar|地球|height|600','bar|月球|height*6|600','stat|月球上的大约高度|height*6|厘米','card|为什么？|月球表面重力加速度约为地球的六分之一，跳起的高度约为六倍。','ask|在地球上能跳 {height} 厘米，月球上大约能跳几厘米？|=height*6|把地球上的高度乘以 6。','note|discovery|记录你的发现']},
 {title:'我的专注花园',icon:'🌻',theme:'sun',lines:[
 'page|plan|今天的小目标','hero|🌻|只做一件小事|把今天最想完成的一件事写下来。','note|goal|今天我想完成…','check|ready|桌面收拾好啦','button|开始专注|go garden','page|garden|安静花园','hero|🌱|慢慢长大|把屏幕放下，专心完成刚才的小目标。','clock|300|专注五分钟','check|done|完成目标','note|reflect|我发现了什么？','button|看看小目标|go plan']},
 {title:'数学画板',icon:'📈',theme:'berry',lines:[
 'var|a|1','var|b|0','page|main|一次函数','hero|📈|一条直线能怎么变？|拖动两根滑杆，停下来观察直线。','plot|a*x+b','text|y = {a} × x + ({b})','slider|a|斜率|-5|5','slider|b|截距|-4|4','ask|当 x = 2 时，y 等于多少？|=a*2+b|把 x 换成 2。','button|回到起点|reset']}
]
export function localEdit(text,base){
 const index=[/餐厅|点餐|咖啡|小店/,/月球|重力|跳高/,/花园|专注|待办|计划/,/函数|画板|直线/].findIndex(r=>r.test(text))
 if(!base&&index<0)return null
 const project=structuredClone(base||ideas[index])
 let changed=!base
 const theme=[['space',/夜空|深色|星空/],['berry',/粉|紫红/],['sun',/暖色|阳光|橙/],['ocean',/蓝|海洋/]].find(([,r])=>r.test(text))
 if(theme){project.theme=theme[0];changed=true}
 const name=text.match(/(?:改名为|名叫|改名叫|取名|叫做)\s*(.{1,18})/)
 if(name){project.title=name[1];changed=true}
 const add=(line)=>{
  const next=project.lines.findIndex((l,i)=>i>project.lines.findIndex(x=>x.startsWith('page|'))&&l.startsWith('page|'))
  if(!project.lines.includes(line))project.lines.splice(next<0?project.lines.length:next,0,line)
  changed=true
 }
 if(/加.*(记录|笔记)/.test(text))add('note|memo|我的记录')
 if(/加.*(计时|倒计时)/.test(text))add('clock|60|一分钟挑战')
 if(/加.*(清单|勾选)/.test(text))add('check|finished|今天的挑战完成了')
 return changed?project:null
}
