import key from './teacher-key.js?v=school2'
import {today} from './model.js?v=school2'

export const initialSeconds=600,maxBonus=600,pointsPerReward=30,rewardMinutes=5,maxDailyPoints=60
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
