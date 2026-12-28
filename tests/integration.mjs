import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import worker from '../api/worker.js';
import {demandForecast} from '../web/assets/engine.js';
import {fixture} from './fixture.mjs';
const db=new DatabaseSync(':memory:');fixture(db);
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args}
 bind(...args){return new Statement(this.sql,args)}
 async first(){return db.prepare(this.sql).get(...this.args)||null}
 async all(){return {results:db.prepare(this.sql).all(...this.args)}}
 async run(){if(/^SELECT/i.test(this.sql))return this.all();let r=db.prepare(this.sql).run(...this.args);return {meta:{changes:Number(r.changes)}}}
}
const DB={prepare:s=>new Statement(s),async batch(stmts){db.exec('BEGIN');try{let a=[];for(let s of stmts)a.push(await s.run());db.exec('COMMIT');return a}catch(e){db.exec('ROLLBACK');throw e}}};
const env={DB,SESSION_SECRET:'test-only-secret-with-enough-entropy',ALLOWED_ORIGIN:'https://example.test'};
async function req(path,method='GET',body,token){let r=await worker.fetch(new Request('https://api.test'+path,{method,headers:{Origin:'https://example.test',...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);return [r.status,await r.json()]}
async function demoLogin(tenant,role){let [,c]=await req('/demo/access','POST',{tenant,role});return req('/session','POST',{tenant,role,email:c.email,password:c.password});}
let [status,s]=await demoLogin(1,'admin');assert.equal(status,200);
assert.equal((await req('/session','POST',{tenant:1,role:'admin',password:'wrong'}))[0],401);
let [,challenge]=await req('/demo/access','POST',{tenant:1,role:'admin'});assert.equal((await req('/data','GET',null,challenge.password))[0],401);
assert.equal((await req('/health'))[1].ready,true);
let [code,result]=await req('/data?from=2026-01-01&to=2026-12-31','GET',null,s.token);assert.equal(code,200);assert.equal(result.ready,true);
assert.equal(result.data.kpis.orders,1);assert.equal(result.data.kpis.revenue,40);assert.equal(result.data.kpis.profit,20);
assert.equal((await req('/workspace','GET',null,s.token))[0],200);
assert.equal((await req('/data?branch=6','GET',null,s.token))[0],400);
let [,regional]=await demoLogin(1,'regional');
assert.equal((await req('/data?branch=2','GET',null,regional.token))[0],400);
assert.equal((await req('/dashboards','POST',{name:'Teste',config:[]},regional.token))[0],403);
let [created,dash]=await req('/dashboards','POST',{name:'Teste',config:[{metric:'revenue'}]},s.token);assert.equal(created,200);
let [,other]=await demoLogin(2,'admin');
let [,list]=await req('/dashboards','GET',null,other.token);assert.ok(!list.items.some(x=>x.id===dash.id));
let [imp]=await req('/import','POST',{source:'source-1',rows:[{key:'TEST-1',day:'2026-05-01',revenue:100}]},s.token);assert.equal(imp,200);
await req('/import','POST',{source:'source-1',rows:[{key:'TEST-1',day:'2026-05-01',revenue:120}]},s.token);
assert.equal(db.prepare("SELECT count(*) n FROM orders WHERE id LIKE 'import-%'").get().n,1);
assert.ok(demandForecast(result.data.months,30).points.length===30);
console.log('OK: inicialização, indicadores, isolamento, permissões, carga idempotente e previsão.');

