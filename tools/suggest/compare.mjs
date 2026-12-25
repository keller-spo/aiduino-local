// AI.duino Local, Apache License 2.0
// The order with habits.json
import fs from 'node:fs'; import {run,today,makeIndex,test} from './bench.mjs'; import {createRequire} from 'node:module'; const require=createRequire(import.meta.url); const X=new URL('../../aiduino/extension/out/features/smartSuggest/',import.meta.url).pathname;
const {Ranker}=require(X+'rank.js'); const fuzzy=require(X+'fuzzy.js'); const {declaredNames}=require(X+'symbols.js');
const r=new Ranker(JSON.parse(fs.readFileSync(process.argv[2]||'habits.json'))); const index=makeIndex();
const typeOf=(before,o)=>{const api=index.libraries.load(before);return index.libraries.objects(api,before)[o]||declaredNames(before).find(d=>d.name===o)?.detail};
run((typed,syms,{before,context})=>{const list=typed?syms.filter(x=>fuzzy.isSubsequence(typed,x.name)):syms; const c={...context,parameter:arg=>index.parameterOf(before,arg),...(context.kind==='member'&&{type:typeOf(before,context.object)})}; return r.rank(list,before,c).map(x=>x.symbol)},'learned order',index);
