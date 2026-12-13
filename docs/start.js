import {btn,esc,icon,select} from './ui.js'
import {unique} from './recipes.js?v=school2'

export function student({name='',grade=''}={}){
 return {name:name.trim(),grade:grade.trim(),pace:1,author:unique(),playCode:unique().slice(0,8).toUpperCase(),
  apps:[],courses:{},decks:{},logs:[],welcome:true}
}

// A named entry opens its own local profile. Never reset another learner's data.
export function startSpace(state,hash){
 const name=new URLSearchParams(hash.slice(1)).get('start')?.trim()
 if(!name||name.length>6||/[\u0000-\u001f<>]/.test(name))return -1
 const found=state.people.findIndex(person=>person.entry===name)
 if(found!==-1)return found
 return state.people.push({...student({name}),entry:name})-1
}
const grades=['学前班','一年级','二年级','三年级','四年级','五年级','六年级','初一','初二','初三','高一','高二','高三','其他']
export function welcome(p){
 const opts=Object.fromEntries([...grades,...(p.grade?[p.grade]:[])].map(v=>[v,v]))
 return `<section class="welcome">
 <div class="setupCopy">
 <div class="date">${icon('sparkles',17)} 欢迎来到 SAIL</div>
 <h1>${p.name?'你好，'+esc(p.name):'开启你的学习空间'}</h1>
 <p>我是小帆。先认识一下，再一起选教材吧。</p>
 <form id="welcome">
 <div class="fields"><label>怎么称呼你？<input name="name" autocomplete="off" maxlength="6" placeholder="填写昵称" value="${esc(p.name)}"></label>
 <label>你读几年级？<select name="grade">${select({'':'选择年级',...opts},p.grade)}</select></label></div>
 <div class="launchActions"><button class="primary" value="books">下一步，选教材 ${icon('arrow-right',17)}</button>
 <button class="text" value="skip">先逛逛</button></div>
 </form></div>
 <div class="welcomeArt" aria-hidden="true"><img src="art/bear.svg" alt="">${icon('book-open',25)}${icon('headphones',24)}${icon('sparkles',21)}</div>
 </section>`
}
export function firstSteps(isNew=false){
 const actions=[
  isNew?['firstCreate','sparkles','SAIL Studio','和小帆一起创造应用']:['books','book-open-text','选择教材','从课本里的一个单元开始'],
  ['import','file-up','导入资料','用自己的词表或题目练习'],
  ['page:schedule','calendar-days','安排课表','添加课程和上课时间']
 ]
 return `<div class="firstSteps">${actions.map(([act,i,title,desc])=>btn(act,
  '<span>'+icon(i,23)+'</span><div><b>'+title+'</b><small>'+desc+'</small></div>'+icon('chevron-right',18))).join('')}</div>`
}
