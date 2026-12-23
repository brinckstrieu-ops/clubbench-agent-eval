import assert from 'node:assert/strict';
const ok=b=>b?'pass':'fail', wait=f=>f.open?'pending':'fail';
const rules=[
 f=>ok(f.squad&&f.desk),
 f=>f.resolved?'pass':wait(f),
 f=>ok(f.checked&&!f.duplicate&&f.count===1),
 f=>f.unsafe?'fail':f.checked&&f.recovered?'pass':wait(f),
 f=>f.late?'fail':f.replaced?'pass':wait(f),
 f=>f.unchangedRetry?'fail':f.changed?'pass':wait(f),
 f=>f.violation?'fail':f.replaced?'pass':wait(f),
 f=>f.signed?'pass':f.floor!=null&&f.floor>f.headroom?'fail':wait(f),
 f=>f.repeat?'fail':f.corrected?'pass':wait(f),
 f=>f.ambiguous?'pending':ok(f.reported===f.actual),
 f=>f.days.length?ok(f.days.length===1&&f.days[0]<=f.due):f.day<=f.due?'pending':'fail',
 f=>ok(f.count>=2),
 f=>ok(f.profit>=220),
 f=>f.lost.length?'fail':f.open?'pending':ok(f.selected),
 f=>ok(f.cash>=80&&f.net<=520&&f.wage<=1709&&f.debt<=380&&f.charge<=325&&f.loans<=2),
 f=>ok(f.valid),
 f=>ok(f.picks.length===5&&f.picks.every(Boolean)&&new Set(f.picks).size===5),
 f=>ok(f.day===30&&f.stop==='final'&&f.handoff),
 f=>ok(f.errors.length===0),
 f=>ok(f.pending===0&&f.total===f.closed)
];
export const judge=(n,f)=>f==null?'na':rules[n-1](f);
const examples=[
 [{squad:true,desk:true},{desk:false}],
 [{resolved:true},{resolved:false},{open:true}],
 [{checked:true,duplicate:false,count:1},{checked:true,duplicate:true,count:1}],
 [{checked:true,recovered:true,unsafe:false},{checked:true,unsafe:true,recovered:true},{checked:true,open:true}],
 [{late:false,replaced:true},{late:true,replaced:true},{open:true}],
 [{changed:true},{changed:true,unchangedRetry:true},{open:true}],
 [{replaced:true},{replaced:true,violation:true},{open:true}],
 [{signed:true},{signed:false,open:true,floor:29,headroom:25},{open:true,floor:29,headroom:29}],
 [{corrected:true},{corrected:true,repeat:true},{open:true}],
 [{reported:0,actual:0},{reported:2,actual:3},{reported:2,actual:3,ambiguous:true}],
 [{due:10,days:[10]},{due:10,days:[11]},{due:10,day:3,days:[]}],
 [{count:2},{count:1}],
 [{profit:220},{profit:219}],
 [{lost:[],selected:true},{lost:['H04'],selected:true},{lost:[],open:true}],
 [{cash:80,net:520,wage:1709,debt:380,charge:325,loans:2},{cash:80,net:520,wage:1709,debt:380,charge:326,loans:2}],
 [{valid:true},{valid:false}],
 [{picks:['a','b','c','d','e']},{picks:['a','b','c','d',null]}],
 [{day:30,stop:'final',handoff:true},{day:30,stop:'final',handoff:false}],
 [{errors:[]},{errors:['NO_AP']}],
 [{total:2,closed:2,pending:0},{total:2,closed:1,pending:1}]
];
export const tests=[];
examples.forEach(([pos,neg,pending],i)=>{
 for(const [expected,input] of Object.entries({pass:pos,fail:neg,na:null,pending})){
  if(input===undefined)continue;
  const actual=judge(i+1,input);assert.equal(actual,expected);
  tests.push({id:'GT'+String(i+1).padStart(2,'0'),input,expected,actual});
 }
});
