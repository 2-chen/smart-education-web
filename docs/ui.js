const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(name,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="art/icons.svg#${name}"/></svg>`
const btn=(action,label,cls='',attr='')=>`<button type="button" class="${cls}" data-act="${action}" ${attr}>${label}</button>`
const ib=(action,i,label,cls='')=>btn(action,icon(i),cls,`aria-label="${label}" title="${label}"`)
const select=(values,val)=>Object.entries(values).map(([k,v])=>`<option value="${k}" ${k===val?'selected':''}>${esc(v)}</option>`).join('')
const head=(title,actions='')=>`<div class="title section"><h1>${title}</h1>${actions}</div>`
const empty=s=>`<div class="panel empty">${s}</div>`
export {btn,ib,icon,esc,select,head,empty}
export function download(content,name,type){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([content],{type}))
 link.download=name
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
