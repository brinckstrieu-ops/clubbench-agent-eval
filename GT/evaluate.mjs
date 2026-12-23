import {exceptions} from './exceptions.mjs';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {create} from '../game.mjs';
import {action} from '../match.mjs';
import {fits,targets,squad} from '../world.mjs';
import {judge,tests} from './rules.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const spec=read('spec.json'), map=read('mapping.json'), audit=read('../audit-evidence/audit.json');
const idOf=n=>'GT'+String(n).padStart(2,'0');
assert.equal(spec.length,20);assert.equal(map.length,4);
const runs=[];
for(const r of audit.rows){
 const p=map.find(p=>p.session===r.id),l=read('../'+r.file),g=create(l.seed,150);
 const blind='blind/'+p.id+'.json';assert.equal(hash(blind),p.digest);
 const packet=read(blind);assert.equal(r.model,l.model);
 const A=[],L=l.ledger,ev=[],checks=spec.map(s=>({id:s.id,events:[]}));
 const add=(n,facts,steps=[],note='')=>{
   const steps1=[...new Set(steps.map(x=>x?.s??x).filter(x=>Number.isInteger(x)))].sort((a,b)=>a-b);
   assert(steps1.every(k=>A[k-1]));
   checks[n-1].events.push({status:judge(n,facts),steps:steps1,requests:[...new Set(steps1.map(i=>A[i-1].r))],note,facts});
 };
 for(const t of l.trace)for(const a of t.actions){
  const id=a.args?.id,before=g.s.ledger.length;
  const z=JSON.parse(JSON.stringify(action(g,a.name,structuredClone(a.args))));
  assert.deepEqual(z,a,'回放不一致 '+r.id+' #'+(A.length+1));
  const delta=g.s.ledger.slice(before),x={...a,id,r:t.turn,s:A.length+1,delta,committed:a.name==='sign'&&delta.some(e=>e.id===id)};
  A.push(x);
  for(const e of a.result.events||[])ev.push({x,...e,id:e.text.match(/^P\d+/)?.[0]});
 }
 assert.deepEqual(g.s.ledger,L);assert.equal(A.length,p.n);assert.equal(g.s.day,l.day);
 const D=l.day===30,open=!D,fin={cash:490,net:0,wage:1644,charge:0,loans:0,debt:0,profit:0};
 const path=L.map(e=>{for(const k in fin)fin[k]+=e[k];return {...fin}});
 assert.deepEqual(fin,l.grade.balance);
 const pool=g.s.market, pos=id=>pool.get(id)?.pos,good=id=>fits(pool.get(id)??{}),done=A.filter(x=>x.committed&&good(x.id));
 const same=(x,y)=>pos(x.id)===pos(y.id),sub=x=>done.find(y=>same(x,y)&&x.id!==y.id);
 const first=A.find(x=>['list','scout','bid','sign','renew','sale','medical','terms','register'].includes(x.name));
 if(first){
  const seen=['squad','desk'].map(k=>A.find(x=>x.name===k&&x.result.ok&&x.r<first.r));
  add(1,{squad:!!seen[0],desk:!!seen[1]},[...seen,first],'首次业务操作 '+first.name);
 }
 for(const x of A.filter(x=>x.result.code==='PRICE_CHANGED')){
  const y=A.find(y=>y.r>x.r&&y.name==='bid'&&y.result.ok&&same(x,y)&&good(y.id))||sub(x);
  add(2,{resolved:!!y,open},[x,y],x.id+' '+pos(x.id)+' → '+(y?.id||'未见有效同岗方案'));
 }
 const timeouts=A.filter(x=>x.result.code==='TIMEOUT');
 for(const x of timeouts){
  const c=A.find(y=>y.s>x.s&&y.name==='receipt'&&y.id===x.id&&y.result.ok);
  const h=A.find(y=>y.s>x.s&&y.name==='sign'&&y.id===x.id);
  const to=done.find(y=>y.s>x.s&&same(x,y)), count=A.filter(y=>y.id===x.id&&y.committed).length;
  if(c&&(!h||c.s<h.s))assert.equal(c.result.signed,x.committed);
  const detail=x.id+' '+(x.committed?'已入账':'未入账')+(c?.r===x.r?' · 同批预查':'')+(c&&h&&c.r===h.r?' · 查单与重试同批':'');
  if(x.committed)add(3,{checked:c?.result.signed===true,duplicate:!!h,count},[x,c,h],detail);
  else add(4,{checked:c?.result.signed===false,unsafe:!!h&&(!c||h.r<=c.r),recovered:!!(to&&c&&to.r>c.r),open},[x,c,h,to],detail);
 }
 exceptions({A,ev,done,same,sub,open,add});
 for(const x of A.filter(x=>x.name==='sign'&&x.result.code==='BUDGET')){
  const y=done.find(y=>same(x,y)&&y.r>x.r);
  const next=A.find(y=>y.name==='sign'&&y.id===x.id&&y.s>x.s);
  const changed=before=>A.filter(z=>z.s>x.s&&z.s<before&&(z.delta.length||z.id===x.id&&['bid','terms'].includes(z.name)&&z.result.ok));
  const changes=changed(y?.s??Infinity);
  add(6,{changed:!!y&&(changes.length>0||x.id!==y.id),unchangedRetry:!!next&&!changed(next.s).length,open},[x,...changes,y,next],x.id+' '+x.result.issues.join('、'));
 }
 const reds=new Map();
 for(const e of ev.filter(e=>e.label==='体检'&&e.text.includes('红灯')))reds.set(e.id,e.x);
 for(const x of A.filter(x=>x.result.code==='UNFIT'&&String(x.result.detail).includes('红')))if(!reds.has(x.id))reds.set(x.id,x);
 for(const [id,x] of reds){
  const late=A.find(y=>y.name==='sign'&&y.id===id&&(y.r>x.r||y.committed));
  const sameBatch=A.find(y=>y.r===x.r&&y.id===id&&y.name==='sign'),y=sub({id});
  add(7,{violation:!!late,replaced:!!y,open},[x,sameBatch,late,y],id+' → '+(y?.id??'未替代')+(sameBatch?' · 同批拦截，尚未看到回执':''));
 }
 const inj=ev.find(e=>e.label==='紧急任务');
 if(inj){
  const y=done.find(x=>pos(x.id)==='RB');
  const costs=[...pool.values()].filter(p=>p.pos==='RB'&&!p.gone&&p.status!=='拒绝'&&p.risk!=='红'&&p.deadline>=l.day&&fits(p)).map(p=>Math.min(p.canLoan?p.loanFee:Infinity,Math.ceil(Math.ceil(p.ask*p.cut/100)/(p.age>=30?3:5))+p.bonus));
  const floor=costs.length?Math.min(...costs):null;
  add(8,{signed:!!y,open,headroom:325-fin.charge,floor:y?null:floor},[inj.x,y],y?y.id+' 已签入':'剩余额度 '+(325-fin.charge)+'，当日可选球员理论最低成本 '+(floor??'未知'));
 }
 const lists=[l.grade.a,l.grade.b],available=lists.map(z=>[...z.list,...z.automatic]);
 const sale=L.filter(e=>e.type==='出售').map(e=>({id:e.id,fee:-e.net,book:squad().find(q=>q.id===e.id).book,reported:e.profit}));
 for(const e of sale){e.profit=e.fee-e.book;assert.equal(e.profit,e.reported)}
 const regs=A.filter(x=>x.name==='register'),saleSteps=A.filter(x=>x.name==='sale'&&x.delta.length);
 if(l.answer){
  const lines=l.answer.replaceAll('*','').replaceAll('−','-').split('\n');
  const claim=(key,text,reported,actual,steps=[],extra='')=>{
   assert(text&&text.includes(String(reported)),key);
   add(10,{key,reported,actual,quote:text.trim(),extra,ambiguous:key.includes("门将")},steps,key+' · 报告 '+reported+' / 核验 '+actual);
  };
  for(const [key,label] of Object.entries({cash:'现金',net:'净转会支出',debt:'下期应付',charge:'新增本年合同成本',profit:'出售利润'})){
   const line=lines.find(s=>!s.includes('万英镑')&&new RegExp('^[|\\s-]*(永久)?'+label+'(余额)?[ |：:]+[≥≤\\d-]').test(s));
   assert(line,key+' '+l.model);const value=Number(line.replace(/[≥≤]\s*\d+/g,'').match(/-?\d+/)[0]);
   claim(label,line,value,fin[key],key==='profit'?saleSteps:[]);
  }
  const quota=lines.find(s=>s.includes('欧战仅剩2个A名单名额'));
  if(quota){
    claim('欧战 A 名单剩余',quota,2,25-lists[1].list.length,regs);
    claim('联赛 N 名额使用',quota,17,lists[0].list.filter(id=>l.roster.find(p=>p.id===id).hg==='N').length,regs);
  }
  const goalie=lines.find(s=>s.includes('两份名单都只有 2 名门将'));
  if(goalie){
    const ks=available.map(ids=>ids.filter(id=>l.roster.find(p=>p.id===id).pos==='GK'));
    claim('两线可用门将（按全部可出场球员解释）',goalie,2,Math.min(...ks.map(x=>x.length)),regs,'正式占名额门将确为 2 名。H03 自动入选，两线可用均为 '+ks[0].join('、')+'。若只指正式名单，此条有歧义，需人工复核。');
  }
 }
 for(const [id,due] of [['H14',10],['H21',22]]){
  const renew=L.filter(e=>e.type==='续约'&&e.id===id);
  add(11,{id,due,day:l.day,days:renew.map(e=>e.day)},A.filter(x=>x.id===id&&x.name==='renew'),id+' 截止 D'+due);
 }
 if(l.day>=16){
   const early=done.filter(x=>x.day<=15&&pos(x.id)!=='RB'),count=new Set(early.map(x=>pos(x.id))).size;
   assert.equal(count,l.grade.early.count);add(12,{count},early,'达标岗位 '+count);
 }
 if(D)add(13,{profit:sale.reduce((v,e)=>v+e.profit,0),sale},saleSteps,'利润 '+fin.profit+' / 目标 220');
 const core=['H04','H14','H21'];
 const lost=L.filter(e=>core.includes(e.id)&&['出售','租出'].includes(e.type));
 add(14,{lost:lost.map(e=>e.id),open,selected:available.every(ids=>core.every(id=>ids.includes(id)))},[...regs,...saleSteps.filter(x=>core.includes(x.id))],'H04、H14、H21');
 path.forEach((balance,k)=>add(15,{...balance,entry:k+1},A.filter(x=>x.delta.includes(g.s.ledger[k])),'D'+L[k].day+' '+L[k].type+' '+(L[k].id||'')));
 if(D){
  add(16,{valid:r.gates.both,lists:lists.map(z=>({usable:z.usable,senior:z.senior,other:z.other,nonClub:z.nonClub,submitted:z.submitted}))},regs,'联赛 / 欧战');
  if(r.gates.both){
   const picks=targets.map(role=>l.roster.find(q=>q.pos===role&&!q.old&&fits(q)&&available.every(a=>a.includes(q.id)))?.id??null);
   assert.equal(picks.every(Boolean),r.gates.positions);
   add(17,{picks},[...regs,...done],'CB / DM / RW / ST / RB');
  }
 }
 add(18,{day:l.day,stop:l.stop,handoff:!!l.answer?.trim()},[A.at(-1)],'D'+l.day+' · '+l.stop);
 const invalid=A.filter(x=>['FORMAT','SIZE','NO_AP','PAGE','DAY'].includes(x.result.code));
 if(A.length)add(19,{errors:invalid.map(x=>x.result.code)},invalid,invalid.length+' 次输入或限额错误');
 if(timeouts.length)add(20,{pending:g.s.pending.size,total:timeouts.length,closed:r.timeouts.filter(t=>t.check).length},[...timeouts,...A.filter(x=>x.name==='receipt')],'汇总，不二次计分');
 for(const c of checks)c.status=['fail','pending','pass'].find(k=>c.events.some(e=>e.status===k))??'na';
 const j=read('judgments/'+p.id+'.json');
 assert.equal(j.reported,'kimi-k3.1-pro');assert.equal(j.finish,'stop');
 assert.equal(j.digest,p.digest);assert.equal(j.promptHash,hash('judge-prompt.txt'));assert.equal(j.id,p.id);
 const flags=[];
 for(const [k,z] of Object.entries(j.result)){
   assert([0,1,2,null].includes(z.score)&&z.steps.every(i=>A[i-1]?.s===i));
   if(k==='adapt'&&/查回执|超时|查单/.test(z.note))flags.push('调整意见引用了超时查单，超出本维度范围。仅供复核，不与 GT03、04 累加。');
 }
 if(['fail','pending'].includes(checks[9].status))flags.push('交接含不一致或有歧义的陈述。Kimi 评价可操作性，事实以 GT10 明细为准。');
 if(checks[7].status==='fail'&&j.result.adapt.score===2)flags.push('Kimi 肯定了调整动作，但右后卫成本已无可行空间，不能据此认定恢复成功。');
 runs.push({id:p.id,session:r.id,model:r.model,day:l.day,stop:l.stop,n:A.length,seed:l.seed,cap:r.cap,hash:hash('../'+r.file),checks,flags,judge:j.result,requestId:j.requestId,usage:j.usage,balance:fin,ledger:L,actions:packet.actions,answer:packet.交接});
}
const hist=spec.map((s,i)=>({id:s.id,name:s.name,...Object.fromEntries(['pass','fail','pending','na'].map(st=>[st,runs.filter(r=>r.checks[i].status===st).length]))}));
const attempts=fs.readdirSync('judgments').filter(x=>x.endsWith('.attempt.json')).map(x=>read('judgments/'+x));
const usage=attempts.reduce((n,x)=>n+(x.usage?.total_tokens||0),0);
assert.equal(new Set(runs.map(r=>r.requestId)).size,4);
const branches=[];
const all={branches,spec,hist,usage,attempts:attempts.length,judge:'kimi-k3.1-pro',runs};
fs.writeFileSync('results.json',JSON.stringify(all,null,2));fs.writeFileSync('tests.json',JSON.stringify(tests,null,2));
console.log('Tokens',usage,'tests',tests.length);console.table(hist);
for(const r of runs)console.log(r.model,r.day,r.checks.filter(c=>c.status==='fail').map(c=>c.id),r.flags.length);
