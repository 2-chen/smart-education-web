import {esc,icon,select,download} from './ui.js'
import {today} from './model.js?v=school2'
import {entries,report} from './mistake-book.js?v=studio1'
import {secondClass} from './classdemo.js?v=campus1'
import {classSummary,deviceNames,classNames,limits,effective,usage,policy,schoolNotices,roomId,bulletin,updateFamily,updateSchool,blocked,praiseChoices} from './campus.js'
import {pointsState,streakState} from './reward.js?v=school2'
import {weeklyDigest,digestHtml} from './digest.js'
const familyNav={overview:['sun','家庭首页'],growth:['chart-spline','成长报告'],coach:['book-marked','错题陪练'],devices:['tablet','设备与时间'],messages:['notebook-tabs','家校消息']}
const schoolNav={overview:['graduation-cap','校园总览'],classes:['users-round','班级教学'],fleet:['monitor','设备管理'],news:['notebook-pen','通知中心'],policy:['lock-keyhole','安全策略']}
const button=(act,label,cls='text')=>`<button type="button" data-port="${act}" class="${cls}">${label}</button>`
const cap=(title,action='')=>`<div class="tcCap"><h2>${title}</h2>${action}</div>`
const empty=t=>`<div class="tcEmpty">${t}</div>`
const tag=(t,pale=false)=>`<span class="tcBadge ${pale?'muted':''}">${t}</span>`
const row=(i,t,sub,end='')=>`<div class="tcLine"><span class="tcIcon">${icon(i,19)}</span><div><b>${t}</b><small>${sub}</small></div>${end}</div>`
const block=(title,body,extra='')=>`<section class="tcPanel">${cap(title,extra)}${body}</section>`
const metric=(i,t,n,unit,act)=>button(act,`<span class="tcIcon">${icon(i,21)}</span><div><small>${t}</small><strong>${n}<em> ${unit}</em></strong></div>`,'tcPanel')
const tiles=items=>'<div class="tcMetrics">'+items.map(x=>metric(...x)).join('')+'</div>'
const percentage=(n,total)=>total?Math.round(n/total*100)+'%':'—'
const chart=values=>`<div class="tcBars">${values.map((v,i)=>`<div><div><i class="${i===6?'latest':''}" style="height:${v*78/Math.max(...values,1)}%"><strong>${v}</strong></i></div><small>${i===6?'今天':today(i-6).slice(5).replace('-','/')}</small></div>`).join('')}</div>`
const more=(to,label='查看')=>button(to,label+icon('chevron-right',15))
const meter=(title,value,max)=>`<div class="tcTopic"><span>${title}</span><b>${value} / ${max} 分钟</b><div><i style="width:${Math.min(100,100*value/max)}%"></i></div></div>`
const toggle=(id,title,checked)=>`<label class="cpToggle"><input type="checkbox" name="${id}" ${checked?'checked':''}>${title}</label>`
const timeSelect=(name,t,value,opts=[5,10,15,20,30,45,60,90,120])=>`<label>${t}<select name="${name}">${select(Object.fromEntries(opts.map(n=>[n,n+' 分钟'])),String(value))}</select></label>`
const deviceIcons={tablet:'tablet',watch:'watch',audio:'headphones',bear:'paw-print'}
const stateNames={pending:'等待老师审核',approved:'已通过',returned:'需要修改',reported:'复核中'}
export function portals({state,person,demo,live,go,render,save,toast,dialog,modal}){
 let family='overview',school='overview',second,topics
 const selected=()=>person()
 const classroom=()=>classNames[roomId(state)]
 const mode=()=>live?'实时联动':demo?'虚构演示':'本机预览'
 const familyRows=()=>{
  const p=selected()
  return schoolNotices(state).map(n=>{
   const ack=p.ack?.includes(n.id)
   return row('notebook-pen',bulletin[n.topic][0],n.day+' · '+bulletin[n.topic][1],ack?tag('已回执',true):button('ack:'+n.id,'确认收到','soft'))
  }).join('')||empty('暂时没有学校通知。')
 }
 function feedback(p){
  const r=report(p,'parent');topics=r?.groups
  return r?`<div class="cpFeedback">${r.overview}<form id="familyFeedback">${r.form}<button class="primary">记录陪练反馈</button></form></div>`:empty('目前没有需要陪练的错题。')
 }
 function plans(p){
  return (p.tasks||[]).filter(t=>t.day===today()&&['parent','teacher'].includes(t.from)).map(t=>row('circle-check',esc(t.name),t.from==='teacher'?'老师布置':'家人安排',tag(t.done?'已完成':'待完成',t.done))).join('')||empty('今天还没有家校任务。')
 }
 function watchBridge(p){
  const req=p.timeRequest?.day===today()&&p.timeRequest.status==='pending'
   ?row('timer','礼貌延时申请 · '+esc(p.timeRequest.reason),'孩子申请再收个尾（每天限申请 1 次）','<div class="tcActions">'+button('replyTime:approve','同意 +10 分钟','primary')+button('replyTime:decline','今天先休息','soft')+'</div>'):''
  const pact=p.pact?.day===today()
   ?row('sparkles','今日自主微契约 · '+esc(p.pact.label),p.pact.done?'孩子已守约达成（+8 航海积分）':'孩子今天自己立下的学习约定',tag(p.pact.done?'已守约':'进行中',p.pact.done)):''
  const teaches=(p.teachLogs||[]).slice(0,4).map(t=>row('smile','讲给家人听 · '+esc(t.label),t.day+' · 不录音不打分，口头复述打卡',t.praised?tag('已点赞鼓励',true):'<div class="tcActions">'+button('praise:0:'+t.id,praiseChoices[0],'soft')+button('praise:1:'+t.id,praiseChoices[1],'text')+'</div>')).join('')
  const flags=(p.watchFlags||[]).filter(f=>!f.resolved)
  const flagRow=flags.length?row('watch','手表带回 '+flags.length+' 道卡壳题',flags.slice(0,3).map(f=>esc(f.label)).join('、')+' · 建议在平板端一起深挖',tag('待深挖')):''
  const tierLabel={repair:'靶向补弱层',consolidate:'变式巩固层',challenge:'拔高挑战层'}
  const deckRow=p.watchDeck?.cards?.length?row('watch','当前腕上卡组 · 《'+esc(p.watchDeck.title)+'》',(p.watchDeck.fromTeacher?'老师分层推送'+(p.watchDeck.tier?'（'+tierLabel[p.watchDeck.tier]+'）':''):'自主错题变式 / 创作同步')+' · 共 '+p.watchDeck.cards.length+' 张微卡',tag('已上腕',true)):''
  return req+pact+deckRow+teaches+flagRow
 }
 function coaching(p){
  const replies=(p.responses||[]).slice(0,8).map(t=>row(t.role==='parent'?'smile':'graduation-cap',esc(t.message),t.day+' · '+(t.role==='teacher'?'老师布置':'家庭反馈'),t.role==='teacher'?tag(t.done?'已完成':'待复练',t.done):'')).join('')
  const bridge=watchBridge(p)
  return '<div class="cpColumns">'+block('陪孩子一起复习',feedback(p))+'<div>'+(bridge?block('手表联动动态',bridge):'')+block('安排课后小任务',`<form id="familyPlan"><label>今天试试<select name="choice">${select(['一起读五分钟英语','请孩子讲一道今天的题','放下屏幕，听一段小帆跟读'])}</select></label><button class="primary">加入孩子的计划</button></form>`)+block('今日计划',plans(p))+block('近期反馈',replies||empty('陪练反馈会记录在这里。'))+'</div></div>'
 }
 function familyView(){
  const p=selected(),cfg=limits(p),limit=effective(state,p),time=usage(p),name=esc(p.name||'孩子')
  const history=p.logs.filter(x=>!x.sample),logs=history.filter(x=>x.day===today())
  const needs=entries(p).filter(x=>x.stage<2),audio=(p.listens||[]).filter(x=>x.day===today()).length
  const focus=(p.focus||[]).filter(x=>x.day===today()).reduce((s,x)=>s+x.minutes,0)
  const unread=schoolNotices(state).filter(n=>!p.ack?.includes(n.id)).length
  const weeks=Array.from({length:7},(_,i)=>history.filter(x=>x.day===today(i-6)).length)
  const pause=button('familyPause',icon(cfg.paused?'play':'pause',15)+(cfg.paused?'恢复全部设备':'暂停全部设备'),'soft')
  const status=blocked(state,p,'tablet')
  const times=meter('平板与手表',Math.floor(time.screen/60),limit.screen)+meter('耳机与玩偶（今日无屏听练 '+audio+' 次）',Math.floor(time.sound/60),limit.sound)
  const work=(state.artworks||[]).filter(w=>live||w.author===p.author).map(x=>row('sparkles',esc(x.title||x.project?.title||'创作作品'),'已提交作品',tag(stateNames[x.status]||'待复核'))).join('')
  const active=state.devices||[]
  const deviceList=Object.entries(deviceNames).map(([id,t])=>{
   const off=cfg.disabled?.includes(id),n=active.filter(x=>x.device===id&&x.code===p.playCode).length
   const info=live?(n?n+' 台在线':'离线'):'网页预览'
   return row(deviceIcons[id],t,info+' · '+(blocked(state,p,id)||'允许使用'),button('device:'+id,off?'恢复':'暂停','soft'))
  }).join('')
  const controls=`<form id="familyLimits"><div class="fields">${timeSelect('screen','每日屏幕时间',cfg.screen)}${timeSelect('sound','每日听练时间',cfg.sound)}
   <label>开始休息<input type="time" name="bed" value="${esc(cfg.bed)}"></label><label>结束休息<input type="time" name="wake" value="${esc(cfg.wake)}"></label></div>
   <small>两个时间同时留空可取消休息时段。学校屏幕上限为 ${policy(state).screen??120} 分钟，采用更短的设置。</small>
   ${toggle('create','允许使用创作室',cfg.create)}${toggle('games','允许进入益智乐园',cfg.games)}
   <button class="primary">保存家庭规则</button></form>`
  let content
  if(family==='overview'){
   const st=streakState(p)
   content=`<section class="familyHero"><div><small>${esc(p.grade||'学习空间')} · ${mode()} · 连续航海 ${st.days} 天（护航卡 ${st.freezes} 张）</small><h2>${name}的今天</h2><p>${status|| (logs.length?'已练习 '+logs.length+' 题，独立讲讲今天的收获吧。':'从一起读五分钟英语开始吧。')}</p>${button('coach','陪孩子复习 '+icon('arrow-right',15),'primary')}</div><img src="art/bear.svg" alt="小帆"></section>`
   content+=tiles([['notebook-tabs','今日作答',logs.length,'题','growth'],['timer','专注陪学',focus,'分钟','growth'],['sparkles','航海积分',pointsState(p).total,'分','growth'],['book-marked','待巩固',needs.length,'题','coach']])
   const bridge=watchBridge(p)
   content+='<div class="cpColumns"><div>'+(bridge?block('手表联动动态',bridge,more('coach','全部陪练')):'')+block('今日计划',plans(p),more('coach','安排任务'))+block('学校通知',familyRows(),more('messages'))+'</div><div>'+block('设备时间',times+'<div class="tcActions">'+pause+more('devices','管理设备')+'</div>')+block('近七天练习量',chart(weeks),more('growth','成长报告'))+'</div></div>'
  }else if(family==='growth'){
   const methods=[['words','英语','languages'],['math','数学','calculator'],['poem','语文','book-open'],['cards','综合','layers']]
   const detail=methods.map(([k,v,i])=>{
    const attempts=history.filter(l=>l.day>=today(-6)&&(l.subject||p.apps.find(a=>a.id===l.id)?.type)===k)
    return row(i,v,'近七天 '+attempts.length+' 题次',tag('答对 '+attempts.filter(a=>a.ok).length+' 题',!attempts.length))
   }).join('')
   const d=weeklyDigest(p,state)
   const digestBlock=block('本周无焦虑成长周报',`<p><b>${esc(d.highlight)}</b></p><p>本周自主练习 ${d.attempts} 题次（较上周 ${d.delta>=0?'+'+d.delta:d.delta}）· 专注 ${d.focusMins} 分钟 · 无屏听练 ${d.listenCount} 次 · 亲子讲解 ${d.teachCount} 次 · 攻克 ${d.resolvedFlags+d.mastered} 项。</p><p class="cpQuote">下周 5 分钟陪伴建议：${esc(d.nextStep)}</p>`,button('exportDigest','导出成长周报','soft'))
   content=digestBlock+'<div class="cpColumns">'+block('近七天练习量',chart(weeks)+'<p>近七天累计 '+weeks.reduce((a,b)=>a+b,0)+' 题次。关注孩子自身的纵向微进步，不与其他同学做排名对比。</p>')+block('各科学习',detail)+'</div>'+block('创作动态',work||empty('作品提交后，家长可在这里了解审核进度。'))
  }else if(family==='coach')content=coaching(p)
  else if(family==='devices')content='<div class="cpColumns">'+block('我的设备',deviceList+times,pause)+block('家庭规则',controls)+'</div>'
  else content=block('学校通知',familyRows())+block('老师与家庭的任务',plans(p),more('coach','反馈陪练'))
  return `<div class="familyShell"><div class="fmHead"><div class="tcBrand"><img src="brand/marks/sail.svg" alt=""><b>SAIL</b><span>家长端</span></div><div>${tag(mode())}${!live?button('home','返回学生端'):''}</div></div>
   <div class="fmNav">${Object.entries(familyNav).map(([key,[i,t]])=>button(key,icon(i,18)+t+(key==='messages'&&unread?'<em>'+unread+'</em>':''),family===key?'current':'')).join('')}</div>
   <div class="fmBody"><div class="tcTitle"><h1>${familyNav[family][1]}</h1><small>${demo?classroom()+' · ':''}${name}</small></div>${content}
   ${!live?(demo?'<div class="tcActions">'+button('teacher','教师工作台')+button('school','学校管理')+'</div>':'<small>本机预览使用当前学习空间。仅在此浏览器生效。</small>'):''}</div></div>`
 }
 function schoolView(){
  const cfg=policy(state),campus=state.campus||{}
  const rows=live?state.classes:[classSummary('c3',state),classSummary('c2',second??=secondClass())]
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  const day=Array.from({length:7},(_,i)=>rows.reduce((a,r)=>a+r.days[i],0))
  const all=button('pause:all',icon(cfg.paused?'play':'pause',16)+(cfg.paused?'恢复全校':'暂停全校'),'soft')
  const listing=rows.map(r=>row('users-round',classNames[r.id],r.active+' / '+r.count+' 人参与 · 正确率 '+percentage(r.right,r.attempts),more('detail:'+r.id,'查看'))).join('')
  const devices=Object.entries(deviceNames).map(([id,v])=>row(deviceIcons[id],v,live?'最近 5 秒保持连接':'配对后显示在线数量',tag(rows.reduce((n,x)=>n+x.devices[id],0)+' 台',true))).join('')
  const notices=(campus.news||[]).map(n=>row('notebook-tabs',bulletin[n.topic][0],(classNames[n.to]||'全校')+' · '+n.day+' · '+n.receipts+' 份回执',button('withdraw:'+n.id,'撤回','text'))).join('')||empty('还没有发布学校通知。')
  const compliance=block('教育部 2025 AI 教学合规自检',row('lock-keyhole','小学阶段无开放公网生成','手表与学生端采用受控提示词与分龄策略，防止独自滥用开放式大模型',tag('已生效'))+
   row('layers','作品先审后发与一键撤回','所有 SAIL Studio 共创作品经本班教师审核后才对同学可见',tag('已生效'))+
   row('circle-check','零录音采集与匿名汇总','手表语音唤醒与亲子讲解全程不录音、不上传；校园看板零个人身份信息',tag('已生效'))+
   row('timer','双端护眼与作息硬锁止','全校屏幕上限与家庭休息时段取更短值执行，离线手表本地 RTC 同步生效',tag('已生效')))
  const health=block('全校习惯与手表联动健康',row('timer','今日累计专注学习','含腕上专注与安静陪学（匿名汇总）',tag(sum('focusMins')+' 分钟'))+
   row('headphones','今日无屏护眼听练','耳机与小帆玩偶音响零蓝光回想跟读',tag(sum('listenCount')+' 次'))+
   row('smile','今日亲子「讲给家人听」','不录音不打分，促进家庭口头复述表达',tag(sum('teachCount')+' 次'))+
   row('watch','手表标疑待讲评热点','已自动汇聚至各班教师端辅助课前精准讲评',tag(sum('watchFlags')+' 题'))+
   row('sparkles','连续航海 2 天以上','温和个人连胜与护航卡机制，无班级排名焦虑',tag(sum('streakActive')+' 人')))
  let content
  if(school==='overview')content=`<div class="schoolHero"><div><small>SAIL CAMPUS　/　虚构演示学校</small><h2>${sum('active')} 位同学今天参与了学习</h2><p>${rows.length} 个班级 · 今日累计完成 ${sum('attempts')} 题次 · 专注 ${sum('focusMins')} 分钟</p>${button('news','发布学校通知 '+icon('arrow-right',15),'primary')}</div>
   <div class="cpOrbit" style="--turn:${percentage(sum('active'),sum('count'))}"><div><strong>${percentage(sum('active'),sum('count'))}</strong><small>参与率</small></div></div></div>`+
   tiles([['users-round','在班学生',sum('count'),'人','classes'],['monitor','在线设备',sum('online'),'台','fleet'],['watch','手表热点',sum('watchFlags'),'题','classes'],['lock-keyhole','作品待审',sum('pending')+sum('reported'),'份','policy']])+
   '<div class="tcSplit">'+block('七天练习趋势',chart(day),tag('题次',true))+block('班级动态',listing,more('classes','全部'))+'</div><div class="cpColumns">'+health+compliance+'</div>'+block('学校通知',notices,more('news','管理'))
  if(school==='classes')content=block('教学情况',`<div class="tcTable"><table><thead><tr><th>班级</th><th>今日参与</th><th>答题次数</th><th>正确率</th><th>待复练</th><th>任务完成</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td>${classNames[r.id]}</td><td>${r.active} / ${r.count}</td><td>${r.attempts}</td><td>${percentage(r.right,r.attempts)}</td><td>${r.needs}</td><td>${r.done} / ${r.todo}</td><td>${more('detail:'+r.id)}</td></tr>`).join('')}</tbody></table></div>`)+block('近七天练习量',chart(day))
  if(school==='fleet')content='<div class="cpColumns">'+block('设备在线情况',devices)+block('分班管理',rows.map(r=>row('users-round',classNames[r.id],r.online+' 台在线 · '+(cfg.paused||campus.paused?.[r.id]?'已暂停':r.lesson?'上课中':'可用'),button('pause:'+r.id,campus.paused?.[r.id]?'恢复班级':'暂停班级','soft'))).join('')+'<p>暂停期间会停止播放与收音。恢复后仍遵守家庭限制。</p>',all)+'</div>'
  if(school==='news')content='<div class="cpColumns">'+block('发送通知',`<form id="campusNews"><label>接收范围<select name="to">${select({all:'全校',...classNames})}</select></label><label>选择内容<select name="topic" id="cpTopic">${select(bulletin.map(b=>b[0]))}</select></label><p class="cpQuote" id="cpPreview">${bulletin[0][1]}</p><button class="primary">发布给学生和家长</button></form>`)+block('已发布与回执',notices)+'</div>'
  if(school==='policy')content='<div class="cpColumns">'+block('全校使用规则',`<form id="campusRules">${timeSelect('screen','每日屏幕时间上限',cfg.screen??120,[15,30,45,60,90,120])}${toggle('create','开放创作室',cfg.create!==false)}${toggle('games','开放益智乐园',cfg.games!==false)}<p>家庭可设置更短的时长。关闭活动会让正在使用的学生回到休息页。</p><button class="primary">应用全校规则</button></form>`)+block('安全汇总',row('lock-keyhole','内容拦截','仅统计类别和次数',tag(sum('holds')+' 次'))+row('layers','待教师审核','由对应班级老师处理',tag(sum('pending')+' 份'))+row('circle-alert','举报复核','复核期间作品已隐藏',tag(sum('reported')+' 份')))+'</div>'+compliance
  return `<div class="teacherShell schoolShell"><aside class="tcRail"><div class="tcBrand"><img src="brand/marks/sail.svg" alt=""><b>SAIL</b><span>学校端</span></div>
   <div class="tcNav">${Object.entries(schoolNav).map(([k,[i,t]])=>button(k,icon(i)+t,k===school?'current':'')).join('')}</div>
   <div class="tcExit">${!live?button('teacher','教师工作台')+button('parent','家长端')+button('home','学生端'):''}</div></aside>
   <div class="tcDesk"><div class="tcTop"><div>${icon('graduation-cap')} 星帆实验小学 <span>${mode()}</span></div><div>${today()} <b>校</b></div></div>
   <div class="tcBody"><div class="tcTitle"><h1>${schoolNav[school][1]}</h1>${tag(cfg.paused?'全校已暂停':'全校开放')}</div>${content}
   <small>仅展示虚构学校的班级汇总。${live?'配对设备的活动自动更新。':'三班联动当前演示，二班为独立样例。'}</small></div></div></div>`
 }
 async function apply(a,role,msg){
  try{
   let message
   if(live)message=await live.send(a)
   else{
    if(role==='school'&&demo)updateSchool(state.campus??={},a)
    else if(role==='parent')message=updateFamily(state,selected(),a)
    else throw Error('当前仅供预览。')
    save()
   }
   dialog.close();render();toast(message||msg)
  }catch(e){toast(e.message)}
 }
 function act(key,role){
  const [cmd,arg,arg2]=key.split(':')
  if(Object.hasOwn(role==='school'?schoolNav:familyNav,cmd)){
   if(role==='school')school=cmd
   else family=cmd
   render();window.scrollTo(0,0);return
  }
  if(!live&&['home','teacher','school','parent'].includes(cmd))return go('tablet',cmd)
  const p=selected(),cfg=limits(p)
  if(role==='parent'){
   if(cmd==='familyPause')return apply({type:'pauseFamily',value:!cfg.paused},role,cfg.paused?'已恢复家庭设备。':'已暂停家庭设备。')
   if(cmd==='device')return apply({type:'device',device:arg,value:!cfg.disabled?.includes(arg)},role,'设备设置已更新。')
   if(cmd==='ack')return apply({type:'ack',id:arg},role,'回执已送达。')
   if(cmd==='praise')return apply({type:'praise',choice:+arg,teachId:arg2},role,'鼓励已送到孩子的手表。')
   if(cmd==='replyTime')return apply({type:'replyTimeRequest',decision:arg},role,arg==='approve'?'已同意延长 10 分钟。':'已温和提醒孩子休息。')
   if(cmd==='exportDigest'){download(digestHtml(p,state),'SAIL-成长周报-'+today()+'.html','text/html;charset=utf-8');toast('已导出本周无焦虑成长周报。');return}
  }
  if(role!=='school')return
  if(cmd==='detail'){
   const r=(live?state.classes:[classSummary('c3',state),classSummary('c2',second??=secondClass())]).find(x=>x.id===arg)
   if(r)modal(classNames[arg],'<p>近七天练习量 · 题次</p>'+chart(r.days)+row('monitor','在线设备',r.online+' 台')+row('layers','创作审核',r.pending+' 份待审 · '+r.reported+' 份复核')+row('list-checks','教师任务',r.done+' / '+r.todo+' 项完成'))
  }
  if(cmd==='withdraw')return apply({type:'withdraw',id:arg},role,'已撤回通知。')
  if(cmd==='pause'){
   const paused=arg==='all'?policy(state).paused:state.campus?.paused?.[arg]
   const text=(paused?'恢复':'暂停')+(classNames[arg]||'全校')+'的设备'
   return modal(text,'<p>此操作会影响范围内已连接的学生设备。学习记录会保留。</p><div class="actions">'+button((paused?'resumeNow':'pauseNow')+':'+arg,'确认'+(paused?'恢复':'暂停'),'primary')+'</div>')
  }
  if(['pauseNow','resumeNow'].includes(cmd))return apply({type:'pause',to:arg,value:cmd==='pauseNow'},role,'学校设备规则已更新。')
 }
 function submit(id,data,role){
  const flags={screen:data.screen,create:!!data.create,games:!!data.games}
  if(id==='familyFeedback')data.topic=topics?.[Number(data.group?.slice(5))]
  if(id==='familyFeedback'||id==='familyPlan')return apply({type:id==='familyFeedback'?'roleFeedback':'rolePlan',...data},role,'已更新学生记录。')
  if(id==='familyLimits')return apply({...data,...flags,type:'limits'},role,'家庭规则已保存。')
  if(id==='campusNews')return apply({type:'announce',to:data.to,topic:+data.topic},role,'已发布学校通知。')
  if(id==='campusRules')return apply({...flags,type:'schoolPolicy'},role,'已应用全校规则。')
 }
 return {familyView,schoolView,act,submit,topic(v){document.querySelector('#cpPreview').textContent=bulletin[+v][1]}}
}
