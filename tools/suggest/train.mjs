// AI.duino Local, Apache License 2.0
// Counts what follows what in the sketches, and learns how much each of these numbers says
import fs from 'node:fs'; import {createRequire} from 'node:module'; const require=createRequire(import.meta.url); const X=new URL('../../aiduino/extension/out/features/smartSuggest/',import.meta.url).pathname;
const {Ranker,placeAt,FEATURES,general}=require(X+'rank.js'); const {contextAt,declaredNames}=require(X+'symbols.js'); const fuzzy=require(X+'fuzzy.js');
import {makeIndex} from './bench.mjs';
const train=JSON.parse(fs.readFileSync('train.json')); const index=makeIndex(); const KEYW=/^(?:void|int|bool|float|const|unsigned|long|char|byte|double|word|short|boolean|static|struct|class|enum|public|private|volatile|u?int\d+_t|size_t|typedef|define|include)$/;
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const positions=t=>[...t.matchAll(/[A-Za-z_]\w*/g)].filter(m=>m[0].length>=2&&!KEYW.test(m[0])).map(m=>({at:m.index,name:m[0]}));
// 1. words that several projects use
const where=new Map(); for(const s of train){for(const w of new Set(positions(s.t).map(p=>p.name))) {if(!where.has(w))where.set(w,new Set());where.get(w).add(s.repo)}}
const words=[...where].filter(([w,r])=>r.size>=3&&w.length>1).map(([w])=>w);
const own=new Set(words);
// 2. counts
const tables=Object.fromEntries(['habit','place','arg','operator','after','member'].map(k=>[k,Object.create(null)])); const per={};
const add=(t,k,n,w=1)=>{if(k==null)return;const row=(tables[t][k]??=Object.create(null));row[n]=(row[n]||0)+w};
const items=[]; for(const s of train){ per[s.repo]=(per[s.repo]||0)+1 }
const cachedCases=[]; for(const s of train){ const weight=1/Math.sqrt(per[s.repo]); const decl=new Map(); const types=new Map(declaredNames(s.t).map(d=>[d.name,d]));
  const api=index.libraries.load(s.t); const objects=index.libraries.objects(api,s.t);
  for(const p of positions(s.t)){ if(p.at<60)continue; const c=contextAt(s.t.slice(0,p.at+1)); if(!c||c.kind==='include'||c.word.length!==1)continue; const lineStart=s.t.lastIndexOf('\n',p.at)+1,line=s.t.slice(lineStart,p.at); if(/^\s*#/.test(line))continue; if(/(?:^|[^\w.])(?:[A-Za-z_]\w*)(?:\s*<[^;<>]*>)?[\s*&]+$/.test(line)&&!/\b(?:return|else|case|new|delete|goto)\s+$/.test(line))continue;
    const before=s.t.slice(0,p.at); const type=c.kind==='member'?objects[c.object]||types.get(c.object)?.detail:null; const context={...c,word:'',type}; const place=placeAt(before,context);
    const d=types.get(p.name); const n=own.has(p.name)&&!(d&&d.kind!=='function'&&!/^[A-Z][A-Z0-9_]+$/.test(p.name)&&where.get(p.name).size<8)?p.name:general({name:'\u0000',kind:d?d.kind:/^[A-Z][A-Z0-9_]+$/.test(p.name)?'constant':/^\s*\(/.test(s.t.slice(p.at+p.name.length))?(c.kind==='member'?'method':'function'):'variable'},own);
    add('habit',c.kind,n,weight);add('place',place.place,n,weight);add('arg',place.arg,n,weight);add('operator',place.operator,n,weight);add('after',place.after,n,weight);
    if(c.kind==='member'){for(const key of new Set([type,c.object])) if(key){add('member',key,n,weight);if(place.same)add('member',`${key} ${place.same}`,n,weight)}}
    cachedCases.push({s,p,context,n}); } }
// small tables: keep keys seen in more than one project's worth, best 24 names
const small=(t,min)=>{for(const [k,row] of Object.entries(tables[t])){const total=Object.values(row).reduce((a,b)=>a+b,0);const own=/^\.?(\w+)/.exec(k);if(total<min){delete tables[t][k];continue}const top=Object.entries(row).sort((a,b)=>b[1]-a[1]).slice(0,t==='habit'?1500:t==='place'?300:24);tables[t][k]=Object.fromEntries(top.map(([n,c])=>[n,Math.round(c*100)/100]))}};
const min=Number(process.env.MIN||0.6); small('habit',0);small('place',0);small('arg',min);small('operator',min);small('after',min);small('member',min);
const habits={words:[...new Set(words)],tables,choices:{},weights:{}};
// Places where nearly always the same few values stand: digitalWrite(pin, HIGH), Serial.begin(9600)
const CONST=/^(?:[A-Z][A-Z0-9_]+|true|false)$/, NUM=/^(?:\d+(?:\.\d+)?|0x[\da-fA-F]+)$/; const seen={};
for(const s of train){ const weight=1/Math.sqrt(per[s.repo]), text=s.t.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,' ').replace(/"(?:\\.|[^"\\\n])*"/g,'""'); const mine=new Set(declaredNames(s.t).map(d=>d.name));
  for(const m of text.matchAll(/(?:(\.|->)\s*)?\b([A-Za-z_]\w*)\s*\(([^(){};]*(?:\([^()]*\)[^(){};]*)*)\)/g)){ if(/^(if|for|while|switch|return|sizeof)$/.test(m[2]))continue; let depth=0,arg='',i=0; for(const ch of m[3]+','){ if(ch==='('||ch==='[')depth++; if(ch===')'||ch===']')depth--; if(ch===','&&!depth){const v=arg.trim(); if(v){const row=seen[`${m[1]?'.':''}${m[2]}#${i}`]??={all:0,vals:new Map(),repos:new Set()}; row.all+=weight; row.repos.add(s.repo); if((CONST.test(v)&&!mine.has(v))||NUM.test(v)){const e=row.vals.get(v)||{w:0,r:new Set()};e.w+=weight;e.r.add(s.repo);row.vals.set(v,e)}} arg='';i++} else arg+=ch } } }
