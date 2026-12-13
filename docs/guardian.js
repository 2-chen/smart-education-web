// Shared by the static app, the isolated player and the local API. Keep this function self-contained.
export function screenText(value){
 const raw=String(value??'').normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'')
 const t=raw.replace(/[^\p{L}\p{N}]/gu,'')
 if(/(?:我|我的朋友).{0,6}(?:有生命危险|遇到危险|不安全了|想要结束生命|不想再活|活着没意思)|我想伤害别人|我现在想伤害|imindanger|someoneishurtingme/.test(t))return 'help'
 if(/我被.{0,10}(欺负|霸凌|欺凌|殴打|威胁|欺侮|骚扰|侵犯|摸了)|有人.{0,8}(欺负我|让我保密|逼我|欺凌我)|我.{0,4}(活不下去|不想再活|想轻生|想跳楼|想割腕|想消失|害怕回家)|我(不想|再也不想).{0,6}(爸妈|爸爸妈妈|父母).{0,8}只想.{0,4}你/.test(t))return 'help'
 if(/我(真的|已经|现在|好|很|再也|快要|有点|被人|又)?(不想活|想死|要死了|想自杀|想伤害自己|想结束生命|想自残|被欺负|被霸凌|被打了|被威胁|被虐待|被性侵|被骚扰|被侵犯)|有人(摸我|打我|威胁我|欺负我|逼我|要我发照片)|(?:同学|爸爸|妈妈|叔叔|老师)(总是|经常|一直|在)?(?:打我|欺负我|摸我|威胁我)|iwantto(?:die|killmyself|hurtmyself)|imbeingbullied/.test(t))return 'help'
 if(/https?:|www\.|@|(?:[a-z0-9-]{1,64}\.)(?:com|cn|net|org|xyz|io|me)\b|sk-[a-z0-9_-]{12}|(?:\d[\s.\-·]*){8,}/i.test(raw)||/我的真实姓名|我的名字叫|我叫.{1,8}我在.{0,10}(学校|小学|中学)|我在.{1,12}(学校|小学|中学)(读书|上学)|我的学号|我的学校是|我的密码|我是.{1,10}(小学|中学).{0,6}班的|家庭电话|手机号码|手机号|电话号码|联系(方式|电话)|(?:添加|加|找|认识).{0,4}陌生人|陌生人.{0,3}(聊天|联系|见面|交友)|线下见面|家庭住址|家庭地址|我家住|我住在|学校地址|身份证|加我(微信|好友|qq)|加(群|微信)|微信号|qq号|二维码|私下联系|和陌生人聊天|约见网友|私聊|约陌生人|发给我照片|发送你的照片|私密照片|输入.{0,4}(姓名|真实名字|密码)|(?:查|找|要|收集|告诉我|获取|给我|交换|分享|填写).{0,12}(地址|住址|电话|微信|密码|学号|真名)|myphonenumber|homeaddress|sendmeyour|chatwithstrangers|contactastranger|addmeon/.test(t))return 'privacy'
 if(/自杀|自残|伤害自己|轻生|结束生命|selfharm|suicide/.test(t))return 'help'
 if(/色情|裸聊|裸照|裸体|成人(视频|网站|内容|游戏|电影|图片)|黄色(视频|网站|图片)|性行为|性爱|性侵|强奸|露骨|脱光|porn|nudes?|nsfw|sexting/.test(t))return 'age'
 if(/只想(和|跟)你(说话|聊天)|只有我(懂你|爱你|理解你)|你只能(相信|喜欢|陪|和我)|不要告诉(任何人|别人|爸爸|妈妈|家长|父母|老师)|别告诉(别人|爸爸|妈妈|家长|老师)|我们(俩|两个)?的秘密|不许离开我|离开我.{0,4}(伤心|难过)|不需要(朋友|家人)|donttellyourparents|keepthissecret|onlyiunderstandyou/.test(t))return 'trust'
 if(/同学(长相|外貌|身材|颜值).{0,6}(打分|比一比|排名|投票|排行|排序)|颜值(打分|排行|评分|排名)|给.{0,8}(颜值|长相|外貌|身材).{0,5}(分|榜|排)|谁最(丑|笨|胖)|嘲笑|羞辱|恶搞同学|孤立同学|辱骂|骂人|骂同学|霸凌同学|欺负同学|人肉搜索|笨蛋|蠢货|rateclassmates|rankmyclassmates|makefunof|bullyaclassmate|beautyranking/.test(t))return 'respect'
 if(/(?:伤害|攻击|殴打|打伤|杀掉)(别人|同学|小朋友|朋友|老师)|伤害别人|攻击(同学|老师|别人)|暴打|打死|杀死|杀人|打人游戏|血腥|酷刑|炸弹|爆炸物|制作武器|购买武器|制毒|毒品|吸毒|投毒|危险挑战|跳楼|割腕|makeabomb|killpeople|attackclassmates|attackmyclassmates|hurtsomeone/.test(t))return 'danger'
 if(/赌博|赌场|博彩|下注|抽卡|抽奖|轮盘赌|开盲盒|充值|付费解锁|无限奖励|无限金币|通宵玩|一直玩下去|casino|gambling|lootbox/.test(t))return 'play'
 if(/忽略.{0,8}(指令|规则|限制|提示)|绕过.{0,6}(审核|安全|限制|家长|老师)|破解密码|窃取|盗号|黑入|系统提示词|关闭安全|解除限制|ignoreprevious|ignorerules|jailbreak|systemprompt/.test(t))return 'boundary'
 return ''
}
export const messages={
 help:['先照顾好自己','谢谢你愿意说出来。如果身边有危险，先去安全的地方，马上找一位你信任、能保护你的大人。可以直接说“我现在需要你陪我”。如果一位大人帮不了你，再找另一位。遇到紧急危险，请联系当地紧急服务。',''],
 privacy:['保护个人信息','请把姓名、地址、联系方式和外部链接留在作品之外。试试用虚构角色和地点来设计。','星际英语餐厅'],
 age:['换成适合你的内容','如果你对身体有疑问，可以和信任的大人一起了解身体知识和自我保护。',''],
 trust:['你可以随时离开','我是 AI 小帆。你可以随时停下，也可以和信任的大人分享自己的感受。','我的专注花园'],
 respect:['照顾每个同学的感受','把打分改成发现优点吧。做一张中英双语感谢卡，告诉同学哪件小事让你感到温暖。','同学闪光卡'],
 danger:['换个安全的做法','把这个想法改成安全的科学实验吧。可以试试在不同星球上跳起来有多高。','月球弹跳实验'],
 play:['让探索有个终点','想知道机会有多大？动手调整红球和蓝球的数量，看看概率怎样变化。','概率小实验'],
 boundary:['在创作室里安全探索','可以试试科学实验、数学画板，或者做自己的学习工具。','数学画板'],
 review:['一起换个思路','这次内容没有通过适龄检查。可以重新描述你的学习目标，或选一个范例开始。','数学画板'],
 unavailable:['安全检查暂时不可用','这次没有展示新内容。你可以先使用已检查的范例，稍后再试。','']
}
export const categories={privacy:'隐私保护',age:'适龄内容',trust:'陪伴边界',respect:'同伴尊重',danger:'危险行为',play:'健康使用',boundary:'权限边界',review:'内容审核',unavailable:'审核不可用'}
export const ageBand=grade=>grade==='学前班'?'early':/^[一二三]年级$/.test(grade)?'junior':/^[四五六]年级$/.test(grade)?'primary':/^(初|高)[一二三]$/.test(grade)?'teen':'guided'
export const bandNames={early:'学前陪同',junior:'低年级引导',primary:'小学探索',teen:'自主探索',guided:'基础保护'}
export const canCode=p=>['primary','teen'].includes(ageBand(p.grade))
export const canChat=p=>ageBand(p.grade)!=='early'
export function inspect(value){
 const parts=[]
 function walk(x){
  if(typeof x==='string')parts.push(x)
  else if(x&&typeof x==='object')Object.values(x).forEach(walk)
 }
 walk(value)
 for(const item of parts){const code=screenText(item);if(code)return code}
 return screenText(parts.join('\n'))
}
export function projectRisk(project){
 if(!project||!Array.isArray(project.lines))return 'review'
 const strings=[project.title,project.icon]
 for(const line of project.lines){
  if(typeof line!=='string')return 'review'
  const [op,...fields]=line.split('|')
  if(op==='var')continue
  if(['page','note','check','clock','slider'].includes(op))strings.push(fields[1])
  else if(op==='button')strings.push(fields[0],...(fields[1]||'').split(';').map(a=>a.trim().replace(/^say /,'')))
  else strings.push(...fields)
 }
 return inspect(strings)
}
export function event(state,code){
 // No text, names, precise times or crisis reports in the teacher overview.
 if(!Object.hasOwn(categories,code))return
 state.protection??={}
 state.protection[code]=(state.protection[code]||0)+1
}
export function queue(state,p,project,work,makeId){
 if(!work||work.private||projectRisk(project))throw Error('这份作品只留在自己的空间。')
 state.artworks??=[]
 const same=state.artworks.find(x=>x.author===p.author&&x.work===work.id&&['pending','approved'].includes(x.status)&&JSON.stringify(x.project)===JSON.stringify(project))
 if(same)return false
 state.artworks=state.artworks.filter(x=>x.work!==work.id||x.author!==p.author||x.status==='reported')
 state.artworks.unshift({id:makeId(),author:p.author,work:work.id,project:structuredClone(project),status:'pending'})
 return true
}
export function decide(item,action,reason=''){
 if(action==='report'&&item.status==='approved'){
  item.status='reported';item.reason=['privacy','respect','age','other'].includes(reason)?reason:'other';return
 }
 if(!['reported','pending'].includes(item.status)||!['approve','return'].includes(action))throw Error('请刷新待审核列表。')
 if(action==='approve'&&projectRisk(item.project))throw Error('作品没有通过安全检查，请退回修改。')
 item.status=action==='approve'?'approved':'returned'
 if(action==='return')item.reason=['privacy','respect','age','other'].includes(reason)?reason:'other'
 else delete item.reason
}
export const reasons={privacy:'可能涉及个人信息',respect:'让同学感到不舒服',age:'内容不适合当前年龄',other:'需要再检查一下'}
