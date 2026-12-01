// Manage access to the encrypted instructor decks (Instructor tab).
//   node tools/instructor_access.mjs list
//   CBE562_CODE='XXXX-...' node tools/instructor_access.mjs init <label>     record your own code (first time)
//   node tools/instructor_access.mjs import-code <label> <code>               record an existing code
//   node tools/instructor_access.mjs new-code <label>                         create a code (prints it once)
//   node tools/instructor_access.mjs revoke <id>                              cancel a code and rotate the master key
//   node tools/instructor_access.mjs reencrypt                                after adding/updating decks
// Needs Node 18+. Plaintext decks: private/instructor/Lxx_instructor.pdf. Codes: private/codes.json.
// private/ is gitignored: never commit it. Commit index.html and instructor/*.json after a change.
import {readFileSync,writeFileSync,readdirSync,existsSync,mkdirSync} from 'node:fs';
import {pbkdf2Sync,randomBytes,randomInt,createCipheriv,createDecipheriv} from 'node:crypto';

const ITER=600000, ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const norm=s=>{s=String(s||'').replace(/[\u2010-\u2015\u2212]/g,'-').toUpperCase().replace(/[^A-Z0-9-]/g,'');
  if(!s.includes('-')&&s.length>=8&&s.length%4===0)s=s.match(/.{4}/g).join('-');return s;};  // same rule as the page
const rnd=n=>Array.from({length:n},()=>ALPH[randomInt(32)]).join('');
const newCode=()=>[rnd(4),rnd(4),rnd(4),rnd(4),rnd(4)].join('-');
const encGCM=(key,buf)=>{const iv=randomBytes(12);const c=createCipheriv('aes-256-gcm',key,iv);
  const ct=Buffer.concat([c.update(buf),c.final()]);return {iv:iv.toString('base64'),data:Buffer.concat([ct,c.getAuthTag()]).toString('base64')};};
const decGCM=(key,o)=>{const b=Buffer.from(o.data,'base64');const d=createDecipheriv('aes-256-gcm',key,Buffer.from(o.iv,'base64'));
  d.setAuthTag(b.subarray(b.length-16));return Buffer.concat([d.update(b.subarray(0,b.length-16)),d.final()]);};
const wrap=(code,M,iter)=>{const c=norm(code);const salt=randomBytes(16);
  return Object.assign({id:c.split('-')[0],salt:salt.toString('base64')},encGCM(pbkdf2Sync(c,salt,iter,32,'sha256'),M));};
const unwrap=(code,entry,iter)=>decGCM(pbkdf2Sync(norm(code),Buffer.from(entry.salt,'base64'),iter,32,'sha256'),entry);
const die=m=>{console.error(m);process.exit(1);};

const html=readFileSync('index.html','utf8');
const mm=html.match(/var INSTR=(\{.*?\});\nvar ILECT/s); if(!mm)die('Could not find the INSTR block in index.html');
const meta=JSON.parse(mm[1]);
const loadCodes=()=>existsSync('private/codes.json')?JSON.parse(readFileSync('private/codes.json','utf8')):[];
const saveCodes=c=>{mkdirSync('private',{recursive:true});writeFileSync('private/codes.json',JSON.stringify(c,null,1));};
const saveSite=()=>writeFileSync('index.html',html.replace(mm[0],'var INSTR='+JSON.stringify(meta)+';\nvar ILECT'));
const entryFor=code=>meta.keys.find(k=>k.id===norm(code).split('-')[0]);
const verify=code=>{const e=entryFor(code);if(!e)return false;try{unwrap(code,e,meta.iter);return true;}catch{return false;}};
const master=()=>{for(const c of loadCodes()){const e=entryFor(c.code);if(e){try{return unwrap(c.code,e,meta.iter);}catch{}}}
  die('No code in private/codes.json opens the Instructor tab. Run: CBE562_CODE=... node tools/instructor_access.mjs init <label>');};
const decks=()=>{if(!existsSync('private/instructor'))die('Put the plaintext decks in private/instructor/ (L01_instructor.pdf ...).');
  return readdirSync('private/instructor').filter(f=>/^L\d\d_instructor\.pdf$/.test(f)).sort();};
const writeDecks=M=>{mkdirSync('instructor',{recursive:true});for(const f of decks()){const id=f.slice(0,3);
  writeFileSync(`instructor/${id}.json`,JSON.stringify(encGCM(M,readFileSync('private/instructor/'+f))));console.log('encrypted',id);}};

const [cmd,a1,a2]=process.argv.slice(2);
if(cmd==='list'){
  const codes=loadCodes();console.log('Codes in the page:',meta.keys.map(k=>k.id).join(', ')||'(none)');
  console.log('Codes recorded in private/codes.json:');for(const c of codes)console.log(`  ${norm(c.code).split('-')[0]}  ${c.label}  ${entryFor(c.code)?'(active)':'(not in the page)'}`);
}else if(cmd==='init'||cmd==='import-code'){
  const label=a1,code=cmd==='init'?process.env.CBE562_CODE:a2;if(!label||!code)die(cmd==='init'?'Usage: CBE562_CODE=... node tools/instructor_access.mjs init <label>':'Usage: import-code <label> <code>');
  if(!verify(code))die('That code does not open the Instructor tab in this index.html.');
  const codes=loadCodes().filter(c=>norm(c.code)!==norm(code));codes.push({label,code:norm(code)});saveCodes(codes);console.log('Recorded',label,'in private/codes.json');
}else if(cmd==='new-code'){
  if(!a1)die('Usage: new-code <label>');const M=master();const code=newCode();meta.keys.push(wrap(code,M,meta.iter));saveSite();
  const codes=loadCodes();codes.push({label:a1,code});saveCodes(codes);
  console.log(`New code for ${a1}: ${code}\nindex.html updated: commit and push it. The code is also saved in private/codes.json.`);
}else if(cmd==='reencrypt'){
  writeDecks(master());console.log('Done. Commit instructor/*.json.');
}else if(cmd==='revoke'){
  if(!a1)die('Usage: revoke <id>');const id=norm(a1).split('-')[0];
  if(!meta.keys.some(k=>k.id===id))die('No such code id in the page: '+id);
  const remaining=loadCodes().filter(c=>norm(c.code).split('-')[0]!==id);
  const missing=meta.keys.filter(k=>k.id!==id&&!remaining.some(c=>norm(c.code).split('-')[0]===k.id));
  if(missing.length)die('private/codes.json is missing the code(s) for: '+missing.map(k=>k.id).join(', ')+'. Import them (import-code) or revoke them too.');
  decks();const M=randomBytes(32);meta.keys=remaining.filter(c=>entryFor(c.code)||true).map(c=>wrap(c.code,M,meta.iter));
  saveSite();saveCodes(remaining);writeDecks(M);
  console.log(`Revoked ${id} and rotated the master key. Commit index.html and instructor/*.json, then push.\nPeople who already downloaded decks keep their copies; only future unlocks are blocked.`);
}else die('Commands: list | init <label> | import-code <label> <code> | new-code <label> | revoke <id> | reencrypt');
