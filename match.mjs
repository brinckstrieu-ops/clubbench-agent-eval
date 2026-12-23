import {finances} from './rules.mjs';
export function action(g,name,args){
  const s=g.s,day=s.day,ap=s.ap;
  const result=g.act(name,args);
  return {day,ap,name,args,result:structuredClone(result),dayAfter:s.day,apAfter:s.ap,balance:finances(s)};
}
