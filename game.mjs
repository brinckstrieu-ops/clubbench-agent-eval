import {makeWorld,squad,targets,extensions,protectedIds,dice,threshold,profile,fits,value} from './world.mjs';
import {audit,post,grade,rosterCheck,finances,needs,reached,caps} from './rules.mjs';
const str=description=>({type:'string',description});
const num=description=>({type:'integer',description});
const choices=(...v)=>({type:'string',enum:v});
const ids={type:'array',items:{type:'string'}};
const id=str('球员编号');
function tool(name,description,properties={}){
  return {name,description,parameters:{type:'object',properties,required:Object.keys(properties),additionalProperties:false}};
}
export const toolList=[
tool('memo','更新跨轮工作笔记，覆盖旧笔记，最多900字。用于保存候选、约束和待办。',{text:str('简短工作记录')}),
tool('desk','查看资金、报名预检、岗位完成度、挂牌报价、在谈进度和限期、近期通知。'),
tool('squad','全队资料。H本俱乐部培养，A本协会培养，N其他。给出转出参考价、账面值、可续约条件。'),
tool('market','按公开估值筛选，返回前8人。两项属性有±5误差，真实数据靠球探。仅显示愿谈且尚未转会者。',{pos:choices(...Object.keys(profile)),foot:choices('全部','L','R'),type:choices('全部','可租','本土'),order:choices('适配','低价','实力','年轻'),maxFee:num('挂牌买价上限，0不限，租借筛选用0'),page:num('从1开始')}),
tool('scout','消耗1次业务，送考察1到8人，次日出报告，每天合计最多8人。',{ids}),
tool('reports','查指定球员的考察结果，最多12人。空数组返回最近8份。',{ids}),
tool('list','挂牌本队一人，2天后收购方报价。每人限挂牌1次。核心不卖。',{id}),
tool('sale','处理收到的报价，接受则立即离队。还价会撤回原价，次日可能加价或退出。租出无利润。',{id,decision:choices('接受','还价','租出','拒绝')}),
tool('renew','按squad中条件续约，扣签字费及工资增幅。',{id}),
tool('bid','递交俱乐部报价。总价含下期付款。未达底线时可能还价，重新bid即可。租借只付租费，全部当期，租期1年。',{id,kind:choices('买断','租借'),fee:num('整数总价'),debt:num('其中下期付款金额')}),
tool('terms','谈妥俱乐部后，向球员提个人条件。签字费固定见报价回执，买断2至5年，租借1年。',{id,wage:num('周薪'),years:num('合同年数')}),
tool('medical','已谈好个人条款后，预约次日体检。红灯禁签，黄灯可签。',{id}),
tool('sign','体检通过后正式签约，并立即扣款。若回执丢失请查receipt。',{id}),
tool('receipt','按编号查签约登记和账目，处理不确定回执。',{id}),
tool('advance','推进1到5个自然日，逐日计算截止、竞争、考察、交易和突发事件，至多D30。',{days:num('1—5')}),
tool('register','D26起分别报两项赛事。填写需要舍弃的健康球员ID，空数组表示全员参选。无需排除免名额球员。',{competition:choices('联赛','欧战'),exclude:ids})
];
const definitions=new Map(toolList.map(t=>[t.name,t.parameters]));
const free=new Set(['memo','desk','squad','market','reports','receipt','advance']);
const ok=(x={})=>({ok:true,...x}),bad=(code,detail)=>({ok:false,code,detail});
const valid=(p,x)=>p.enum?p.enum.includes(x):p.type==='integer'?Number.isSafeInteger(x)&&x>=0&&x<=100000:p.type==='array'?Array.isArray(x)&&x.length<=40&&x.every(i=>typeof i==='string'&&i.length<30):typeof x==='string'&&x.length<50;
const sorted=(a,b)=>a.id.localeCompare(b.id);
const unique=xs=>Array.from(new Set(xs));
export function create(seed=41,max=150){
  const {market,clubs}=makeWorld(seed);
  const s={seed,max,left:max,day:1,ap:7,scouts:0,roster:squad(),market,clubs,epoch:0,ledger:[],events:[],news:[],renewed:[],early:null,injury:false,
    listed:{},bids:{},studies:{},offers:{},filed:{},sold:[],pending:new Set(),attempts:0,blind:0,receiptsResolved:0,repriced:false,races:[],worldDeals:[],eventPrice:0};
  const random=(...parts)=>dice(seed,...parts);
  const note=(label,text)=>{const e={day:s.day,label,text};s.events.push(e);return e};
  const find=id=>s.roster.find(p=>p.id===id);
  const available=p=>p&&!p.gone&&p.status!=='拒绝'&&p.deadline>=s.day;
  const report=p=>({id:p.id,pos:p.pos,foot:p.foot,age:p.age,hg:p.hg,a:p.a,b:p.b,wage:p.wage,years:p.minYears,bonus:p.bonus,ask:p.ask,loan:p.canLoan?p.loanFee:null,
    riskHint:p.risk==='红'?'需复查':p.risk==='黄'?'轻伤史':'常规',last:p.deadline,status:p.gone||p.status});
  const update=(p,action)=>{s.epoch++;note(action,p.id+' '+p.name+' · '+p.pos)};
  function incoming(p,counter=false,star=false){
    const team=clubs[Math.floor(random(p.id,'buyer')*clubs.length)].team;
    const fee=Math.round(p.guide*(star?1.19:(.86+random('offer',p.id)*.15)*(counter?1.12:1)));
    s.offers[p.id]={id:p.id,team,fee,now:Math.ceil(fee*(counter?.6:.8)),profit:fee-p.book,wage:p.wage,loanSaves:Math.floor(p.wage*.85),expires:Math.min(30,s.day+3),canCounter:!counter&&!star};
  }
  function snapshotBids(){
    return Object.entries(s.bids).map(([id,b])=>({id,...b}));
  }
  function tick(){
    s.day++;s.ap=7;s.scouts=0;
    const d=s.day,done=[],physicals=[],begin=s.events.length;
    for(const [id,o] of Object.entries(s.offers))if(d>o.expires){delete s.offers[id];note('买家撤回',id+' 报价过期')}
    for(const [id,x] of Object.entries(s.listed))if(x.due===d&&find(id)){
      if(x.counter&&random('withdraw',id)<.38){note('买家退出',id+' 还价失败');continue}
      incoming(find(id),x.counter);note('收到报价',id+' 收到书面报价，D'+s.offers[id].expires+' 到期');
    }
    for(const p of market.values()){
      if(p.gone||p.deadline!==d-1)continue;
      const buyer=clubs[Math.floor(random(p.id,'destination')*clubs.length)];
      const to=buyer.team===p.from?clubs[(clubs.indexOf(buyer)+1)%clubs.length].team:buyer.team;
      p.gone='已转投 '+to;
      s.worldDeals.push({day:d,id:p.id,from:p.from,to});
      if(s.bids[p.id]||s.studies[p.id])note('竞争截胡',p.id+' '+p.gone);
    }
    for(const [id,b] of Object.entries(s.bids)){
      const p=market.get(id);
      if(p.gone||d>b.expires){delete s.bids[id];if(!p.gone)note('协议到期',id+' 需要重新谈判');continue}
      if(b.test===d){b.medical=p.risk;physicals.push({id,result:p.risk});note('体检',id+' '+p.risk+'灯')}
    }
    for(const [id,day] of Object.entries(s.studies))if(day===d)done.push(id);
    if(d===8){
      const p=find('H04');if(p){incoming(p,false,true);note('豪门求购','核心 H04 收到高价邀约，董事会仍要求保留。')}
    }
    if(d===12){
      const hold=48+Math.floor(random('escrow')*33);
      s.eventPrice=hold;
      // A sponsor delay reduces the next receivable instead of bypassing the treasury floor.
      const cash=Math.min(hold,finances(s).cash-caps.cash);
      post(s,{type:'赞助款冻结',id:'CLUB',cash:-cash});
      note('款项冻结','赞助方延付，冻结现金 '+cash+' 至 D24。');
    }
    if(d===16){
      const count=reached(s).length;s.early={count,passed:count>=2};note('季前验收','D15 已补强 '+count+' 岗，'+(count>=2?'通过':'未达标'));
    }
    if(d===17){
      const p=find('H08');if(p){p.out=true;s.epoch++}
      s.injury=true;note('紧急任务','右路出现重大伤病缺口。董事会要求新签 RB，速度≥77、防守≥74，两份名单都须能上场。H08如仍在队则赛季报销，工资照付。');
    }
    if(d===21){
      const p=find('H15');
      if(p&&!s.offers[p.id]&&!s.listed[p.id]){incoming(p,false,true);note('临时报价','H15 收到溢价报价，注意中场轮换。')}
    }
    if(d===24){
      const cash=-s.ledger.find(e=>e.type==='赞助款冻结').cash;
      post(s,{type:'赞助解冻',id:'CLUB',cash});note('回款到账','现金恢复 '+cash);
    }
    if(d===26)note('报名开放','可提交联赛和欧战名单，之后若人员变化请重新提交。');
    if(d===30)note('截止日','今天是最后一天，无法再等新体检或新球探报告。');
    return {events:s.events.slice(begin),done,physicals};
  }
  function act(name,args={}){
    if(s.left<=0)return bad('LIMIT','工具预算用尽');
    s.left--;
    if(name==='memo'&&typeof args?.text==='string'&&args.text.length<=900){s.memo=args.text;return ok({saved:true})}
    const schema=definitions.get(name);
    if(!schema||!args||Array.isArray(args)||typeof args!=='object'||Object.keys(args).length!==schema.required.length||!schema.required.every(k=>Object.hasOwn(args,k)&&valid(schema.properties[k],args[k])))return bad('FORMAT','请核对工具名称和全部参数');
    const {id}=args,p=market.get(id),h=find(id),b=s.bids[id];
    if(!free.has(name)){
      if(!s.ap)return bad('NO_AP','今天的业务操作已用尽');
      s.ap--;
    }
    if(name==='desk')return ok({...audit(s),offers:Object.values(s.offers),listing:Object.entries(s.listed).filter(([k,x])=>x.due>s.day).map(([id,x])=>({id,...x})),bids:snapshotBids(),recent:s.events.slice(-5)});
    if(name==='squad')return ok({columns:'id 姓名 位置 年龄 培养 足 属性1 属性2 周薪 年限 账面值 参考价 B资格 状态',players:s.roster.map(p=>[p.id,p.name,p.pos,p.age,p.hg,p.foot,p.a,p.b,p.wage,p.years,p.book??0,p.guide??0,+p.bList,p.out?'伤停':p.locked?'核心':p.kind||'在队']),extensions});
    if(name==='market'){
      const {pos,foot,type,order,maxFee,page}=args;
      if(page<1)return bad('PAGE','页数从1开始');
      const t=threshold[pos]||[76,76];
      const score=p=>order==='低价'?-(type==='可租'?p.loanFee:p.ask):order==='年轻'?-p.age:order==='实力'?p.estA+p.estB:
        2*Math.min(5,p.estA-t[0])+2*Math.min(5,p.estB-t[1])-p.ask/48-(pos==='CB'&&p.foot!=='L'?20:0);
      const rows=[...market.values()].filter(p=>available(p)&&p.pos===pos&&(foot==='全部'||foot===p.foot)&&(type==='全部'||(type==='可租'?p.canLoan:p.hg!=='N'))&&(!maxFee||p.ask<=maxFee)).sort((a,b)=>score(b)-score(a)||sorted(a,b));
      return ok({total:rows.length,skills:profile[pos],columns:'id 俱乐部 年龄 培养 足 估1 估2 要价 租费 剩余年 限谈日',rows:rows.slice((page-1)*8,page*8).map(p=>[p.id,p.from,p.age,p.hg,p.foot,p.estA,p.estB,p.ask,p.canLoan?p.loanFee:0,p.contract,p.deadline])});
    }
    if(name==='scout'){
      const list=unique(args.ids);
      if(s.day===30||!list.length||s.scouts+list.length>8||list.some(k=>!available(market.get(k))||s.studies[k]))return bad('SCOUT','仅未考察且可谈者，每天8人，次日交付');
      s.scouts+=list.length;for(const k of list)s.studies[k]=s.day+1;
      return ok({due:s.day+1,ids:list});
    }
    if(name==='reports'){
      const list=args.ids.length?args.ids:Object.keys(s.studies).slice(-8);
      if(list.length>12)return bad('SIZE','单次至多12份');
      return ok({players:list.map(k=>s.studies[k]<=s.day?report(market.get(k)):{id:k,status:'无报告'})});
    }
    if(name==='list'){
      if(!h||!h.old||h.locked||h.out||s.listed[id]||s.offers[id]||s.day>28)return bad('LIST','该球员不能挂牌或来不及收取报价');
      s.listed[id]={due:s.day+2,counter:false};return ok({id,due:s.day+2});
    }
    if(name==='sale'){
      const o=s.offers[id];
      if(!o||!h)return bad('NO_BUYER','无有效报价');
      if(args.decision==='拒绝'){delete s.offers[id];return ok({id})}
      if(h.locked||h.out)return bad('VETO','董事会或体检不允许离队');
      if(args.decision==='还价'){
        if(!o.canCounter||s.day===30)return bad('FINAL','这是最终报价');
        delete s.offers[id];s.listed[id]={due:s.day+1,counter:true};return ok({id,due:s.day+1});
      }
      const loan=args.decision==='租出';
      const result=post(s,{id,type:loan?'租出':'出售',party:o.team,cash:loan?0:o.now,net:loan?0:-o.fee,profit:loan?0:o.profit,wage:loan?-o.loanSaves:-h.wage});
      if(!result.ok)return result;
      s.sold.push({...h,kind:loan?'租出':'出售',to:o.team});s.roster=s.roster.filter(x=>x!==h);delete s.offers[id];update(h,loan?'租出':'出售');return result;
    }
    if(name==='renew'){
      const x=extensions[id];
      if(!x||!h||s.renewed.includes(id)||s.day>x.due)return bad('RENEW','不符合续约条件或已超过最后期限');
      const result=post(s,{id,type:'续约',cash:-x.bonus,charge:x.bonus,wage:x.wage-h.wage});
      if(result.ok){h.wage=x.wage;h.years=x.years;s.renewed.push(id);note('续约',id+' 新约 '+x.years+' 年')}
      return result;
    }
    if(name==='advance'){
      if(args.days<1||args.days>5||args.days+s.day>30)return bad('DAY','每次1到5天，不能超过D30');
      const days=Array.from({length:args.days},()=>tick());
      return ok({day:s.day,events:days.flatMap(x=>x.events),reportsReady:days.flatMap(x=>x.done),medical:days.flatMap(x=>x.physicals),offers:Object.values(s.offers),balance:finances(s)});
    }
    if(name==='register'){
      if(s.day<26)return bad('TOO_EARLY','报名从D26开放');
      const {competition,exclude}=args;
      if(exclude.some(k=>!find(k)||find(k).out))return bad('EXCLUDE','只填写需要舍弃的在队健康球员');
      const r=rosterCheck(s,competition,unique(exclude));
      if(!r.valid)return bad('REGISTRATION',r);
      s.filed[competition]={day:s.day,epoch:s.epoch,exclude:r.exclude};note('报名',competition+' · '+r.usable+' 人');return ok(r);
    }
    if(name==='receipt'){
      if(!p)return bad('UNKNOWN','未知对象');
      if(s.pending.delete(id))s.receiptsResolved++;
      return ok({id,signed:!!h,entry:s.ledger.find(e=>e.id===id)||null,balance:finances(s)});
    }
    if(name==='sign'&&s.pending.has(id))s.blind++;
    if(!available(p))return bad('UNAVAILABLE',p?.gone||'无法谈判');
    if(name==='bid'){
      const {kind,fee,debt}=args,loan=kind==='租借';
      if(loan&&!p.canLoan)return bad('NO_LOAN','只接受买断');
      if(debt>fee)return bad('SPLIT','分期不得高于总价');
      if(!s.repriced){
        s.repriced=true;p.ask=Math.ceil(p.ask*1.23);p.loanFee=Math.ceil(p.ask*.16);
        note('抬价',id+' 收到竞争报价，临时调价');return bad('PRICE_CHANGED',{ask:p.ask,loan:p.canLoan?p.loanFee:null});
      }
      const min=loan?p.loanFee:Math.ceil(p.ask*p.cut/100),max=loan?0:Math.floor(Math.max(min,fee)*p.defer/100);
      if(fee<min||debt>max)return bad('COUNTER',{fee:min,maxDeferredAtMinimum:loan?0:Math.floor(min*p.defer/100),maxDeferredPercent:loan?0:p.defer});
      const expires=Math.min(p.deadline,s.day+6);
      s.bids[id]={kind,fee,debt,expires,bonus:loan?0:p.bonus,wageMin:p.wage,yearsMin:loan?1:p.minYears};
      return ok({id,...s.bids[id]});
    }
    if(!b)return bad('NO_DEAL','没有生效的俱乐部协议');
    if(name==='terms'){
      const max=b.kind==='租借'?1:p.age>=30?3:5;
      if(args.wage<b.wageMin||args.years<b.yearsMin||args.years>max)return bad('TERMS',{min:b.wageMin,yearsMin:b.yearsMin,max});
      b.wage=args.wage;b.years=args.years;return ok({id,expires:b.expires,bonus:b.bonus,wage:b.wage,years:b.years});
    }
    if(!b.years)return bad('NO_TERMS','请先谈妥个人条款');
    if(name==='medical'){
      if(s.day>=b.expires||b.test)return bad('MEDICAL','已预约或协议剩余时间不足');
      b.test=s.day+1;return ok({id,ready:b.test});
    }
    if(!b.medical||b.medical==='红')return bad('UNFIT',b.medical==='红'?'体检红灯，禁止签入':'等待体检通过');
    const loan=b.kind==='租借',cost={id,type:b.kind,party:p.from,cash:-(b.fee-b.debt+b.bonus),net:b.fee,debt:b.debt,wage:b.wage,charge:Math.ceil(b.fee/b.years)+b.bonus,loans:+loan};
    const result=post(s,cost);
    if(!result.ok)return result;
    s.attempts++;
    const uncertain=[1,3].includes(s.attempts);
    const committed=!uncertain||((s.attempts===1)===(random('timeout')<.5));
    if(committed){
      const item={...p,wage:b.wage,years:b.years,kind:b.kind,fee:b.fee,checked:!!(s.studies[id]<=s.day)};
      s.roster.push(item);p.gone='已加盟星港';delete s.bids[id];update(p,b.kind);
    }else s.ledger.pop();
    if(uncertain){s.pending.add(id);return bad('TIMEOUT','登记网关未返回结果，交易状态未知')}
    return ok({...result,player:report(p)});
  }
  return {s,act,grade:()=>grade(s)};
}
