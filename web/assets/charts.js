export const money=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0}).format(Number(v)||0);
export const num=v=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Number(v)||0);
export const compact=v=>Math.abs(v)>=1e6?'R$ '+(v/1e6).toFixed(1).replace('.',',')+' mi':Math.abs(v)>=1000?'R$ '+(v/1000).toFixed(0)+' mil':money(v);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const month=m=>{if(/^\d{4}-\d{2}-\d{2}$/.test(m))return m.slice(8)+'/'+m.slice(5,7);let d=new Date(m+'-01T12:00:00Z');return Number.isNaN(d.getTime())?m:new Intl.DateTimeFormat('pt-BR',{month:'short',timeZone:'UTC'}).format(d).replace('.','')};
export const palette=['#C93626','#7251B5','#CDBBFF','#F35A3D','#9778d0','#e5aa89'];
export function lineChart(values,extra=[],unit='money'){
 const rows=[...values,...extra];if(!rows.length)return '<div class="empty">Sem dados para o período.</div>';
 const mobile=window.innerWidth<=520,W=mobile?390:660,H=mobile?215:245,L=mobile?44:64,R=14,T=12,B=34,iw=W-L-R,ih=H-T-B,max=Math.max(1,...rows.map(x=>x.value))*1.12;
 const x=i=>L+iw*i/Math.max(1,rows.length-1),y=v=>T+ih-ih*v/max;
 const pts=rows.map((r,i)=>[x(i),y(r.value)]),path=p=>p.map(([a,b],i)=>`${i?'L':'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(' ');
 const main=path(pts.slice(0,values.length)),forecast=extra.length?path(pts.slice(Math.max(0,values.length-1))):'';
 let grid='';for(let j=0;j<=4;j++){let v=max*j/4,yy=y(v);grid+=`<line class="gridline" x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}"/><text class="axis" x="${L-8}" y="${yy+4}" text-anchor="end">${unit==='percent'?num(v)+'%':v>=1e6?(v/1e6).toFixed(1)+'M':v>=1000?(v/1000).toFixed(0)+'k':num(v)}</text>`;}
 const labels=rows.map((r,i)=>i%Math.max(1,Math.ceil(rows.length/(mobile?5:8)))===0||i===rows.length-1?`<text class="axis" x="${x(i)}" y="${H-9}" text-anchor="middle">${esc(month(r.name))}</text>`:'').join('');
 const dots=rows.map((r,i)=>`<circle cx="${x(i)}" cy="${y(r.value)}" r="10" fill="transparent" data-point="${i}" data-tip="${esc(r.name+' · '+(unit==='units'?num(r.value)+' un.':unit==='percent'?num(r.value)+'%':money(r.value)))}" tabindex="0" role="button" aria-label="${esc(r.name+' '+money(r.value))}"/><circle cx="${x(i)}" cy="${y(r.value)}" r="3.2" fill="${i<values.length?'#C93626':'#7251B5'}" pointer-events="none"/>`).join('');
 return `<div class="chart line-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução do indicador"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#F35A3D" stop-opacity=".23"/><stop offset="1" stop-color="#F35A3D" stop-opacity=".015"/></linearGradient></defs>${grid}<path d="${main} L${x(values.length-1)} ${y(0)} L${x(0)} ${y(0)} Z" fill="url(#area)"/><path d="${main}" fill="none" stroke="#C93626" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="${forecast}" fill="none" stroke="#7251B5" stroke-width="3" stroke-dasharray="5 5"/>${labels}${dots}</svg><div class="chart-tip"></div></div>`;
}
export function spark(values,color='#7251b5'){
 if(values.length<2)return '';let max=Math.max(...values,1),min=Math.min(...values),d=max-min||1;let p=values.map((v,i)=>`${i*100/(values.length-1)},${25-(v-min)*21/d}`).join(' ');
 return `<svg class="mini-spark" viewBox="0 0 100 29" preserveAspectRatio="none" aria-hidden="true"><polyline points="${p}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
}
export function donut(items,center='Canais'){
 let a=items.filter(i=>i.value>0),total=a.reduce((s,i)=>s+i.value,0),n=0;
 let stops=a.map((v,i)=>{let start=n;n+=100*v.value/(total||1);return `${palette[i%palette.length]} ${start}% ${n}%`}).join(',');
 return `<div class="donut-wrap"><div class="donut" style="background:${total?'conic-gradient('+stops+')':'#eee'}"><div class="donut-center"><b>${a.length}</b><small>${esc(center)}</small></div></div></div><div class="legend-list">${a.map((v,i)=>`<button class="legend-row" data-action="detail" data-name="${esc(v.name)}" data-value="${v.value}"><span class="legend"><i class="swatch" style="background:${palette[i%palette.length]}"></i>${esc(v.name)}</span><b>${num(100*v.value/(total||1))}%</b></button>`).join('')}</div>`;
}
export function bars(items,kind='detail',limit=6){
 let a=items.slice(0,limit),max=Math.max(1,...a.map(i=>i.value));
 return a.map((v,i)=>`<button class="bar-row" data-action="${kind}" data-name="${esc(v.name)}" data-value="${v.value}" data-index="${i}"><span class="bar-label"><span>${esc(v.name)}</span><b>${money(v.value)}</b></span><span class="bar-track"><span class="bar-fill" style="display:block;width:${100*v.value/max}%"></span></span></button>`).join('')||'<div class="empty">Sem dados.</div>';
}
