import {student} from './start.js?v=studio1'
import {setCourses} from './courses.js?v=launch1'
import {pool,today,record,decks} from './model.js?v=school2'
import {ideas} from './inspiration.js'
import {unique} from './recipes.js?v=school2'
import {revise} from './program.js'
import {queue} from './guardian.js'

// This fictional class lives under its own localStorage key.
export function demoClass(){
 const people=['小禾','晨晨','阿澄','小鹿','小宇','安安','星星','一诺','朵朵','可可','乐乐','沐沐'].map((name,i)=>{
  const p={...student({name,grade:'五年级'}),welcome:false,playCode:'DE00'+(1000+i)}
  setCourses(p,{wordsDeck:'earth',wordsBook:'沪教版（深圳）五年级上册',wordsUnit:decks.earth.title,mathDeck:'decimal',mathBook:'五年级上册',mathUnit:'小数乘法',mathMode:'times'})
  for(let day=-6;day<=0;day++){
   const n=[5,8,6,10,8,12,10][day+6]
   if((i+day+12)%12>=n)continue
   for(let j=0;j<6+((i+day+8)%4);j++){
    const a=p.apps[j%2]
    const mode=a.type==='words'?['meaning','spell','cloze'][(j/2+i)%3]:'times'
    const rows=pool(a,p)
    const row=rows[(i*7+day*3+j+rows.length*3)%rows.length]
    const wrong=day===0&&i===0?j===0||j===1||j===2||j===6:(i*5+j*13+day*2+30)%11<(mode==='spell'?5:mode==='times'?2:1)
    record(p,a,row,!wrong,mode,false,{day:today(day),device:'tablet',subject:a.type})
   }
  }
  return p
 })
 const state={index:0,people,artworks:[],demoDay:today()}
 for(const [index,idea] of [[1,0],[2,1]]){
  const p=people[index],work={id:unique(),history:[]}
  revise(work,ideas[idea],'从范例开始')
  p.works=[work];queue(state,p,work.history[0].project,work,unique)
 }
 return state
}

// A second independent cohort for comparing school-level activity.
export function secondClass(){
 const room=demoClass()
 room.people=room.people.slice(0,9)
 room.people.forEach((p,i)=>{
  p.playCode='DE02'+(1000+i)
  p.name=['笑笑','皓皓','杉杉','晨光','朵儿','小童','心心','小林','悦悦'][i]
  p.logs=p.logs.filter((_,j)=>(i+j)%4!==0)
 })
 room.artworks=room.artworks.slice(0,1)
 return room
}
