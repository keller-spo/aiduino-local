// AI.duino Local, Apache License 2.0
// Cuts test cases out of real sketches: the user types from top to bottom, and at some names we look at the list
// Cases from real sketches: the user types from top to bottom, and at some names we look at the list.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import {createRequire} from 'node:module';
const require=createRequire(import.meta.url); const X=new URL('../../aiduino/extension/out/features/',import.meta.url).pathname;
const {stripCode}=require(X+'inlineCompletion/libraryContext.js'); const {contextAt}=require(X+'smartSuggest/symbols.js');
const h=s=>parseInt(crypto.createHash('md5').update(s).digest('hex').slice(0,8),16);
const walk=(d,o=[])=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.name==='.git')continue;if(e.isDirectory())walk(p,o);else if(/\.(ino|pde)$/.test(e.name))o.push(p)}return o};
const seen=new Set(), train=[], test=[];
for(const repo of fs.readdirSync('repos').sort()){ const isTest=h('split'+repo)%4===0; let files=walk('repos/'+repo).sort((a,b)=>h(a)-h(b)); let n=0;
  for(const f of files){ let t=fs.readFileSync(f,'utf8').replace(/\r\n?/g,'\n'); if(t.length<250||t.length>30000)continue; const k=crypto.createHash('md5').update(stripCode(t).replace(/\s+/g,'')).digest('hex'); if(seen.has(k))continue; seen.add(k); if(n>=(isTest?8:80))break; n++; (isTest?test:train).push({repo,f,t}); } }
const KEY=new Set('int float double char bool boolean byte word long short unsigned signed void const static struct class enum return if else for while do switch case break continue default new delete public private protected virtual volatile register extern typedef sizeof true false this template typename using namespace inline operator nullptr NULL auto include define ifdef ifndef endif elif undef pragma error defined uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t size_t constexpr override explicit goto'.split(' '));
const cases=[];
for(const s of test){ const clean=stripCode(s.t); if(clean.length!==s.t.length){ /* need same positions */ }
  const names=[...s.t.matchAll(/[A-Za-z_]\w*/g)].filter(m=>!KEY.has(m[0])&&m[0].length>=3&&m.index>80); let picked=0;
  for(const m of names.sort((a,b)=>h(s.f+a.index)-h(s.f+b.index))){ if(picked>=8)break; const c=contextAt(s.t.slice(0,m.index+1)); if(!c||c.kind==='include'||c.word.length!==1)continue; const line=s.t.slice(s.t.lastIndexOf('\n',m.index)+1,m.index); if(/^\s*#/.test(line))continue;
    // a new name that is being declared cannot be suggested
    const before=s.t.slice(0,m.index); if(/(?:^|[^\w.])(?:[A-Za-z_]\w*)(?:\s*<[^;<>]*>)?[\s*&]+$/.test(line)&&!/\b(?:return|else|case|new|delete|goto)\s+$/.test(line))continue;
    picked++; cases.push({f:s.f,repo:s.repo,at:m.index,name:m[0],kind:c.kind}); } }
fs.writeFileSync('train.json',JSON.stringify(train)); fs.writeFileSync('test.json',JSON.stringify(test)); fs.writeFileSync('cases.json',JSON.stringify(cases));
console.log('train',train.length,'test',test.length,'cases',cases.length, [...new Set(test.map(t=>t.repo))].join(' '));
