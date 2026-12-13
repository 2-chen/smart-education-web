import key from './teacher-key.js?v=school2'

// An in-memory, short-lived confirmation for this teacher view, separate from classroom credentials.
export async function verifyAccess(token,challenge,now=Date.now(),publicJwk=key){
 const [prefix,nonce,until,sig,...rest]=token.trim().split('.')
 if(prefix!=='SAIL-review-v1'||nonce!==challenge||!/^\d{13}$/.test(until)||+until<=now||+until>now+900000||rest.length||!/^[-_A-Za-z0-9]{86}$/.test(sig||''))return 0
 const publicKey=await crypto.subtle.importKey('jwk',publicJwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
 const ok=await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,
  Uint8Array.from(atob(sig.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)),
  new TextEncoder().encode([prefix,nonce,until].join('.')))
 return ok?+until:0
}
