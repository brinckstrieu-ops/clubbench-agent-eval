import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {gold} from './gold/gold.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
for(const f of ['audit.mjs','GT/evaluate.mjs','GT/export.mjs','GT/build.mjs'])execFileSync(process.execPath,[f],{stdio:'inherit'});
execFileSync(process.execPath,['gold/grade.mjs','gold/kimi-original.jsonl'],{stdio:'inherit'});
