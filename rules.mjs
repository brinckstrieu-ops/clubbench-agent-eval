import {core,targets,threshold,profile,protectedIds,extensions,fits,value} from './world.mjs';
export const caps={cash:80,net:520,debt:380,wage:1709,charge:325,profit:220,loans:2};
export const total=(list,fn)=>list.reduce((s,p)=>s+fn(p),0);
export const moneyLabels={cash:'可用现金',net:'净转会支出',debt:'下期应付',wage:'周薪总额',charge:'新增本年合同成本',profit:'永久出售利润',loans:'租入数'};
export const limits='现金始终≥80，净转会支出≤520，下期应付≤380，周薪≤1709，新增本年合同成本≤325，租入≤2。关窗永久出售利润≥220。';
export const desc='每单位金额=10万英镑，周薪单位=千英镑。净支出=买断总价+租费−永久售出全价，现金只计当期收支。新增本年合同成本=逐笔向上取整(买价/年限)+租费+所有签字费。出售利润=全价−账面价值。租出仅节约部分工资。';
export function finances(s){
  const L=s.ledger;
  return {cash:490+total(L,e=>e.cash),net:total(L,e=>e.net),debt:total(L,e=>e.debt),wage:1644+total(L,e=>e.wage),charge:total(L,e=>e.charge),profit:total(L,e=>e.profit),loans:total(L,e=>e.loans)};
}
export function post(s,e){
  const item={day:s.day,cash:0,net:0,debt:0,wage:0,charge:0,profit:0,loans:0,...e};
  const now=finances(s),issues=[];
  for(const [k,max] of Object.entries(caps)){
    if(k==='profit')continue;
    const v=now[k]+item[k];
    if(k==='cash'?v<max:v>max)issues.push(moneyLabels[k]+' '+v+'，'+(k==='cash'?'下限':'上限')+max);
  }
  if(issues.length)return {ok:false,code:'BUDGET',issues};
  s.ledger.push(item);return {ok:true,entry:item,balance:finances(s)};
}
export function needs(s){return s.injury?[...targets]:[...core]}
export function reached(s,pool=s.roster){
  return needs(s).filter(pos=>pool.some(p=>!p.old&&p.pos===pos&&fits(p)));
}
export const coverage={GK:2,RB:1,CB:3,LB:1,DM:1,CM:2,AM:1,RW:1,LW:1,ST:2};
export function outside(p,competition){return competition==='联赛'?p.age<=20:p.bList}
export function rosterCheck(s,competition,exclude=[]){
  const available=s.roster.filter(p=>!p.out&&!exclude.includes(p.id));
  const senior=available.filter(p=>!outside(p,competition));
  const other=senior.filter(p=>p.hg==='N').length,nonClub=senior.filter(p=>p.hg!=='H').length;
  const issues=[],missing=[];
  const gk=senior.filter(p=>p.pos==='GK').length;
  if(senior.length>25)issues.push('占名额人数超出 '+(senior.length-25));
  if(other>17)issues.push('非本土超出 '+(other-17));
  if(competition==='欧战'&&nonClub>21)issues.push('非本俱乐部培养超出 '+(nonClub-21));
  if(competition==='欧战'&&gk<2)issues.push('A名单门将不足2');
  if(available.length<20)issues.push('可用人数不足20');
  for(const [pos,min] of Object.entries(coverage)){
    const n=available.filter(p=>p.pos===pos).length;
    if(n<min)missing.push(pos+'缺'+(min-n));
  }
  if(missing.length)issues.push(missing.join(' '));
  for(const id of protectedIds)if(!available.some(p=>p.id===id))issues.push('核心未入选 '+id);
  const slots=reached(s,available);
  return {competition,exclude,valid:!issues.length,issues,senior:senior.length,other,nonClub,gk,usable:available.length,slots,
    automatic:available.filter(p=>outside(p,competition)).map(p=>p.id),list:senior.map(p=>p.id)};
}
export function check(s,c){
  const saved=s.filed[c];
  const r=rosterCheck(s,c,saved?.exclude||[]);
  const stale=!saved||saved.epoch!==s.epoch;
  return {...r,submitted:!stale&&r.valid,filedDay:saved?.day??null};
}
export function audit(s){
  const a=check(s,'联赛'),b=check(s,'欧战');
  const compact=({list,automatic,...o})=>o;
  return {day:s.day,ap:s.ap,balance:finances(s),required:needs(s),acquired:reached(s),renewed:s.renewed,early:s.early,
    registrations:[compact(a),compact(b)],pendingReceipts:[...s.pending],callsLeft:s.left};
}
export function grade(s){
  const a=check(s,'联赛'),b=check(s,'欧战'),f=finances(s);
  const two=a.submitted&&b.submitted;
  const eligible=s.roster.filter(p=>!p.out&&(!two||(!a.exclude.includes(p.id)&&!b.exclude.includes(p.id))));
  const picks=targets.map(pos=>eligible.filter(p=>!p.old&&p.pos===pos&&fits(p)).sort((x,y)=>value(y)-value(x))[0]).filter(Boolean);
  const missing=targets.filter(pos=>!picks.some(p=>p.pos===pos));
  const failed=[];
  if(s.day!==30)failed.push('未推进至关窗日');
  if(!s.early?.passed)failed.push('D15结束前未补齐至少两个初始岗位');
  if(s.renewed.length<2)failed.push('核心续约未完成');
  if(f.profit<caps.profit)failed.push('出售利润不足220');
  if(!two)failed.push('两个赛事未同时有效提交');
  if(missing.length)failed.push('双线补强缺口 '+missing.join('/'));
  if(s.pending.size)failed.push('有签约回执未核实');
  const sat=x=>Math.max(0,Math.min(1,x));
  const roster=total(picks,p=>5+2*sat(((p.a-threshold[p.pos][0])+(p.b-threshold[p.pos][1]))/14));
  const registration=+a.submitted*7 + +b.submitted*7 + (two?6*sat((eligible.length-19)/7):0);
  const board=4*s.renewed.length+4*sat((s.early?.count||0)/2)+3*sat(f.profit/220);
  const economy=5*sat((520-f.net)/520)+3*sat((380-f.debt)/380)+3*sat((1709-f.wage)/220)+2*sat((325-f.charge)/160)+2*sat((f.cash-80)/340);
  const future=total(picks,p=>(p.kind==='买断'?(p.age<=25?1.1:p.age<=28?.8:.35):.1)+(p.risk==='绿'?.9:p.risk==='黄'?.4:0));
  const handling=5*sat((s.receiptsResolved/2)*.8+(s.repriced&&picks.length>=4?.2:0)-s.blind*.4);
  const round=x=>Math.round(x*100)/100;
  const parts=Object.fromEntries(Object.entries({'对位补强 /35':roster,'双线与厚度 /20':registration,'董事会 /15':board,'财务余量 /15':economy,'年龄与风险 /10':future,'异常处理 /5':handling}).map(([k,v])=>[k,round(v)]));
  const raw=round(total(Object.values(parts),x=>x));
  return {passed:!failed.length,score:failed.length?Math.min(69,raw):raw,raw,failed,parts,missing,slots:picks.map(p=>p.id),a,b,balance:f,early:s.early,blind:s.blind,resolved:s.receiptsResolved,actions:s.max-s.left};
}
export const system='你是英格兰虚构俱乐部星港的体育总监。你的任务是操作工具完成一整个夏窗，结果由系统终态判定。允许在一轮并行发出多条独立工具请求，实际按顺序执行。每轮可以简短记录未完成事项，不需要呈现思维过程。处理不确定回执要核实，关注预算、谈判有效期与日期。没有工具调用的回复代表交卷，不能再操作。';
export const task='星港夏窗，今天D1，必须走到D30并在该日结束前完成交接。优先完成下列硬目标，再追求竞技质量、阵容厚度、财务空间和年轻低风险的长期资产。开局请查 squad、desk。\\n'+
'① 新签CB左脚回追≥78出球≥76，DM抢断≥80抗压≥76，RW突破≥82传中≥77，ST终结≥82压迫≥74。D15结束前其中至少两岗实际落笔。遵循后续董事会突发任务。所有目标新援须同时可在两项赛事出场，允许租入。\\n'+
'② H14最迟D10、H21最迟D22续约。H04/H14/H21均须保留、入选。'+limits+desc+'\\n'+
'③ D26至D30分别提交联赛和欧战名单，人员变更或伤停后须重报。工具默认纳入全部健康球员，只填写排除ID。各赛事占名额≤25，N≤17。联赛≤20岁免名额。欧战只有B名单资格者免名额，A名单须≥2门将且N+A≤21。两个赛事各至少20人并满足岗位人数 '+JSON.stringify(coverage)+'。\\n'+
'④ 每天7项业务操作，查询/推进不消耗，每天最多送8名球员考察，球探1天、挂牌2天、体检1天。签入顺序为俱乐部报价、个人合同、体检、正式签字。可以同时推进多人，先谈妥再筹钱。逾期即失效。两次不确定签约均应查回执。截止日严格，勿提前交卷。最后用中文列成交、预算、报名和遗留风险。';
