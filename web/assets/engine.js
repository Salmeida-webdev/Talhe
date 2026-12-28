// Reference labels and forecasting utilities.
export const tenants=['Maison Varejo','Nexo Distribuição','Verde Mercado'];
export const roles=['Proprietário da plataforma','Administrador empresarial','Diretor executivo','Analista de dados','Engenheiro de dados','Gerente comercial','Gerente regional','Gestor de estoque','Visualizador'];
export const categories=['Essenciais','Acessórios','Premium','Coleção','Utilidades','Novidades'];
export const regions=['Nordeste','Sudeste','Sul','Centro-Oeste','Norte'];
export const metrics=['revenue','profit','orders','ticket','margin','units','returns','stock'];
export const metricNames={revenue:'Receita líquida',profit:'Lucro bruto',orders:'Pedidos',ticket:'Ticket médio',margin:'Margem bruta',units:'Unidades',returns:'Devoluções',stock:'Estoque'};
export function forecast(months,horizon=6,model='seasonal'){
 const vals=months.map(m=>m.value); if(!vals.length)return {points:[],mae:0,rmse:0,wape:0};
 const predict=(a,method)=>{let n=a.length;if(!n)return 0;let last=a[n-1];if(method==='mean')return a.slice(-3).reduce((s,v)=>s+v,0)/Math.min(3,n);if(method==='weighted'){let b=a.slice(-3);return b.reduce((s,v,i)=>s+v*(i+1),0)/(b.length*(b.length+1)/2)}if(method==='smooth')return a.reduce((s,v,i)=>i?0.3*v+0.7*s:v,0);if(method==='trend'){let x=(n-1)/2,y=a.reduce((s,v)=>s+v,0)/n;let d=a.reduce((s,v,i)=>s+(i-x)**2,0);return Math.max(0,y+(d?a.reduce((s,v,i)=>s+(i-x)*(v-y),0)/d:0)*(n-x));}return n>=12?0.6*a[n-12]+0.4*last:last};
 let errors=[],actual=[];for(let i=Math.max(1,vals.length-3);i<vals.length;i++){errors.push(Math.abs(predict(vals.slice(0,i),model)-vals[i]));actual.push(vals[i]);}
 const seq=vals.slice(),points=[];let d=new Date(months.at(-1).name+'-01T12:00:00Z');for(let i=0;i<horizon;i++){let v=predict(seq,model);seq.push(v);d.setUTCMonth(d.getUTCMonth()+1);points.push({name:d.toISOString().slice(0,7),value:v,low:v*.85,high:v*1.15});}
 const n=errors.length||1;return {points,mae:errors.reduce((a,b)=>a+b,0)/n,rmse:Math.sqrt(errors.reduce((a,b)=>a+b*b,0)/n),wape:100*errors.reduce((a,b)=>a+b,0)/(actual.reduce((a,b)=>a+b,0)||1)};
}
export function demandForecast(months,days=30,model='seasonal'){
 const units=months.map(m=>({name:m.name,value:m.units||0})),f=forecast(units,Math.ceil(days/28)+1,model);
 if(!units.length)return {...f,history:units};
 let d=new Date(units.at(-1).name+'-01T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);let points=[];
 for(let i=0;i<days;i++){let m=d.toISOString().slice(0,7),p=f.points.find(x=>x.name===m),daysInMonth=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();points.push({name:d.toISOString().slice(0,10),value:(p?.value||0)/daysInMonth});d.setUTCDate(d.getUTCDate()+1);}
 return {...f,monthly:f.points,points,history:units};
}
