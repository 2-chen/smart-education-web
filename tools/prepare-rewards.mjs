import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {generateKeyPairSync,createPublicKey} from 'node:crypto'
const privateFile=new URL('../teacher-key.local',import.meta.url)
if(!existsSync(privateFile)){
 const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'})
 writeFileSync(privateFile,privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600})
}
const key=createPublicKey(readFileSync(privateFile)).export({format:'jwk'})
writeFileSync(new URL('../docs/teacher-key.js',import.meta.url),'// Only the public verification key belongs in the student app.\nexport default '+JSON.stringify(key)+'\n')
