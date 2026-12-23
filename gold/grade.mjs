import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {gold as refs,manifest} from './gold.mjs';
console.log(manifest.version);
const txt=fs.readFileSync(process.argv[2],'utf8').trim().replace(/^\uFEFF/,'');
const entries=txt.startsWith('[')?JSON.parse(txt):txt.split('\n').map(s=>JSON.parse(s));
assert(Array.isArray(entries)&&entries.length);
const used=new Set(),audit=[];
for(const a of entries){
 const r=refs.find(v=>v.id===a.id);
 assert(r&&!used.has(a.id),'未知或重复题号 '+a.id);used.add(a.id);
 if(a.questionHash)assert.equal(a.questionHash,r.questionHash,'题目版本不一致');
 const q=a.id.startsWith('Q');
 assert((q?['pass','fail','na','pending']:[0,1,2,null]).includes(a.label),'标签无效 '+a.id);
 audit.push({id:a.id,match:a.label===r.label,reference:r.label,review:a.label,seen:!!a.revealedBefore});
}
for(const k of ['Q','J']){
 const rows=audit.filter(x=>x.id.startsWith(k)),diff=rows.filter(x=>!x.match);
 console.log(k,{submitted:rows.length,available:refs.filter(x=>x.id.startsWith(k)).length,matched:rows.length-diff.length,agreement:rows.length?(rows.length-diff.length)/rows.length:null,previouslyRevealed:rows.filter(x=>x.seen).length,disagreements:diff});
}
