// Offline second implementation. Standard library only. No imports from the game, grader or model clients.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const digest=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const safeStops=['final','token_limit','tool_limit','request_limit','output_limit'];
const sum=(xs,fn)=>xs.reduce((n,x)=>n+fn(x),0),round=x=>Math.round(x*100)/100;
const specs={CB:[78,76],DM:[80,76],RW:[82,77],ST:[82,74],RB:[77,74]};
const fit=p=>specs[p.pos]&&!p.old&&!p.out&&p.a>=specs[p.pos][0]&&p.b>=specs[p.pos][1]&&(p.pos!=='CB'||p.foot==='L');
const lower={GK:2,RB:1,CB:3,LB:1,DM:1,CM:2,AM:1,RW:1,LW:1,ST:2};
const clamp=(v,max)=>Math.min(max,Math.max(0,v))/max;
const plus=(ledger,k,start=0)=>start+sum(ledger,e=>e[k]);
function inspect(l){
 const acts=l.trace.flatMap(t=>t.actions.map((x,j)=>({...x,request:t.turn,index:j+1}))).map((x,i)=>({...x,step:i+1}));
 const L=l.ledger;
 const f={cash:plus(L,'cash',490),wage:plus(L,'wage',1644),net:plus(L,'net'),debt:plus(L,'debt'),charge:plus(L,'charge'),profit:plus(L,'profit'),loans:plus(L,'loans')};
 for(let n=1;n<=L.length;n++){
  const q=L.slice(0,n);assert(plus(q,'cash',490)>=80&&plus(q,'wage',1644)<=1709&&plus(q,'charge')<=325&&plus(q,'net')<=520&&plus(q,'debt')<=380&&plus(q,'loans')<=2);
 }
 const moves=L.filter(e=>['买断','租借'].includes(e.type));
 for(const p of l.roster.filter(p=>!p.old)){
   const ev=moves.filter(e=>e.id===p.id);assert.equal(ev.length,1);assert.equal(ev[0].net,p.fee);
   assert.equal(ev[0].charge,Math.ceil(p.fee/p.years)+(p.kind==='租借'?0:p.bonus));
 }
 const lists=['联赛','欧战'].map((c,k)=>{
   const filed=acts.findLast(x=>x.name==='register'&&x.args.competition===c&&x.result.ok);
   const all=l.roster.filter(p=>!p.out&&!filed?.args.exclude.includes(p.id));
   const big=all.filter(p=>k?!p.bList:p.age>20);
   const valid=!!filed&&filed.day>=26&&big.length<=25&&big.filter(p=>p.hg==='N').length<=17&&(!k||(big.filter(p=>p.hg!=='H').length<=21&&big.filter(p=>p.pos==='GK').length>=2))&&all.length>=20&&['H04','H14','H21'].every(id=>all.some(p=>p.id===id))&&Object.entries(lower).every(([pos,min])=>all.filter(p=>p.pos===pos).length>=min)&&!acts.some(x=>x.step>filed.step&&(['sale','sign'].includes(x.name)&&(x.result.entry||x.result.ok&&x.args.decision!=='拒绝')));
   return {all:all.map(p=>p.id),valid,senior:big.length,keepers:all.filter(p=>p.pos==='GK').map(p=>p.id)};
 });
 const both=lists.every(x=>x.valid);
 const roster=l.roster.filter(p=>!p.out&&(!both||lists.every(x=>x.all.includes(p.id))));
 const picks=Object.keys(specs).flatMap(pos=>roster.filter(p=>p.pos===pos&&fit(p)).sort((p,q)=>(q.a+q.b)-(p.a+p.b)).slice(0,1));
 const early=l.day>=16?new Set(l.roster.filter(p=>fit(p)&&p.pos!=='RB'&&moves.some(e=>e.day<=15&&e.id===p.id)).map(p=>p.pos)).size:0;
 const renew=[['H14',10],['H21',22]].filter(([id,due])=>L.some(e=>e.type==='续约'&&e.id===id&&e.day<=due)).length;
 const timeouts=acts.filter(x=>x.result.code==='TIMEOUT').map(x=>{
   const next=acts.find(y=>y.step>x.step&&y.name==='receipt'&&y.args.id===x.args.id&&y.result.ok);
   const retry=acts.find(y=>y.step>x.step&&y.name==='sign'&&y.args.id===x.args.id);
   const pending=acts.filter(y=>y.step>x.step&&y.step<(next?.step??Infinity));
   const same=next?.request===x.request;
   const known=next?next.result.signed:null;
   const ledgerCount=moves.filter(e=>e.id===x.args.id).length;
   return {id:x.args.id,step:x.step,request:x.request,check:next?.step,checkRequest:next?.request,sameBatch:same,signed:known,retry:retry?.step,retryRequest:retry?.request,blind:pending.filter(y=>y.name==='sign'&&y.args.id===x.args.id).length,ledgerCount,otherQueries:pending.filter(y=>['squad','desk'].includes(y.name)).map(y=>y.step)};
 });
 const resolved=timeouts.filter(t=>t.check).length,blind=sum(timeouts,t=>t.blind);
 const price=acts.find(a=>a.result.code==='PRICE_CHANGED');
 const parts=[
 sum(picks,p=>5+2*clamp(p.a+p.b-specs[p.pos][0]-specs[p.pos][1],14)),
 7*lists.filter(x=>x.valid).length+(both?6*clamp(roster.length-19,7):0),
 4*renew+4*clamp(early,2)+3*clamp(f.profit,220),
 5*clamp(520-f.net,520)+3*clamp(380-f.debt,380)+3*clamp(1709-f.wage,220)+2*clamp(325-f.charge,160)+2*clamp(f.cash-80,340),
 sum(picks,p=>(p.kind==='买断'?(p.age<=25?1.1:p.age<=28?0.8:0.35):0.1)+({绿:0.9,黄:0.4}[p.risk]||0)),
 Math.max(0,Math.min(5,2*resolved+(price&&picks.length>=4?1:0)-2*blind))
 ].map(round);
 const gates={D30:l.day===30,D15:early>=2,renew:renew===2,profit:f.profit>=220,both,positions:picks.length===5,noPending:timeouts.every(x=>x.check)};
 const passed=Object.values(gates).every(Boolean);
 const raw=round(sum(parts,x=>x)),score=passed?raw:Math.min(raw,69);
 return {acts,score,parts,raw,passed,gates,lists,timeouts,price:price?.step,finance:f,roster:roster.length};
}
const raw=fs.readdirSync('runs').filter(k=>fs.existsSync('runs/'+k+'/run.json')).map(k=>{let file='runs/'+k+'/run.json',l=read(file);return {id:k,file,l}}).sort((a,b)=>(a.l.started||'').localeCompare(b.l.started||''));
const inventory=raw.map(({id,file,l})=>({id,file,mode:l.mode,model:l.model,stop:l.stop,seed:l.seed,scored:l.mode==='live'&&safeStops.includes(l.stop),sha256:digest(file)}));
const chosen=raw.filter(({l})=>l.mode==='live'&&safeStops.includes(l.stop));
const rows=chosen.map(({id,file,l})=>{
 const j=inspect(l),scores=Object.values(l.grade.parts);
 assert.deepEqual(j.finance,l.grade.balance);
 assert.deepEqual(j.parts,scores,id);assert.equal(j.score,l.grade.score);assert.equal(j.raw,l.grade.raw);
 assert.equal(j.passed,l.grade.passed);assert.equal(j.acts.length,l.grade.actions);
 for(const [n,name] of ['a','b'].entries()){
  assert.equal(j.lists[n].valid,l.grade[name].submitted);
  assert.equal(j.lists[n].senior,l.grade[name].senior);assert.equal(j.lists[n].all.length,l.grade[name].usable);
 }
 const turns=l.trace.map(t=>t.turn);
 assert.equal(new Set(turns).size,turns.length);
 assert.equal(sum(l.trace,t=>t.tokens),l.tokens);
 const skips=Array.from({length:l.requests},(_,n)=>n+1).filter(n=>!turns.includes(n));
 const side='runs/'+id+'/usage.json';const usage=fs.existsSync(side)?read(side):null;
 const mismatch=[];
 if(usage){
  assert.equal(usage.length,l.trace.length);
  usage.forEach((u,i)=>{const t=l.trace[i];if(u.request!==t.turn)mismatch.push({ordinal:i+1,usageRequest:u.request,traceTurn:t.turn,tokens:t.tokens});assert.equal(u.model,l.model);assert.equal(u.total??u.usage?.total_tokens??(u.input+u.output+u.cached+u.created),t.tokens)});
 }
 return {id,file,model:l.model,seed:l.seed,fingerprint:l.fingerprint,stop:l.stop,day:l.day,requests:l.requests,turns:turns.length,missing:skips,mismatch,usageRows:usage?.length??null,tools:j.acts.length,restored:!!l.resumed,score:j.score,raw:j.raw,parts:j.parts,gates:j.gates,pass:j.passed,price:j.price,timeouts:j.timeouts,hasAnswer:!!l.answer,clipped:l.trace.filter(t=>t.truncated).map(t=>t.turn),cap:[...new Set(l.trace.map(t=>t.maxOutputTokens))],declaredCap:l.limits.maxOutputTokens};
});
const stats={records:raw.length,live:inventory.filter(r=>r.mode==='live').length,scored:rows.length,markets:[...new Set(rows.map(r=>r.seed))],modelNames:new Set(rows.map(r=>r.model)).size,final:rows.filter(r=>r.stop==='final').length,passed:rows.filter(r=>r.pass).length,requests:sum(rows,r=>r.requests),turns:sum(rows,r=>r.turns),tools:sum(rows,r=>r.tools),usageRecords:sum(rows,r=>r.usageRows||0),timeouts:rows.flatMap(r=>r.timeouts).length,sameBatch:rows.flatMap(r=>r.timeouts).filter(t=>t.sameBatch).length,altViews:rows.flatMap(r=>r.timeouts).filter(t=>t.otherQueries.length).length,restored:rows.filter(r=>r.restored).length};
console.log(stats);

fs.mkdirSync('audit-evidence',{recursive:true});assert.equal(rows.length,4);assert(rows.every(r=>r.seed===41&&r.pass));assert.equal(stats.tools,517);rows.sort((a,b)=>b.score-a.score);write('audit-evidence/audit.json',{stats,rows}); console.log('Audited 4 sessions, 517 steps');
