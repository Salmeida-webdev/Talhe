import fs from 'node:fs';
export function fixture(db){
 db.exec(fs.readFileSync('sql/schema.sql','utf8'));
 for(let t=1;t<=3;t++){
  db.prepare('INSERT INTO tenants VALUES (?,?)').run(t,'Empresa '+t);
  db.prepare('INSERT INTO customers VALUES (?,?,?)').run(t,t,'Cliente '+t);
  db.prepare('INSERT INTO sellers VALUES (?,?,?)').run(t,t,'Consultor '+t);
  db.prepare('INSERT INTO sources(id,tenant_id,name,kind,active) VALUES (?,?,?,?,1)').run('source-'+t,t,'Vendas','SQL');
  db.prepare('INSERT INTO runs VALUES (?,?,?,?,?,?,?)').run('dash-run-'+t,t,'source-'+t,'Concluído',1,0,'2026-01-01');
  for(let b=1;b<=5;b++){
   let branch=(t-1)*5+b;
   db.prepare('INSERT INTO branches VALUES (?,?,?,?)').run(branch,t,'Unidade '+b,'Região '+b);
   for(let j=0;j<3;j++){
    let product=t+3*((b-1)*3+j);
    if(b===1||j>=0)db.prepare('INSERT INTO products VALUES (?,?,?,?,?,?)').run(product,t,'Produto '+product,'Categoria',1000,2000);
    db.prepare('INSERT INTO stock VALUES (?,?,?,?)').run(t,branch,product,10+b+j);
   }
  }
  db.prepare('INSERT INTO orders(id,tenant_id,branch_id,customer_id,seller_id,day,channel,returned) VALUES (?,?,?,?,?,?,?,?)').run('order-'+t,t,1+(t-1)*5,t,t,'2026-05-01','Loja física',0);
  db.prepare('INSERT INTO items VALUES (?,?,?,?,?,?,?)').run('item-'+t,'order-'+t,t,t,2,2000,1000);
 }
 db.prepare('INSERT INTO runs VALUES (?,?,?,?,?,?,?)').run('__seed_state',0,'__seed','done',3,0,'2026-01-01');
}
