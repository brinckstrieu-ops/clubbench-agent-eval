import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const get=p=>fs.readFileSync(p,'utf8'),db=JSON.parse(get('results.json'));
db.prompt=get('judge-prompt.txt');
const html=get('template.html').replace('DATA_HERE',()=>JSON.stringify(db).replaceAll('<','\\u003c'));
assert(!/sk-[\w-]{24,}|reasoning_content/i.test(html));
const nodes={},ctx={document:{getElementById:id=>nodes[id]??={showModal(){},scrollIntoView(){}}}};
ctx.document.getElementById('data').textContent=html.split('id="data">')[1].split('</script>')[0];
runInNewContext(html.split('<script>')[1].split('</script>')[0],ctx);
for(let i=0;i<4;i++){
 ctx.choose(i);assert(nodes.detail.innerHTML.includes(db.runs[i].id));
 assert.equal(nodes.gt.innerHTML.split('<summary>').length-1,20);
 for(const st of ['pass','fail','pending','na']){
  nodes.filter.value=st;nodes.filter.onchange();
  assert.equal(nodes.gt.innerHTML.split('<summary>').length-1,db.runs[i].checks.filter(c=>c.status===st).length);
 }
 for(const a of db.runs[i].actions){ctx.step(a.s);assert.equal(JSON.parse(nodes.stepbody.textContent).s,a.s)}
}
fs.writeFileSync('index.html',html);console.log('Verified 4 sessions, 16 filters and all action links');
