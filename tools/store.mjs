import {readFileSync,writeFileSync,renameSync,unlinkSync,existsSync} from 'node:fs'

export function loadStore(filePath){
 if(!filePath||!existsSync(filePath))return null
 try{
  const data=JSON.parse(readFileSync(filePath,'utf8'))
  if(!data||data.version!==1||!data.rooms||!data.campus)return null
  return data
 }catch{
  return null
 }
}

export function saveStore(filePath,{rooms,campus}){
 if(!filePath)return
 const cleanRooms={}
 for(const [id,room] of Object.entries(rooms)){
  const {campus:_,...rest}=room
  cleanRooms[id]=rest
 }
 const payload=JSON.stringify({version:1,savedAt:Date.now(),campus,rooms:cleanRooms})
 const tmp=filePath+'.tmp'
 writeFileSync(tmp,payload,'utf8')
 renameSync(tmp,filePath)
}

export function clearStore(filePath){
 if(!filePath)return
 try{if(existsSync(filePath))unlinkSync(filePath)}catch{}
}
