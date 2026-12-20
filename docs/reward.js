import key from './teacher-key.js?v=school2'
import {today} from './model.js?v=school2'

export const initialSeconds=600,maxBonus=600,pointsPerReward=30,rewardMinutes=5,maxDailyPoints=60,freezeCost=20,maxFreezes=2
export function daily(p){
 if(p.play?.day!==today())p.play={day:today(),used:0,bonus:0,claimed:[],solved:0,chessBest:null}
 return p.play
}
export function pointsState(p){
 if(!p.sailPoints||typeof p.sailPoints.total!=='number')p.sailPoints={day:today(),earned:0,total:0}
 if(p.sailPoints.day!==today()){p.sailPoints.day=today();p.sailPoints.earned=0}
 return p.sailPoints
}
export function awardPoints(p,amount){
 if(!Number.isFinite(amount)||amount<=0)return 0
 const s=pointsState(p)
 const gain=Math.max(0,Math.min(Math.round(amount),maxDailyPoints-s.earned))
 s.earned+=gain;s.total+=gain
 return gain
}
export function redeemPoints(p){
 const s=pointsState(p),d=daily(p)
 if(s.total<pointsPerReward)throw Error('航海积分不足，需要 '+pointsPerReward+' 积分（当前 '+s.total+' 积分）。')
 if(d.bonus+rewardMinutes*60>maxBonus)throw Error('今天兑换或奖励的益智时长已达上限（10 分钟）。')
 s.total-=pointsPerReward
 d.bonus+=rewardMinutes*60
 return rewardMinutes
}
function dayGap(a,b){
 if(!a||!b)return 999
 return Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000)
}
function prevDay(day){
 return new Date(Date.parse(day+'T00:00:00Z')-86400000).toISOString().slice(0,10)
}
export function streakState(p,day=today()){
 if(!p.streak||typeof p.streak.days!=='number')p.streak={days:0,lastDay:'',freezes:1,shieldedDay:''}
 const st=p.streak
 if(st.lastDay){
  const gap=dayGap(st.lastDay,day)
  if(gap===2&&st.freezes>0){
   st.freezes--
   st.lastDay=prevDay(day)
   st.shieldedDay=day
  }else if(gap>1){
   st.days=0
  }
 }
 return st
}
export function touchStreak(p,day=today()){
 const st=streakState(p,day)
 if(st.lastDay===day)return st
 const gap=dayGap(st.lastDay,day)
 st.days=gap===1?st.days+1:1
 st.lastDay=day
 if(st.days>0&&st.days%3===0&&st.freezes<maxFreezes)st.freezes++
 return st
}
export function buyFreeze(p){
 const s=pointsState(p),st=streakState(p)
 if(st.freezes>=maxFreezes)throw Error('护航冻结卡已满（最多持有 '+maxFreezes+' 张）。')
 if(s.total<freezeCost)throw Error('航海积分不足，需要 '+freezeCost+' 积分兑换护航卡。')
 s.total-=freezeCost
 st.freezes++
 return st.freezes
}
export const timeLeft=p=>Math.max(0,initialSeconds+daily(p).bonus-daily(p).used)
export const clock=n=>[Math.floor(n/60),n%60].map(i=>String(i).padStart(2,'0')).join(':')
export async function redeem(p,token){
 const [code,day,amount,serial,sig,...extra]=token.trim().split('#reward=').at(-1).split('.')
 if(extra.length||!/^[-_A-Za-z0-9]{86}$/.test(sig||'')||!/^\w{16}$/.test(serial)||!['3','5','10'].includes(amount))throw Error('请检查奖励码是否完整。')
 if(code!==p.playCode)throw Error('请切换到老师指定的学生空间。')
 if(day!==today())throw Error('奖励限签发当天领取。')
 const publicKey=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 const valid=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,
  Uint8Array.from(atob(sig.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)),
  new TextEncoder().encode([code,day,amount,serial].join('.')))
 if(!valid)throw Error('奖励码验证失败，请向老师确认。')
 const d=daily(p)
 if(d.claimed.includes(serial))throw Error('这份奖励已领取。')
 if(d.bonus+60*amount>maxBonus)throw Error('每天最多增加 10 分钟，请老师调整奖励时长。')
 d.bonus+=60*amount
 d.claimed.push(serial)
 return amount
}
