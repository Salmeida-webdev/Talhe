const demoEmail=(tenant,role)=>role+'@'+(['maison','nexo','verde'][tenant-1])+'.talhe.demo';
const ROLES=['owner','admin','director','analyst','engineer','commercial','regional','stock','viewer'];
const READONLY=['director','commercial','regional','stock','viewer'];
const json=(v,status=200,headers={})=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store',...headers}});
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function key(env){return crypto.subtle.importKey('raw',enc.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
async function sign(data,env){const p=b64(enc.encode(JSON.stringify(data)));return p+'.'+b64(await crypto.subtle.sign('HMAC',await key(env),enc.encode(p)))}
async function verify(token,env){try{const [p,s]=token.split('.');if(!await crypto.subtle.verify('HMAC',await key(env),unb64(s),enc.encode(p)))return null;let d=JSON.parse(new TextDecoder().decode(unb64(p)));return d.exp>Date.now()?d:null}catch{return null}}
const all=async(db,sql,...args)=>(await db.prepare(sql).bind(...args).all()).results||[];
const id=()=>crypto.randomUUID();
const now=()=>new Date().toISOString();
function allowedOrigin(origin,env){return !origin||(env.ALLOWED_ORIGINS||env.ALLOWED_ORIGIN||'').split(',').map(s=>s.trim()).includes(origin)||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)}
function scoped(user){return user.role==='regional'?1+(user.tenant-1)*5:0}
function filters(user,url){const p=url.searchParams;let branch=Number(p.get('branch')||0),restricted=scoped(user);if(restricted&&branch&&branch!==restricted)throw Error('Filial não autorizada');if(restricted)branch=restricted;if(branch&&Math.floor((branch-1)/5)+1!==user.tenant)throw Error('Filial não autorizada');const from=p.get('from')||'2025-01-01',to=p.get('to')||'2026-12-31';if(!/^\d{4}-\d{2}-\d{2}$/.test(from)||!/^\d{4}-\d{2}-\d{2}$/.test(to)||from>to)throw Error('Período inválido');return [user.tenant,from,to,branch,branch]}
async function data(db,user,url){
 const f=filters(user,url),where='o.tenant_id=? AND o.day BETWEEN ? AND ?'+(f[3]?' AND o.branch_id=?':''),args=f[3]?f.slice(0,4):f.slice(0,3);
 const queries=[
 ['SELECT count(*) orders,coalesce(sum(revenue),0)/100.0 gross,coalesce(sum(CASE WHEN returned=1 THEN revenue ELSE 0 END),0)/100.0 refund,coalesce(sum(CASE WHEN returned=0 THEN cost ELSE 0 END),0)/100.0 cost,coalesce(sum(CASE WHEN returned=1 THEN 1 ELSE 0 END),0) returns,coalesce(sum(CASE WHEN returned=0 THEN units ELSE 0 END),0) units FROM (SELECT o.id,o.returned,sum(i.price*i.qty) revenue,sum(i.cost*i.qty) cost,sum(i.qty) units FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id WHERE '+where+' GROUP BY o.id)',args],
 ['SELECT substr(o.day,1,7) name, sum(CASE WHEN o.returned=0 THEN i.price*i.qty ELSE 0 END)/100.0 value,sum(CASE WHEN o.returned=0 THEN i.qty ELSE 0 END) units,count(DISTINCT o.id) orders,count(DISTINCT CASE WHEN o.returned=1 THEN o.id END) returns,sum(CASE WHEN o.returned=0 THEN (i.price-i.cost)*i.qty ELSE 0 END)/100.0 profit FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id WHERE '+where+' GROUP BY 1 ORDER BY 1',args],
 ['SELECT p.category name,sum(i.price*i.qty)/100.0 value FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id JOIN products p ON p.id=i.product_id AND p.tenant_id=o.tenant_id WHERE '+where+' AND o.returned=0 GROUP BY 1 ORDER BY 2 DESC',args],
 ['SELECT cast(o.branch_id as text) name,sum(i.price*i.qty)/100.0 value FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id WHERE '+where+' AND o.returned=0 GROUP BY 1 ORDER BY 2 DESC',args],
 ['SELECT cast(o.seller_id as text) name,sum(i.price*i.qty)/100.0 value FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id WHERE '+where+' AND o.returned=0 GROUP BY 1 ORDER BY 2 DESC',args],
 ['SELECT o.channel name,sum(i.price*i.qty)/100.0 value FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id WHERE '+where+' AND o.returned=0 GROUP BY 1 ORDER BY 2 DESC',args],
 ['SELECT p.name name,sum(i.price*i.qty)/100.0 value FROM orders o JOIN items i ON i.order_id=o.id AND i.tenant_id=o.tenant_id JOIN products p ON p.id=i.product_id AND p.tenant_id=o.tenant_id WHERE '+where+' AND o.returned=0 GROUP BY p.id ORDER BY 2 DESC LIMIT 30',args],
 ['SELECT o.customer_id id,count(*) count,min(o.day) first,max(o.day) last FROM orders o WHERE '+where+' GROUP BY o.customer_id',args],
 ['SELECT p.id product,p.name,p.category,s.branch_id branch,s.qty FROM stock s JOIN products p ON p.id=s.product_id AND p.tenant_id=s.tenant_id WHERE s.tenant_id=? AND (?=0 OR s.branch_id=?) ORDER BY s.qty LIMIT 30',[f[0],f[3],f[3]]],
 ['SELECT coalesce(sum(qty),0) value FROM stock WHERE tenant_id=? AND (?=0 OR branch_id=?)',[f[0],f[3],f[3]]]
 ];
 const results=(await db.batch(queries.map(([q,a])=>db.prepare(q).bind(...a)))).map(r=>r.results||[]);let k=results[0][0],revenue=k.gross-k.refund,customers=results[7],segs={},coh={};let end=Date.parse(f[2]);
 for(let c of customers){let days=(end-Date.parse(c.last))/86400000;let seg=days>180?'Em risco':c.count>=5?'Fiéis':c.count>=2?'Recorrentes':'Novos';segs[seg]=(segs[seg]||0)+1;let m=c.first.slice(0,7);coh[m]=(coh[m]||0)+1}
 const pairs=o=>Object.entries(o).map(([name,value])=>({name,value}));
 results[1]=results[1].map(m=>({...m,revenue:m.value,ticket:m.orders?m.value/m.orders:0,margin:m.value?100*m.profit/m.value:0}));
 return {kpis:{revenue,profit:revenue-k.cost,orders:k.orders,ticket:k.orders?revenue/k.orders:0,margin:revenue?100*(revenue-k.cost)/revenue:0,units:k.units,returns:k.returns,stock:results[9][0].value},months:results[1],categories:results[2],branches:results[3],sellers:results[4],channels:results[5],products:results[6],customers:{total:customers.length,repeat:customers.filter(c=>c.count>1).length,segments:pairs(segs),cohorts:pairs(coh).sort((a,b)=>a.name.localeCompare(b.name))},stock:results[8],rowCount:k.orders};
}
const collections={dashboards:['name','config'],scenarios:['name','config'],sources:['name','kind','mapping','frequency','active']};
export default {
 async fetch(req,env,ctx){
 const origin=req.headers.get('Origin')||'';if(!allowedOrigin(origin,env))return json({error:'Origem não autorizada'},403);
 const cors={'Access-Control-Allow-Origin':origin||env.ALLOWED_ORIGIN,'Vary':'Origin','Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS'};
 const reply=(v,s=200)=>json(v,s,cors);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 try{
 const url=new URL(req.url),path=url.pathname.replace(/\/$/,'');
 if(path==='/embed'&&req.method==='GET'){
 let token=url.searchParams.get('token')||'',u=await verify(token,env);
 if(!u?.share)return new Response('Acesso inválido',{status:403});
 let share=await env.DB.prepare('SELECT domain FROM shares WHERE id=? AND tenant_id=? AND revoked=0 AND expires>?').bind(u.share,u.tenant,Date.now()).first();
 if(!share)return new Response('Acesso revogado',{status:403});
 let target=env.ALLOWED_ORIGIN+'/#share='+encodeURIComponent(token);
 return new Response('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portal Talhe</title><style>html,body,iframe{border:0;margin:0;width:100%;height:100%}</style><iframe title="Portal Talhe" src="'+target+'"></iframe></html>',{headers:{'Content-Type':'text/html; charset=utf-8',"Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-src "+env.ALLOWED_ORIGIN+"; frame-ancestors "+share.domain,'Cache-Control':'no-store'}});
 }
 if(path==='/health'){let seed=await env.DB.prepare("SELECT status,rows_count FROM runs WHERE id='__seed_state'").first();return reply({ok:true,storage:'D1',ready:seed?.status==='done',referenceOrders:seed?.rows_count||0,phase:seed?.status||'pending'})}
 if(path==='/demo/access'&&req.method==='POST'){
 let body=await req.json(),tenant=Number(body.tenant),role=body.role;
 if(![1,2,3].includes(tenant)||!ROLES.includes(role))return reply({error:'Perfil inválido'},400);
 let email=demoEmail(tenant,role),password=await sign({purpose:'demo-login',tenant,role,email,exp:Date.now()+300000},env);
 return reply({email,password,expiresIn:300});
 }
 if(path==='/session'&&req.method==='POST'){
 let body=await req.json(),tenant=Number(body.tenant),role=body.role;
 let credential=await verify(String(body.password||''),env);
 if(![1,2,3].includes(tenant)||!ROLES.includes(role)||credential?.purpose!=='demo-login'||credential.tenant!==tenant||credential.role!==role||body.email!==demoEmail(tenant,role))return reply({error:'Credenciais inválidas'},401);
 let token=await sign({purpose:'session',tenant,role,exp:Date.now()+8*3600000},env);return reply({token,tenant,role,demo:true});
 }
 const user=await verify((req.headers.get('Authorization')||'').replace(/^Bearer /,''),env);if(!user||user.purpose==='demo-login')return reply({error:'Sessão expirada'},401);
 if(user.share){let s=await env.DB.prepare('SELECT * FROM shares WHERE id=? AND tenant_id=? AND revoked=0 AND expires>?').bind(user.share,user.tenant,Date.now()).first();if(!s)return reply({error:'Compartilhamento revogado'},403);}
 if(path==='/workspace'&&req.method==='GET'&&!user.share){
 let groups=['dashboards','scenarios','sources','runs','shares','audit'];
 let queries=groups.map(g=>env.DB.prepare('SELECT * FROM '+g+' WHERE tenant_id=?'+(['runs','audit'].includes(g)?' ORDER BY created DESC LIMIT 100':'')).bind(user.tenant));
 let rows=await env.DB.batch(queries);return reply({lists:Object.fromEntries(groups.map((g,i)=>[g,rows[i].results||[]]))});
 }
 if(path==='/data'&&req.method==='GET'){
 let f=filters(user,url),cacheKey=new URL('/__talhe_internal_cache/v1',url.origin);
 cacheKey.search=new URLSearchParams({tenant:String(f[0]),from:f[1],to:f[2],branch:String(f[3])}).toString();
 let keyReq=new Request(cacheKey),cache=typeof caches!=='undefined'?caches.default:null;
 if(cache&&!url.searchParams.has('fresh')){let hit=await cache.match(keyReq);if(hit)return new Response(hit.body,{status:200,headers:{...cors,'Content-Type':'application/json','Cache-Control':'no-store','X-Talhe-Cache':'HIT'}});}
 let payload={ready:true,data:await data(env.DB,user,url)};
 if(cache&&ctx){let stored=new Response(JSON.stringify(payload),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=30'}});ctx.waitUntil(cache.put(keyReq,stored));}
 return reply(payload);
 }
 if(user.share&&path!=='/data'&&path!=='/share-session')return reply({error:'Acesso somente leitura'},403);
 if(path==='/share-session'&&user.share&&req.method==='GET')return reply({tenant:user.tenant,role:'viewer',share:true});
 if(user.share&&req.method!=='GET')return reply({error:'Acesso somente leitura'},403);
 const [,group,item]=path.split('/');
 if(collections[group]){
 if(req.method==='GET'){let list=await all(env.DB,'SELECT * FROM '+group+' WHERE tenant_id=?',user.tenant);return reply({items:list});}
 if(READONLY.includes(user.role))return reply({error:'Permissão insuficiente'},403);
 if(req.method==='DELETE'&&item){await env.DB.prepare('DELETE FROM '+group+' WHERE id=? AND tenant_id=?').bind(item,user.tenant).run();return reply({ok:true});}
 if(req.method==='POST'||req.method==='PUT'){
 let body=await req.json(),fields=collections[group],values=fields.map(f=>f==='config'||f==='mapping'?JSON.stringify(body[f]||{}):f==='frequency'?Math.max(0,Math.min(1440,Number(body[f])||0)):f==='active'?(body[f]===false?0:1):String(body[f]||'').slice(0,200));
 if(!body.name?.trim())return reply({error:'Nome obrigatório'},400);
 let rid=item||id();if(item){let r=await env.DB.prepare('UPDATE '+group+' SET '+fields.map(f=>f+'=?').join(',')+' WHERE id=? AND tenant_id=?').bind(...values,rid,user.tenant).run();if(!r.meta.changes)return reply({error:'Registro não encontrado'},404)}
 else await env.DB.prepare('INSERT INTO '+group+'(id,tenant_id,'+fields.join(',')+') VALUES ('+Array(fields.length+2).fill('?').join(',')+')').bind(rid,user.tenant,...values).run();
 await env.DB.prepare('INSERT INTO audit VALUES (?,?,?,?,?)').bind(id(),user.tenant,user.role,group+' salvo',now()).run();return reply({id:rid,ok:true});
 }}
 if(path==='/runs'&&req.method==='GET')return reply({items:await all(env.DB,'SELECT * FROM runs WHERE tenant_id=? ORDER BY created DESC LIMIT 100',user.tenant)});
 if(path==='/audit'&&req.method==='GET')return reply({items:await all(env.DB,'SELECT * FROM audit WHERE tenant_id=? ORDER BY created DESC LIMIT 100',user.tenant)});
 if(path==='/import'&&req.method==='POST'){
 if(!['owner','admin','engineer','analyst'].includes(user.role))return reply({error:'Permissão insuficiente'},403);
 let {source,rows}=await req.json();if(!Array.isArray(rows)||rows.length>15||!source)return reply({error:'Envie até 15 registros por lote'},400);
 let src=await env.DB.prepare('SELECT id FROM sources WHERE id=? AND tenant_id=?').bind(source,user.tenant).first();if(!src)return reply({error:'Fonte não encontrada'},404);
 let valid=0,issues=0,statements=[];for(let r of rows){
 let good=typeof r.key==='string'&&r.key.length>0&&r.key.length<=100&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&Number.isFinite(Date.parse(r.day))&&Number.isFinite(Number(r.revenue))&&Number(r.revenue)>=0;
 if(!good){issues++;continue;}valid++;let key=r.key.slice(0,100),oid='import-'+user.tenant+'-'+source+'-'+key,branch=1+(user.tenant-1)*5,product=user.tenant;
 statements.push(env.DB.prepare('INSERT INTO staging VALUES (?,?,?,?) ON CONFLICT(tenant_id,source_id,row_key) DO UPDATE SET payload=excluded.payload').bind(user.tenant,source,key,JSON.stringify(r)));
 statements.push(env.DB.prepare('INSERT INTO orders(id,tenant_id,branch_id,customer_id,seller_id,day,channel,returned,source_id) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET day=excluded.day,channel=excluded.channel').bind(oid,user.tenant,branch,user.tenant,user.tenant,r.day,'Importação',0,source));
 statements.push(env.DB.prepare('INSERT INTO items VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET price=excluded.price,cost=excluded.cost').bind(oid+'-1',oid,user.tenant,product,1,Math.round(Number(r.revenue)*100),Math.round(Number(r.revenue)*60)));
 }
 statements.push(env.DB.prepare('INSERT INTO runs VALUES (?,?,?,?,?,?,?)').bind(id(),user.tenant,source,issues?'Atenção':'Concluído',valid,issues,now()));
 await env.DB.batch(statements);return reply({valid,issues});
 }
 if(path==='/shares'&&req.method==='POST'){
 if(!['owner','admin','analyst'].includes(user.role))return reply({error:'Permissão insuficiente'},403);
 let {domain}=await req.json();let u;try{u=new URL(domain)}catch{return reply({error:'Domínio inválido'},400)}if(!['https:','http:'].includes(u.protocol))return reply({error:'Domínio inválido'},400);
 let sid=id(),exp=Date.now()+86400000;await env.DB.prepare('INSERT INTO shares(id,tenant_id,domain,expires) VALUES (?,?,?,?)').bind(sid,user.tenant,u.origin,exp).run();return reply({id:sid,token:await sign({tenant:user.tenant,role:'viewer',share:sid,exp},env),expires:exp,domain:u.origin});
 }
 if(path==='/shares'&&req.method==='GET')return reply({items:await all(env.DB,'SELECT * FROM shares WHERE tenant_id=?',user.tenant)});
 if(group==='shares'&&item&&req.method==='DELETE'&&['owner','admin','analyst'].includes(user.role)){await env.DB.prepare('UPDATE shares SET revoked=1 WHERE id=? AND tenant_id=?').bind(item,user.tenant).run();return reply({ok:true});}
 return reply({error:'Rota não encontrada'},404);
 }catch(e){let message=String(e.message||e);if(/limit|quota|exceeded/i.test(message))return reply({error:'Limite de escrita do D1 atingido',code:'D1_QUOTA'},503);return reply({error:message.includes('autorizada')||message.includes('inválido')?message:'Falha ao processar a solicitação'},400);}
 },
};
