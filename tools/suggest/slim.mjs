// AI.duino Local, Apache License 2.0
// Leaves out rare entries, so that habits.json stays small
import fs from 'node:fs'; const [,,inp,out,min,top,minc]=process.argv; const h=JSON.parse(fs.readFileSync(inp)); const used=new Set();
for(const t of ['arg','operator','after','member']) for(const [k,row] of Object.entries(h.tables[t])){ const e=Object.entries(row), total=e.reduce((a,x)=>a+x[1],0); if(total<min){delete h.tables[t][k];continue} h.tables[t][k]=Object.fromEntries(e.slice(0,+top).filter(([n,c],i)=>i<3||c>=total*minc).map(([n,c])=>[n,+c.toFixed(total>20?0:1)])); }
for(const t of Object.values(h.tables))for(const r of Object.values(t))for(const n of Object.keys(r))used.add(n); h.words=h.words.filter(w=>used.has(w));
// numbers differ too much from project to project, the few good ones are in coreSymbols.js
for(const [k,v] of Object.entries(h.choices)) if(v.some(x=>/^\d/.test(x))) delete h.choices[k];
fs.writeFileSync(out,JSON.stringify(h)); console.log(min,top,minc,(fs.statSync(out).size/1024).toFixed(0)+' KB',h.words.length);
