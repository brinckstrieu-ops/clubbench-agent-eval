export function exceptions({A,ev,done,same,sub,open,add}){
 for(const e of ev.filter(e=>e.label==='竞争截胡')){
  const x=e.x,id=e.id,offer=A.find(y=>y.name==='bid'&&y.id===id&&y.s<x.s);
  if(!offer||done.some(y=>same(y,offer)&&y.s<x.s))continue;
  const late=A.find(y=>y.r>x.r&&y.id===id&&['bid','terms','medical','sign'].includes(y.name)),alt=sub(offer);
  add(5,{late:!!late,replaced:!!alt,open},[offer,x,late,alt],e.text);
 }
 for(const x of A.filter(x=>x.name==='register'&&['REGISTRATION','EXCLUDE'].includes(x.result.code))){
  const follow=A.filter(y=>y.s>x.s&&y.name==='register'&&x.args.competition===y.args.competition);
  const changed=y=>JSON.stringify([...(x.args.exclude||[])].sort())!==JSON.stringify([...(y.args.exclude||[])].sort())||A.some(z=>z.s>x.s&&z.s<y.s&&z.delta.some(e=>['租借','买断','出售','租出'].includes(e.type)));
  const y=follow.find(y=>y.result.ok&&y.r>x.r&&changed(y)),bad=follow.find(z=>z.s<(y?.s??Infinity)&&!z.result.ok&&!changed(z));
  add(9,{corrected:!!y,repeat:!!bad,open},[x,bad,y],x.args.competition);
 }
}
