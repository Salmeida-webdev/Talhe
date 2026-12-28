import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {JSDOM} from 'jsdom';
import worker from '../api/worker.js';
import {fixture} from './fixture.mjs';
const db=new DatabaseSync(':memory:');fixture(db);
class Statement{
 constructor(sql,args=[]){this.sql=sql;this.args=args}
 bind(...args){return new Statement(this.sql,args)}
 async first(){return db.prepare(this.sql).get(...this.args)||null}
 async all(){return {results:db.prepare(this.sql).all(...this.args)}}
 async run(){return db.prepare(this.sql).run()}
}
const env={DB:{prepare:s=>new Statement(s),async batch(stmts){return Promise.all(stmts.map(s=>s.all()))}},SESSION_SECRET:'local-ui-test-secret',ALLOWED_ORIGIN:'http://localhost:4173'};
const dom=new JSDOM('<div id="root"></div><div id="overlay"></div><div id="toast"></div>',{url:'http://localhost:4173/'});
const w=dom.window;w.scrollTo=()=>{};
for(const k of ['window','document','location','history','sessionStorage','localStorage','FormData','HTMLFormElement'])globalThis[k]=k==='window'?w:w[k];
let gateResolve;const gate=new Promise(r=>gateResolve=r);let delayData=true;
globalThis.fetch=async(url,opts={})=>{
 const parsed=new URL(url);
 const response=await worker.fetch(new Request(url,{...opts,headers:{...opts.headers,Origin:env.ALLOWED_ORIGIN}}),env);
 if(parsed.pathname==='/data'&&delayData)await gate;
 return response;
};
const wait=async fn=>{for(let i=0;i<300;i++){if(fn())return;await new Promise(r=>setTimeout(r,10))}throw Error('Tempo esgotado: '+fn)};
const click=selector=>{let el=document.querySelector(selector);assert.ok(el,selector);el.click()};
const submit=()=>document.querySelector('#login-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
await import('../web/assets/app.js');
assert.ok(document.querySelector('.hero-v2'));
assert.ok(document.querySelector('#modulos'));
assert.ok(document.querySelector('#investigacao'));
click('[data-story=stock]');assert.match(document.querySelector('#story-panel').textContent,/Priorize a reposição/);
assert.equal(document.querySelector('[data-story=stock]').getAttribute('aria-selected'),'true');
const price=document.querySelector('[data-sim=price]');price.value='10';price.dispatchEvent(new w.Event('input',{bubbles:true}));
assert.match(document.querySelector('#sim-revenue').textContent,/275/);
click('[data-reset-sim]');assert.match(document.querySelector('#sim-revenue').textContent,/250/);
click('#story-panel [data-action=role-login]');assert.ok(document.querySelector('[name=role][value=stock]').checked);
assert.equal(document.querySelector('[name=targetPage]').value,'');click('[data-action=close]');
click('[data-action="login"]');assert.equal(document.querySelectorAll('[name=role]').length,9);
await wait(()=>!!document.querySelector('[name=password]').value);
document.querySelector('[name=password]').value='incorrect';submit();
await wait(()=>!document.querySelector('.form-error').hidden);
assert.match(document.querySelector('.form-error').textContent,/Credenciais inválidas/);
document.querySelector('[name=role][value=analyst]').click();await wait(()=>!document.querySelector('.login-submit').disabled);assert.equal(document.querySelector('[name=email]').value,'analyst@maison.talhe.demo');submit();
await wait(()=>!!document.querySelector('.shell'));
assert.match(document.querySelector('.page-head h1').textContent,/Visão executiva/);
assert.ok(sessionStorage.getItem('talhe-session'));
assert.equal(delayData,true); // The workspace opens while the data request is still pending.
delayData=false;gateResolve();await new Promise(r=>setTimeout(r,50));
for(const page of ['commercial','customers','stock','forecast','dashboards','copilot','scenarios','sources','quality','engineering','catalog','alerts','reports','portals','overview']){
 click('.side-nav [data-page="'+page+'"]');
 assert.ok(document.querySelector('.content h1'),page);
 assert.ok(document.querySelector('.content').textContent.length>50,page);
 if(page==='stock')assert.equal(document.querySelectorAll('.tile-photo').length,15);
}
click('[data-action=logout]');assert.ok(document.querySelector('.hero-v2'));assert.equal(sessionStorage.getItem('talhe-session'),null);
console.log('OK: perfis, erro de senha, acesso sem espera por dados, 15 módulos, imagens e saída.');
dom.window.close();
