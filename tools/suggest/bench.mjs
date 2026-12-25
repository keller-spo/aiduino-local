// AI.duino Local, Apache License 2.0
// Shared by the other scripts, and the order as it was before
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; const require=createRequire(import.meta.url); const X=new URL('../../aiduino/extension/out/features/',import.meta.url).pathname;
const {LibraryContext}=require(X+'inlineCompletion/libraryContext.js'); const {SymbolIndex,contextAt}=require(X+'smartSuggest/symbols.js'); const fuzzy=require(X+'smartSuggest/fuzzy.js');
export const test=new Map(JSON.parse(fs.readFileSync('test.json')).map(t=>[t.f,t.t])), cases=JSON.parse(fs.readFileSync('cases.json'));
const core='repos/arduino_ArduinoCore-avr/cores/arduino'; const lib=path.resolve('repos'), coreHeaders=fs.readdirSync(core).filter(f=>/\.h$/.test(f)).map(f=>path.resolve(core,f));
export const makeIndex=()=>{const l=new LibraryContext(()=>[lib,path.resolve('repos/arduino_ArduinoCore-avr/libraries')]);return new SymbolIndex(l,()=>coreHeaders)};
const LOWER=process.env.LOWER==='1';
export function run(rank,label,index=makeIndex(),list=cases){ const S={}; let t=0,n=0; for(const c of list){ const text=test.get(c.f), before=text.slice(0,c.at); const ctx0=contextAt(before+c.name[0]); const syms=index.at(before,{...ctx0,word:''});
  for(const k of [0,1,2,3]){ if(k===0&&!/[.>(,=]\s*$|->\s*$/.test(before))continue; if(k>=c.name.length)continue; const typed=LOWER?c.name.slice(0,k).toLowerCase():c.name.slice(0,k); const a=performance.now(); const order=rank(typed,syms,{before,context:{...ctx0,word:typed},file:c.f}); t+=performance.now()-a;n++; const at=order.findIndex(s=>s.name===c.name); const g=S[`${c.kind} ${k}`]??={n:0,r1:0,r3:0,r5:0,mrr:0,miss:0}; const all=S[`all ${k}`]??={n:0,r1:0,r3:0,r5:0,mrr:0,miss:0}; for(const q of [g,all]){q.n++; if(at<0)q.miss++; else{q.r1+=at<1;q.r3+=at<3;q.r5+=at<5;q.mrr+=1/(at+1)}} } }
  console.log(`== ${label}  (${(t/n).toFixed(2)} ms)`); for(const [k,g] of Object.entries(S).sort()) console.log(k.padEnd(9),String(g.n).padStart(5),'top1',(g.r1/g.n*100).toFixed(0).padStart(3)+'%','top3',(g.r3/g.n*100).toFixed(0).padStart(3)+'%','top5',(g.r5/g.n*100).toFixed(0).padStart(3)+'%','MRR',(g.mrr/g.n).toFixed(2),'not in list',(g.miss/g.n*100).toFixed(0)+'%'); return S; }
export const today=(typed,syms)=>typed?fuzzy.matches(typed,syms):[...syms].sort((a,b)=>(b.weight||0)-(a.weight||0));
if(process.argv[1].endsWith('bench.mjs')) run(today,'today');
