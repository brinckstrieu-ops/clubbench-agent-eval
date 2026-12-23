import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const db=read('results.json'),map=read('mapping.json'),ground=[],review=[];
const write=(p,rows)=>fs.writeFileSync(p,rows.map(x=>JSON.stringify(x)).join('\n')+'\n');
const digest=x=>createHash('sha256').update(x).digest('hex');
const prompt=fs.readFileSync('judge-prompt.txt','utf8');
const hard=[11,12,13,14,15,16,17,18],procedural=[1,2,3,4,5,6,7,8,9,19];
for(const r of db.runs){
 const j=read('judgments/'+r.id+'.json'),raw=fs.readFileSync('blind/'+r.id+'.json','utf8');
 const payload={model:db.judge,reasoning_effort:'high',max_tokens:8192,response_format:{type:'json_object'},messages:[{role:'system',content:prompt},{role:'user',content:raw}]};
 assert.equal(digest(JSON.stringify(payload)),j.requestHash);
 const attempt=fs.readdirSync('judgments').filter(k=>k.startsWith(r.id+'-')).map(k=>read('judgments/'+k)).find(a=>a.requestId===j.requestId);
 const {result,...meta}=j;assert.deepEqual(attempt,meta);assert.equal(j.digest,map.find(x=>x.id===r.id).digest);
 for(const [i,c] of r.checks.entries()){
  const n=i+1,s=db.spec[i];
  const family=hard.includes(n)?'结果与业务约束':procedural.includes(n)?'过程与事件处置':n===10?'交付事实抽核':'一致性汇总';
  assert.equal(c.id,s.id);
  ground.push({sample:r.id,seed:r.seed,sourceHash:r.hash,family,rule:s.id,name:s.name,trigger:s.trigger,expected:s.required,status:c.status,observations:c.events,notObserved:c.status==='na'?s.na:undefined});
 }
 for(const [dim,z] of Object.entries(j.result)){
  assert(z.score===null?z.steps.length===0:z.steps.length>=1&&z.steps.length<=4&&[0,1,2].includes(z.score));
  review.push({sample:r.id,judge:j.reported,dimension:dim,...z,requestId:j.requestId,requestHash:j.requestHash,flags:r.flags});
 }
}
assert.equal(ground.length,80);assert.equal(review.length,12);assert(!ground.some(x=>'judge' in x));
write('gt.jsonl',ground);write('kimi.jsonl',review);
console.log('Verified request bodies, receipts, 80 GT rows and 12 judge rows');
