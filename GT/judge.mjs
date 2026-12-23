import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const model='kimi-k3.1-pro',base='https://api.moonshot.cn/v1/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
async function secret(){
 if(!process.argv.includes('--stdin')&&process.env.KIMI_API_KEY)return process.env.KIMI_API_KEY;
 const s=process.stdin;assert(s.isTTY);s.setRawMode(true);assert(s.isRaw);
 return new Promise(ok=>{let raw='';const t=setTimeout(()=>process.exit(7),120000);
 s.on('data',function on(b){raw+=b.toString('utf8');if(raw.length>400||raw.includes('\u0003'))process.exit(6);if(!/[\r\n]/.test(raw))return;
 s.off('data',on);s.pause();clearTimeout(t);if(!/^sk-[\w-]{20,320}$/.test(raw.trim()))process.exit(5);ok(raw.trim());raw=''});
 console.log('READY-HIDDEN');});
}
const key=await secret();
async function call(route,body){
 assert(['models','chat/completions'].includes(route));
 const r=await fetch(base+route,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},redirect:'error',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(body?420000:25000)});
 const j=await r.json().catch(()=>({}));
 if(!r.ok){const txt=String(j.error?.message||'').replaceAll(key,'[removed]').replace(/sk-[\w-]+/gi,'[redacted]').replace(/[\w-]{25,}/g,'[id]').slice(0,150);console.log('HTTP',r.status,txt);throw Error('HTTP '+r.status)}
 return j;
}
const list=await call('models').catch(()=>null);
if(!list){console.log('STOP model list');process.exit(2)}
const available=list.data?.some(x=>x.id===model);
console.log('MODELS',model,available?'available':'not listed');
if(!available||process.argv.includes('--check'))process.exit(available?0:3);
const map=read('mapping.json'),prompt=fs.readFileSync('judge-prompt.txt','utf8');
const hash=x=>createHash('sha256').update(x).digest('hex');
const dest='judgments';fs.mkdirSync(dest,{recursive:true});
let used=0;
function valid(obj,p){
 for(const dim of ['plan','adapt','handoff']){
  const z=obj[dim];if(!z||![0,1,2,null].includes(z.score)||typeof z.note!=='string'||!z.note.trim()||!Array.isArray(z.steps)||z.steps.length>4||z.steps.some(k=>!Number.isInteger(k)||k<1||k>p.n))return false;
  if((z.score===null)!==(z.steps.length===0))return false;
  if(!p.hasAnswer&&dim==='handoff'&&z.score!==null)return false;
 }
 return true;
}
for(const p of map){
 const path=dest+'/'+p.id+'.json',raw=fs.readFileSync('blind/'+p.id+'.json','utf8');
 assert.equal(hash(raw),p.digest);
 if(fs.existsSync(path)){const prev=read(path);assert(prev.promptHash===hash(prompt)&&prev.digest===p.digest&&valid(prev.result,p));continue;}
 const body={model,reasoning_effort:'high',max_tokens:8192,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:raw}]};
 const count=()=>fs.readdirSync(dest).filter(x=>x.endsWith('.attempt.json')).length;
 if(count()>=12)throw Error('budget');
 const audit=dest+'/'+p.id+'-'+String(count()+1).padStart(2,'0')+'.attempt.json';
 const meta={model,id:p.id,begin:new Date().toISOString(),promptHash:hash(prompt),digest:p.digest,requestHash:hash(JSON.stringify(body)),effort:body.reasoning_effort,limit:body.max_tokens};
 const write=(name,o)=>{const txt=JSON.stringify(o,null,2);assert(!txt.includes(key)&&!/sk-[\w-]{20,}|reasoning_content/i.test(txt));fs.writeFileSync(name,txt)};
 write(audit,meta);
 const response=await call('chat/completions',body).catch(()=>null);
 if(!response){console.log('STOP incomplete',p.id);process.exit(4)}
 const choice=response.choices?.[0],u=response.usage||{};
 const done={...meta,received:new Date().toISOString(),reported:response.model,requestId:response.id,usage:u,finish:choice?.finish_reason||null};
 write(audit,done);
 if(!/^kimi-k3\.1-pro(?:-\d+)?$/.test(response.model||'')||!u.total_tokens){console.log('STOP model or usage',String(response.model).slice(0,46));process.exit(5)}
 let result;try{result=JSON.parse(choice.message.content)}catch{}
 if(!result||!valid(result,p)||done.finish!=='stop'){
   console.log('STOP invalid',p.id,done.finish,Object.keys(result||{}).slice(0,4).join(','));process.exit(6);
 }
 write(path,{...done,result});
 console.log('#'+(++used),p.id,done.reported,u.total_tokens,done.finish);
}
console.log('END complete',map.length);process.exit(0);