const choices={}; for(const [key,row] of Object.entries(seen)){ if(row.repos.size<4)continue; const good=[...row.vals].filter(([v,e])=>e.r.size>=3&&e.w/row.all>=0.03).sort((a,b)=>b[1].w-a[1].w); const consts=good.filter(([v])=>!NUM.test(v)), nums=good.filter(([v])=>NUM.test(v)), sum=l=>l.reduce((a,[,e])=>a+e.w,0)/row.all; const best=sum(consts)>=sum(nums)?consts:nums; if(best.length>=2&&sum(best)>=(best===nums?0.45:0.5)) choices[key]=best.slice(0,5).map(([v])=>v); }
habits.choices=choices; console.log(Object.keys(choices).length,'places with choices',Object.entries(choices).slice(0,60).map(([k,v])=>`${k}: ${v.join('/')}`).join('  '));
// 3. weights: which of these numbers says how much? Learned so that the right name comes first.
const ranker=new Ranker(habits); const data=[]; const take=cachedCases.filter(()=>rnd()<Number(process.env.TAKE||0.09));
for(const {s,p,context} of take){ const before=s.t.slice(0,p.at); const syms=index.at(before,context); const k=[0,1,1,2,3][Math.floor(rnd()*5)]; if(k===0&&!/[.>(,=]\s*$/.test(before))continue; if(k>=p.name.length)continue; const typed=p.name.slice(0,k); let list=typed?syms.filter(x=>fuzzy.isSubsequence(typed,x.name)):syms; const right=list.findIndex(x=>x.name===p.name); if(right<0||list.length<2)continue; const keep=[right]; for(let i=0;i<list.length&&keep.length<60;i++){const j=list.length<=60?i:Math.floor(rnd()*list.length); if(j!==right&&!keep.includes(j))keep.push(j)} const chosen=keep.map(i=>list[i]);
  // the right name itself must not count what comes from its own project: fine, the test uses other projects
  data.push(ranker.features(chosen,before,{...context,word:rnd()<0.4?typed.toLowerCase():typed,parameter:arg=>index.parameterOf(before,arg)})); }
const F=FEATURES.length; let w=new Float64Array(F), m=new Float64Array(F), v=new Float64Array(F), step=0;
for(let e=0;e<30;e++){ for(let i=data.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[data[i],data[j]]=[data[j],data[i]]} const g=new Float64Array(F); let nb=0,loss=0; for(const rows of data){ const sc=rows.map(r=>r.reduce((a,x,i)=>a+x*w[i],0)),mx=Math.max(...sc),ex=sc.map(x=>Math.exp(x-mx)),z=ex.reduce((a,b)=>a+b,0); loss-=Math.log(ex[0]/z); for(let i=0;i<F;i++){let a=rows[0][i];for(let r=0;r<rows.length;r++)a-=ex[r]/z*rows[r][i];g[i]+=a} if(++nb===32){step++;for(let i=0;i<F;i++){const gr=g[i]/nb-0.0005*w[i];m[i]=.9*m[i]+.1*gr;v[i]=.999*v[i]+.001*gr*gr;w[i]+=0.01*(m[i]/(1-.9**step))/(Math.sqrt(v[i]/(1-.999**step))+1e-8);g[i]=0}nb=0} } if(e%10===9)console.log('round',e+1,'loss',(loss/data.length).toFixed(3)); }
habits.weights=Object.fromEntries(FEATURES.map((f,i)=>[f,Math.round(w[i]*1000)/1000])); console.log(data.length,'cases for the weights',habits.weights);
fs.writeFileSync(process.argv[2]||'habits.json',JSON.stringify(habits)); console.log('words',words.length,'size',(fs.statSync(process.argv[2]||'habits.json').size/1024).toFixed(0)+' KB',Object.entries(tables).map(([k,t])=>k+' '+Object.keys(t).length).join(', '));
