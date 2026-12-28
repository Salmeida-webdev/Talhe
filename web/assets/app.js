import {applications,planning,questions,bindLanding,investigation,directory} from './landing-content.js';
import {icon} from './icons.js';
import {tenants,roles,regions,metrics,metricNames,forecast,demandForecast} from './engine.js';
import {money,num,compact,esc,month,palette,lineChart,spark,donut,bars} from './charts.js';
import {download,parseCSV,readXlsx,xlsx,csv,pdfReport} from './io.js';
const API=import.meta.env?.VITE_API_URL||'https://talhe-inteligencia-api.treinador-jhonysmariani-941.workers.dev';
const root=document.querySelector('#root'),overlay=document.querySelector('#overlay');
const roleCodes=['owner','admin','director','analyst','engineer','commercial','regional','stock','viewer'];
const pages={
 overview:['Visão executiva','grid','Indicadores consolidados para decisões comerciais.'],
 commercial:['Inteligência comercial','chart','Explore vendas, produtos, filiais e canais.'],
 customers:['Clientes e recompra','users','Segmentação, frequência e comportamento de compra.'],
 stock:['Inteligência de estoque','box','Cobertura, giro e oportunidades de reposição.'],
 forecast:['Previsão de demanda','forecast','Compare modelos e acompanhe a demanda projetada.'],
 dashboards:['Construtor de painéis','layers','Crie e organize visualizações personalizadas.'],
 copilot:['Copiloto de BI','spark','Consulte indicadores em linguagem natural.'],
 scenarios:['Simulador de cenários','sliders','Avalie hipóteses comerciais e compare resultados.'],
 sources:['Central de fontes','database','Importe dados e acompanhe suas sincronizações.'],
 quality:['Qualidade dos dados','shield','Valide registros e acompanhe inconsistências.'],
 engineering:['Engenharia de dados','branch','Modelos, transformações e linhagem analítica.'],
 catalog:['Catálogo de métricas','layers','Definições e fórmulas dos indicadores.'],
 alerts:['Central de alertas','bell','Acompanhe desvios e ações recomendadas.'],
 reports:['Relatórios','file','Exporte resultados com os filtros atuais.'],
 portals:['Portais incorporados','link','Compartilhe painéis com acesso temporário.']
};
const groups=[['Análises',['overview','commercial','customers','stock','forecast']],['Estúdio',['dashboards','copilot','scenarios']],['Dados',['sources','quality','engineering','catalog']],['Operação',['alerts','reports','portals']]];
const state={session:null,page:'overview',filter:{from:'2026-01-01',to:'2026-12-31',branch:0},data:null,ready:false,health:null,menu:false,modal:null,lists:{},model:'seasonal',horizon:30,scenario:{price:0,volume:0,cost:0,returns:0,campaign:0},widgets:[],builderName:'Meu painel',builderId:null,answers:[],lastFocus:null,loading:false};
const mem=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('talhe:'+key))??fallback}catch{return fallback}};
const save=(key,val)=>localStorage.setItem('talhe:'+key,JSON.stringify(val));
const sk=()=>String(state.session?.tenant||1);
const role=()=>state.session?.role||'viewer';
const canEdit=()=>['owner','admin','analyst','engineer'].includes(role());
const isRegional=()=>role()==='regional';
const branches=()=>regions.map((r,i)=>({id:1+((state.session?.tenant||1)-1)*5+i,name:'Unidade '+(i+1)+' · '+r}));
const branchName=id=>branches().find(b=>b.id===Number(id))?.name||String(id);
const brand=(light=false)=>`<span class="brand"><img src="./assets/talhe-logo${light?'-light':''}.png" alt="Talhe" width="330" height="78"></span>`;
const btn=(text,action,cls='outline',ico='',attrs='')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${attrs}>${ico?icon(ico):''}${text}</button>`;
const tileIcon=n=>`<span class="tile-icon"><img src="./assets/icons/${n}.png" alt=""></span>`;
const toast=t=>{let el=document.querySelector('#toast');el.textContent=t;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',3800)};
async function api(path,method='GET',body,token=state.session?.token){
 let res;try{res=await fetch(API+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(path==='/session'?8000:12000)})}catch{throw Object.assign(Error('API indisponível'),{offline:true})}
 let j;try{j=await res.json()}catch{throw Error('Resposta inválida da API')}
 if(!res.ok)throw Object.assign(Error(j.error||'Falha na API'),{code:j.code,status:res.status});return j;
}
function modal(title,body,desc='',wide=false){
 state.lastFocus=document.activeElement;state.modal=title;
 overlay.innerHTML=`<div class="modal-back" data-backdrop><section class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><div><h2>${esc(title)}</h2>${desc?`<p>${esc(desc)}</p>`:''}</div><button class="iconbtn" data-action="close" aria-label="Fechar">${icon('close')}</button></div>${body}</section></div>`;
 document.body.style.overflow='hidden';setTimeout(()=>overlay.querySelector('input:not([type="hidden"]),select,textarea,button:not([data-action="close"])')?.focus(),40);
}
function close(){overlay.innerHTML='';state.modal=null;document.body.style.overflow='';state.lastFocus?.focus?.()}
function formSelect(name,label,options,value){return `<label>${label}<select name="${name}">${options.map(([v,l])=>`<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select></label>`}
const roleDetails=[
 'Visão da plataforma e gestão do ambiente.','Configuração e gestão do espaço empresarial.',
 'Indicadores estratégicos e resultados consolidados.','Exploração de métricas e criação de painéis.',
 'Fontes, modelos e qualidade dos dados.','Vendas, canais e desempenho comercial.',
 'Resultados da unidade regional.','Saldos, giro e reposição de produtos.','Consulta aos indicadores disponíveis.'
];
function previewChart(){
 return `<svg viewBox="0 0 380 116" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30H380M0 65H380M0 100H380" stroke="#e8e1df" stroke-dasharray="3 4" fill="none"/><path d="M0 94L34 80 68 87 104 62 139 69 174 49 207 56 243 35 277 44 313 22 347 29 380 7V116H0Z" fill="#cdbbff" opacity=".48"/><path d="M0 94L34 80 68 87 104 62 139 69 174 49 207 56 243 35 277 44 313 22 347 29 380 7" stroke="#c93626" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>`;
}
function landing(){
 root.innerHTML=`<header class="landing-head"><a href="#home" aria-label="Talhe início">${brand()}</a><nav class="landing-nav" aria-label="Navegação da página"><div class="landing-links"><a href="#solucao">Solução</a><a href="#aplicacoes">Aplicações</a><a href="#modulos">Módulos</a><a href="#segmentos">Segmentos</a><a href="#perguntas">Dúvidas</a></div>${btn('Acessar plataforma','login','primary','arrow')}</nav></header>
 <main class="marketing"><section class="hero hero-v2"><div class="hero-copy"><div class="eyebrow"><span class="red-rule"></span> Inteligência comercial</div><h1>Dados claros.<br><span>Decisões precisas.</span></h1><p>Uma plataforma de inteligência comercial para conectar vendas, clientes e estoque em uma visão integrada do negócio.</p><div class="hero-actions">${btn('Explorar plataforma','login','primary','arrow')}${btn('Conhecer a solução','scroll','outline','')}</div><div class="hero-meta"><span>Vendas</span><i></i><span>Demanda</span><i></i><span>Estoque</span></div></div>
 <div class="hero-stage"><div class="stage-photo"><img src="./assets/warehouse.webp" alt="Centro de distribuição com corredores de mercadorias" fetchpriority="high" width="1100" height="730"></div>
 <div class="stage-dashboard"><div class="stage-top"><span>VISÃO EXECUTIVA</span><span class="stage-dot"></span></div><div class="stage-value">Receita líquida <strong>R$ 2,48 mi</strong></div><div class="stage-chart">${previewChart()}</div><div class="stage-months"><span>JAN</span><span>JUN</span><span>DEZ</span></div></div></div></section>
 <section id="solucao" class="landing-section solution-section"><div class="section-title"><div><div class="eyebrow">01 / Plataforma</div><h2>Da operação à decisão.</h2><p>Explore os dados em diferentes níveis e transforme sinais comerciais em ações.</p></div></div>
 <div class="feature-grid">
 ${[['analyst','Análise comercial','Receita, margem e desempenho por filial em painéis interativos.','01'],['inventory','Estoque e demanda','Acompanhe saldos e compare projeções para planejar a reposição.','02'],['data-room','Dados conectados','Organize fontes, valide registros e acompanhe a linhagem dos dados.','03']].map(([img,t,d,n])=>`<article class="feature-card"><div class="feature-photo"><img loading="lazy" decoding="async" src="./assets/${img}.webp" alt="" width="1100" height="733"><span>${n}</span></div><div class="feature-copy"><h3>${t}</h3><p>${d}</p></div></article>`).join('')}</div></section>
 ${applications()}
 ${investigation()}
 <section id="segmentos" class="segment-section"><div class="landing-section"><div class="section-title"><div><div class="eyebrow">02 / Segmentos</div><h2>Contextos comerciais distintos.</h2><p>Selecione uma operação para explorar seus indicadores e perfis de acesso.</p></div></div>
 <div class="industry-grid">${[['fashion','Maison Varejo','Moda e varejo','1'],['electronics','Nexo Distribuição','Distribuição de eletrônicos','2'],['market','Verde Mercado','Supermercados','3']].map(([img,t,d,n])=>`<button class="industry" data-action="tenant-login" data-tenant="${n}"><img loading="lazy" decoding="async" src="./assets/${img}.webp" alt="" width="700" height="440"><div><span class="industry-index">0${n} / OPERAÇÃO</span><h3>${t}</h3><p>${d}</p><span class="industry-arrow" aria-hidden="true">${icon('arrow',20)}</span></div></button>`).join('')}</div></div></section>
 <section id="recursos" class="landing-section resource-section"><div class="section-title"><div><div class="eyebrow">03 / Recursos</div><h2>Um fluxo de trabalho completo.</h2></div></div><div class="workflow-grid">
 ${[['Conecte','Importe arquivos, valide os registros e acompanhe as fontes.'],['Analise','Filtre períodos e filiais, investigue métricas e compare resultados.'],['Planeje','Simule cenários e avalie a demanda projetada.'],['Compartilhe','Exporte relatórios e configure acessos de leitura.']].map(([t,d],i)=>`<article><span class="step-number">0${i+1}</span><h3>${t}</h3><p>${d}</p></article>`).join('')}</div></section>
 ${directory()}
 ${planning()}
 ${questions()}
 <section id="acesso" class="landing-bottom"><div><div class="eyebrow">Workspace Talhe</div><h2>Escolha seu perfil de acesso.</h2><p>Entre no ambiente da empresa e explore as ferramentas de cada função.</p></div>${btn('Selecionar perfil','login','primary','arrow')}</section></main>${footer()}`;
 bindLanding(root);
}
function footer(){return `<footer class="footer"><span>Desenvolvido por LMX Soluções Digitais/Segundo Almeida</span><small>DEMO · Dados demonstrativos ${state.session&&!state.ready?' · Consulta pendente ou indisponível':''}</small>${state.session?btn('Status dos dados','status','subtle'):''}</footer>`}
const demoEmail=(tenant,role)=>role+'@'+(['maison','nexo','verde'][Number(tenant)-1])+'.talhe.demo';
function loginModal(tenant=1,selectedRole='admin',targetPage=''){
 modal('Acessar o Talhe',`<form class="form login-form" id="login-form"><input type="hidden" name="targetPage" value="${esc(targetPage)}">${formSelect('tenant','Empresa',tenants.map((t,i)=>[i+1,t]),tenant)}
 <fieldset class="role-field"><legend>Perfil de acesso</legend><div class="role-grid">${roles.map((r,i)=>`<label class="role-option"><input type="radio" name="role" value="${roleCodes[i]}" ${roleCodes[i]===selectedRole?'checked':''} required><span class="role-body"><span class="role-index">0${i+1}</span><strong>${esc(r)}</strong><small>${esc(roleDetails[i])}</small></span></label>`).join('')}</div></fieldset>
 <label>Login<input name="email" type="email" value="${esc(demoEmail(tenant,selectedRole))}" required autocomplete="username"></label>
 <label>Senha<input name="password" type="password" value="" required autocomplete="current-password"></label><p class="form-error" role="alert" hidden></p>
 <button class="btn primary login-submit" type="submit" disabled>Entrar no painel ${icon('arrow')}</button></form>`,'Selecione a empresa e a função para abrir o painel.',true);
 void fillDemoCredentials();
}
let demoRequest=0;
async function fillDemoCredentials(){
 let f=document.querySelector('#login-form');if(!f)return;
 let r=f.querySelector('[name=role]:checked')?.value,t=Number(f.elements.tenant.value);
 if(!r||!t)return;
 let request=++demoRequest,submit=f.querySelector('[type=submit]'),error=f.querySelector('.form-error');
 f.elements.email.value=demoEmail(t,r);f.elements.password.value='';submit.disabled=true;error.hidden=true;
 try{
  let credentials=await api('/demo/access','POST',{tenant:t,role:r},null);
  if(request!==demoRequest||!f.isConnected)return;
  f.elements.email.value=credentials.email;f.elements.password.value=credentials.password;submit.disabled=false;
 }catch(e){if(request===demoRequest&&f.isConnected){error.textContent='Não foi possível preparar o acesso. Reabra a seleção de perfil para tentar novamente.';error.hidden=false;}}
}
function sidebar(){
 return `<div class="drawer-shade" data-action="menu-close"></div><aside class="sidebar" aria-label="Navegação principal"><div class="side-brand"><div>${brand(true)}<small>Inteligência comercial</small></div><button class="iconbtn sidebar-close" data-action="menu-close" aria-label="Fechar menu">${icon('close')}</button></div>
 <div class="workspace"><span class="initial">${tenants[state.session.tenant-1][0]}</span><div><strong>${esc(tenants[state.session.tenant-1])}</strong><small>${esc(roles[roleCodes.indexOf(role())])}</small></div></div>
 <nav class="side-nav">${groups.map(([label,keys])=>`<div class="nav-group">${label}</div>${keys.map(k=>`<button class="nav-item ${state.page===k?'active':''}" data-action="navigate" data-page="${k}" ${state.page===k?'aria-current="page"':''}><img src="./assets/icons/${pages[k][1]}.png" alt="">${pages[k][0]}</button>`).join('')}`).join('')}</nav>
 <div class="side-foot"><button class="nav-item" data-action="logout"><img src="./assets/icons/logout.png" alt="">Sair da sessão</button></div></aside>`;
}
function selectWrap(name,ico,options,value){return `<label class="selectwrap">${icon(ico,17)}<span class="screen-reader">${name==='period'?'Período':'Filial'}</span><select data-filter="${name}">${options.map(([v,t])=>`<option value="${esc(v)}" ${String(value)===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select><span class="down">${icon('chevron',14)}</span></label>`}
function filters(){
 let period=state.filter.from==='2025-01-01'?'24':state.filter.from==='2026-07-01'?'6':state.filter.from==='2026-01-01'?'12':'custom';
 return `<div class="filters">${selectWrap('period','calendar',[['12','Ano de 2026'],['6','2º semestre de 2026'],['24','2025–2026'],...(period==='custom'?[['custom','Período selecionado']]:[]),['dates','Personalizar período']],period)}${selectWrap('branch','branch',[[0,'Todas as filiais'],...branches().map(b=>[b.id,b.name])],state.filter.branch)}</div>`;
}
function head(){
 let [title,,desc]=pages[state.page];return `<div class="page-head"><div><div class="eyebrow">Workspace Talhe</div><h1>${title}</h1><p>${desc}</p></div>${filters()}</div>`;
}
function kpis(){
 const k=state.data.kpis,arr=[['Receita líquida',compact(k.revenue),'revenue','Após devoluções'],['Lucro bruto',compact(k.profit),'profit','Receita menos custo'],['Pedidos',num(k.orders),'orders','Pedidos no período'],['Margem bruta',num(k.margin)+'%','margin','Lucro sobre receita']];
 return `<div class="kpi-grid">${arr.map(([label,val,key,caption],i)=>`<button class="kpi" data-action="metric" data-metric="${key}"><span class="kpi-top">${label}<span class="kpi-icon">0${i+1}</span></span><div class="kpi-value">${val}</div>${spark(state.data.months.map(m=>Number(m[key]??(key==='revenue'?m.value:0))),['#ffe4db','#cdbbff','#7251b5','#c93626'][i])}<div class="kpi-foot">${caption}</div></button>`).join('')}</div>`;
}
function card(title,desc,body,action=''){return `<section class="card"><div class="card-head"><div><h2>${title}</h2><p>${desc}</p></div>${action}</div>${body}</section>`}
function overview(){
 const d=state.data;return kpis()+`<div class="chart-grid">${card('Evolução da receita','Receita líquida por mês',lineChart(d.months),btn('Exportar','export','outline','download'))}${card('Canais de venda','Participação na receita',donut(d.channels,'canais'))}</div>
 <div class="lower-grid">${card('Desempenho por filial','Selecione uma unidade para filtrar',bars(d.branches.map(b=>({...b,name:branchName(b.name)})),'branch'))}${card('Categorias em destaque','Receita por categoria',bars(d.categories))}</div>
 ${card('Leituras do período','Indicadores calculados sobre os dados disponíveis',`<div class="insight-strip">${[['target','Ticket médio',money(d.kpis.ticket)],['users','Clientes com recompra',num(d.customers.repeat)],['box','Unidades em estoque',num(d.kpis.stock)]].map(([i,t,v])=>`<button class="insight" style="text-align:left;color:inherit;cursor:pointer" data-action="metric" data-metric="${i==='box'?'stock':i==='users'?'orders':'ticket'}">${tileIcon(i)}<b style="margin-top:10px">${v}</b><small>${t}</small></button>`).join('')}</div>`)}`;
}
function commercial(){let d=state.data;return kpis()+`<div class="lower-grid">${card('Produtos em destaque','Receita por produto',bars(d.products,'detail',10))}${card('Vendedores','Ranking por receita',bars(d.sellers.map(s=>({...s,name:'Consultor '+String(s.name).padStart(3,'0')})),'detail',10))}</div><div class="lower-grid">${card('Filiais','Selecione uma unidade',bars(d.branches.map(b=>({...b,name:branchName(b.name)})),'branch'))}${card('Canais','Participação na receita',donut(d.channels))}</div>`;}
function customers(){let d=state.data.customers;return `<div class="lower-grid">${card('Segmentos de clientes','Classificação por recência e frequência',donut(d.segments,'segmentos'))}${card('Recompra','Clientes com mais de um pedido',`<div class="kpi-value">${num(d.total?100*d.repeat/d.total:0)}%</div><div class="progress"><span style="width:${d.total?100*d.repeat/d.total:0}%"></span></div><p class="desc">${num(d.repeat)} de ${num(d.total)} clientes no período.</p>`)}</div>${card('Coortes de aquisição','Clientes pela primeira compra no período',`<div class="cohort">${d.cohorts.map((c,i)=>`<div style="background:rgba(114,81,181,${.12+.6*c.value/Math.max(1,...d.cohorts.map(x=>x.value))});color:#241c2b"><b>${esc(c.name)}</b><br>${num(c.value)}</div>`).join('')}</div>`)}`;}
function stock(){let d=state.data;return `<div class="lower-grid">${card('Estoque disponível','Posição consolidada',`<div class="kpi-value">${num(d.kpis.stock)} un.</div><p class="desc">Saldo das filiais no recorte selecionado.</p>`)}${card('Atenção à reposição','Itens com menor saldo',`<div class="kpi-value">${num(d.stock.filter(s=>s.qty<20).length)}</div><p class="desc">Entre os 30 menores saldos exibidos.</p>`)}</div>${card('Itens críticos','Selecione para simular uma reposição',`<div class="cards3">${d.stock.slice(0,15).map(s=>`<article class="tile"><div class="tag ${s.qty<20?'red':''}">${esc(s.category)}</div><h3>${esc(s.name)}</h3><p>${esc(branchName(s.branch))}</p><div class="kpi-value">${num(s.qty)} un.</div>${btn('Simular reposição','replenish','outline','box',`data-name="${esc(s.name)}" data-qty="${s.qty}"`)}</article>`).join('')}</div>`)}`;}
function forecastPage(){
 let f=demandForecast(state.data.months,state.horizon,state.model),models=[['seasonal','Sazonal simples'],['mean','Média móvel'],['weighted','Média ponderada'],['smooth','Suavização exponencial'],['trend','Regressão linear']];
 return `<section class="card" style="margin-bottom:16px"><div class="form-grid form">${formSelect('model','Modelo estatístico',models,state.model)}${formSelect('horizon','Horizonte',[['7','7 dias'],['15','15 dias'],['30','30 dias'],['60','60 dias'],['90','90 dias']],state.horizon)}</div></section>
 ${card('Demanda projetada','Unidades por mês. A projeção diária distribui a estimativa mensal.',lineChart(f.history,f.monthly.slice(0,Math.ceil(state.horizon/28)),'units'))}
 <div class="lower-grid" style="margin-top:16px">${card('Avaliação retrospectiva','Últimos três meses reservados para avaliação',`<div class="insight-strip"><div class="insight"><small>MAE</small><b>${num(f.mae)} un.</b></div><div class="insight"><small>RMSE</small><b>${num(f.rmse)} un.</b></div><div class="insight"><small>WAPE</small><b>${num(f.wape)}%</b></div></div>`)}${card('Comparação de modelos','Erro absoluto médio em unidades',bars(models.map(([id,name])=>({name,value:forecast(f.history,1,id).mae})).sort((a,b)=>a.value-b.value),'detail',5))}</div>`;
}
function renderPage(){
 const fn={overview,commercial,customers,stock,forecast:forecastPage,dashboards:dashboardPage,copilot:copilotPage,scenarios:scenarioPage,sources:sourcesPage,quality:qualityPage,engineering:engineeringPage,catalog:catalogPage,alerts:alertsPage,reports:reportsPage,portals:portalsPage}[state.page];
 return fn?fn():'';
}
function shell(){
 if(!state.session){landing();return}
 if(!state.data)return;
 root.innerHTML=`<div class="shell ${state.menu?'menu-open':''}">${sidebar()}<main class="main"><header class="topbar"><div class="crumb"><button class="iconbtn mobile-menu" data-action="menu-open" aria-label="Abrir menu">${icon('menu')}</button><span>Workspace</span>${icon('chevron',13)}<b>${pages[state.page][0]}</b></div><div class="top-actions"><button class="data-status ${state.ready?'connected':'pending'}" data-action="status">${state.ready?'D1 conectado':'Consultando D1'}</button><button class="iconbtn" data-action="navigate" data-page="alerts" aria-label="Alertas">${icon('bell')}</button><button class="avatar" data-action="profile" aria-label="Perfil de acesso">${esc(roles[roleCodes.indexOf(role())]?.[0]||'T')}</button></div></header>
 <div class="content">${head()}${!state.ready?`<div class="module-feature" role="status"><div><b>${state.dataError?'Não foi possível consultar os dados.':'Consultando indicadores no D1…'}</b></div>${state.dataError?'<button class="btn outline" data-action="retry-data">Tentar novamente</button>':''}</div>`:''}${state.ready?renderPage():''}</div>${footer()}</main></div>`;
 bindCharts();decorateWorkspace();
}
function tileVisual(tile,index){
 const title=tile.querySelector('h3')?.textContent||'', d=state.data;
 const metricsByTitle={'Receita líquida':'revenue','Lucro bruto':'profit','Pedidos':'orders','Ticket médio':'ticket','Margem bruta':'margin','Unidades':'units','Devoluções':'returns','Estoque':'stock','Recompra':'repeat','Executivo':'revenue','Comercial':'profit','Previsão':'units'};
 const key=metricsByTitle[title]||'revenue';
 const colors=[['#c93626','#fff0ea'],['#7251b5','#f0eaff'],['#241c2b','#e9e0ff'],['#c93626','#fbe8de']];
 const [color,bg]=colors[index%colors.length];
 let meta='Evolução mensal',value='',visual='';
 const qty=tile.querySelector('.kpi-value');
 if(state.page==='stock'&&qty){
  const amount=Number((qty.textContent.match(/[\d.]+/)||['0'])[0].replace(/\./g,''));
  meta='Saldo por item';value=num(amount)+' un.';
  visual=`<div class="visual-meter"><i style="width:${Math.min(100,amount/160*100)}%;background:${color}"></i></div>`;
 }else if(state.page==='engineering'||state.page==='quality'||state.page==='sources'){
  const codes=state.page==='engineering'?['STAGING','FATO · PEDIDOS','FATO · ITENS','MÉTRICA']:state.page==='quality'?['NOT NULL','AAAA-MM-DD','VALOR ≥ 0']:['ORIGEM · SQL','ORIGEM · CSV','ORIGEM · JSON'];
  meta=state.page==='engineering'?'Modelo de dados':state.page==='quality'?'Regra de validação':'Conexão';
  value=codes[index%codes.length];visual='<div class="code-lines"><i></i><i></i><i></i></div>';
 }else{
  let vals=d.months.map(m=>Number(m[key]??(key==='revenue'?m.value:0)));
  if(key==='stock'){meta='Saldo atual';value=num(d.kpis.stock)+' un.';visual='<div class="visual-meter"><i style="width:75%"></i></div>';}
  else if(key==='repeat'){meta='Clientes recorrentes';value=num(d.customers.repeat);visual=spark(d.customers.cohorts.map(c=>c.value),color);}
  else{value=key==='margin'?num(d.kpis.margin)+'%':['orders','units','returns'].includes(key)?num(d.kpis[key]):compact(d.kpis[key]);visual=spark(vals,color);}
 }
 return `<div class="tile-visual" style="--visual-bg:${bg};--visual-color:${color}"><div class="visual-meta"><span>${esc(meta)}</span><span>0${index+1}</span></div><div class="visual-value">${esc(value)}</div>${visual}</div>`;
}
const productPhotos=new Map();
function stockPhotos(){
 const used=new Set();
 root.querySelectorAll('.tile').forEach(tile=>{
  const qty=tile.querySelector('.kpi-value'),button=tile.querySelector('[data-action="replenish"]');
  if(!qty||!button)return;
  const name=button.dataset.name,hash=[...name].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);
  let photo=productPhotos.get(name)??hash%16;
  if(used.has(photo)){for(let i=0;i<16;i++){if(!used.has(i)){photo=i;break;}}}
  used.add(photo);productPhotos.set(name,photo);
  tile.insertAdjacentHTML('afterbegin',`<img class="tile-photo" src="./assets/products/product-${String(photo).padStart(2,'0')}.webp" alt="" loading="lazy" decoding="async" width="384" height="256">`);
  const amount=Number(button.dataset.qty)||0;
  qty.insertAdjacentHTML('afterend',`<div class="stock-meter" aria-hidden="true"><i style="width:${Math.min(100,amount/160*100)}%"></i></div>`);
 });
}
function decorateWorkspace(){
 const feature={
  stock:['inventory','Operação de estoque','Acompanhe saldos e investigue itens que precisam de reposição.'],
  sources:['data-room','Conexões de dados','Gerencie fontes e acompanhe a entrada de registros.'],
  engineering:['data-room','Modelagem analítica','Consulte a estrutura e a origem dos modelos de dados.'],
  quality:['analyst','Validação dos registros','Acompanhe as regras aplicadas aos lotes de dados.']
 }[state.page];
 const content=root.querySelector('.content');
 if(feature&&content){const [img,t,d]=feature;content.querySelector('.page-head')?.insertAdjacentHTML('afterend',`<section class="module-feature"><div><div class="eyebrow">Workspace Talhe</div><h2>${t}</h2><p>${d}</p></div><img src="./assets/${img}.webp" alt="" loading="lazy" width="550" height="240"></section>`);}
 if(state.page==='stock')stockPhotos();
 else root.querySelectorAll('.tile').forEach((tile,i)=>{tile.querySelector('.tile-icon')?.remove();tile.insertAdjacentHTML('afterbegin',tileVisual(tile,i));});
 root.querySelectorAll('.insight .tile-icon').forEach(el=>el.remove());
}
function bindCharts(){
 document.querySelectorAll('[data-tip]').forEach(el=>{const show=()=>{let chart=el.closest('.chart'),tip=chart.querySelector('.chart-tip'),r=el.getBoundingClientRect(),cr=chart.getBoundingClientRect();tip.textContent=el.dataset.tip;tip.style.display='block';tip.style.left=Math.max(0,Math.min(cr.width-tip.offsetWidth,r.left-cr.left-20))+'px';tip.style.top=Math.max(0,r.top-cr.top-33)+'px'};const hide=()=>el.closest('.chart').querySelector('.chart-tip').style.display='none';el.addEventListener('pointerenter',show);el.addEventListener('pointerleave',hide);el.addEventListener('focus',show);el.addEventListener('blur',hide);el.addEventListener('click',()=>{let m=[...state.data.months,...(state.page==='forecast'?(demandForecast(state.data.months,state.horizon,state.model).monthly||[]).slice(0,Math.ceil(state.horizon/28)):[])][Number(el.dataset.point)];if(m)modal('Detalhe mensal',`<div class="kpi-value">${money(m.value)}</div><p class="muted">${esc(m.name)} · Receita líquida</p>`)});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}})});
}
const defaultLists=()=>({dashboards:[{id:'default',name:'Visão executiva',config:JSON.stringify([{metric:'revenue',chart:'line',size:'full'},{metric:'margin',chart:'card',size:'half'}])}],sources:[{id:'demo',name:'Vendas de referência',kind:'SQL',active:1,frequency:0,mapping:'{}'}],scenarios:[],runs:[],shares:[],audit:[]});
let dataRequest=0, listRequest=0;
const emptyData=()=>({kpis:{revenue:0,profit:0,orders:0,ticket:0,margin:0,units:0,returns:0,stock:0},months:[],categories:[],branches:[],sellers:[],channels:[],products:[],customers:{total:0,repeat:0,segments:[],cohorts:[]},stock:[],rowCount:0});
async function loadData(fresh=false){
 const session=state.session;if(!session)return;
 if(isRegional())state.filter.branch=branches()[0].id;
 const request=++dataRequest;
 state.data=emptyData();state.ready=false;state.dataError=false;
 shell();
 const query=new URLSearchParams(state.filter);if(fresh)query.set('fresh','1');if(!state.filter.branch)query.delete('branch');
 try{
  if(!session.token)return;
  const r=await api('/data?'+query,'GET',null,session.token);
  if(request!==dataRequest||state.session!==session)return;
  state.ready=!!r.ready;if(r.ready&&r.data)state.data=r.data;
 }catch(e){
  if(request!==dataRequest||state.session!==session)return;
  if(e.status===401||e.status===403){logout();toast('Sua sessão expirou. Entre novamente.');return;}
  state.ready=false;state.dataError=true;
 }
 if(request===dataRequest&&state.session===session&&!state.modal&&!state.menu)shell();
}
async function loadLists(){
 const session=state.session;if(!session)return;
 const request=++listRequest,defaults=defaultLists();
 if(session.share){state.lists=defaults;return;}
 let lists={};try{if(session.token)lists=(await api('/workspace','GET',null,session.token)).lists||{}}catch{}
 if(request!==listRequest||state.session!==session)return;
 for(let group of Object.keys(defaults)){
  const local=mem(String(session.tenant)+':'+group,null),remote=lists[group];
  state.lists[group]=local??(remote?.length?remote:defaults[group]);
 }
}
function beginWorkspace(){
 state.lists=defaultLists();
 void loadData();
 void loadLists().then(()=>{if(state.session&&!state.modal&&!state.menu&&!['overview','commercial','customers','stock','forecast'].includes(state.page))shell()});
}
async function mutate(group,method,body,id){
 if(!canEdit())throw Error('Seu perfil tem acesso somente leitura.');
 try{
 if(!state.session.token)throw Object.assign(Error('API indisponível'),{offline:true});
 if(mem(sk()+':outbox',[]).length)throw Object.assign(Error('Fila local'),{offline:true});
 let r=await api('/'+group+(id?'/'+encodeURIComponent(id):''),method,body);save(sk()+':'+group,null);return r;
 }catch(e){
 if(e.code!=='D1_QUOTA'&&!e.offline)throw e;
 let list=[...(state.lists[group]||[])],rid=id||'local-'+crypto.randomUUID();
 if(method==='DELETE')list=list.filter(x=>x.id!==rid);else {let item={...body,id:rid,local:true};let i=list.findIndex(x=>x.id===rid);if(i>=0)list[i]=item;else list.push(item);}
 let queue=mem(sk()+':outbox',[]);queue.push({group,method,body,id:rid});save(sk()+':outbox',queue);
 save(sk()+':'+group,list);state.lists[group]=list;toast('Rascunho salvo neste navegador.');return {id:rid,local:true};
 }
}
const defaultWidgets=()=>[{metric:'revenue',chart:'line',size:'full'},{metric:'margin',chart:'card',size:'half'}];
const parseConfig=s=>{try{return typeof s==='string'?JSON.parse(s):s}catch{return null}};
function widgetBody(w){
 const d=state.data,k=d.kpis,m=w.metric||'revenue',count=['orders','units','returns','stock'].includes(m),fmt=v=>m==='margin'?num(v)+'%':count?num(v)+' un.':money(v);
 if(w.chart==='card'||m==='stock')return `<div class="kpi-value">${fmt(k[m])}</div>`;
 const monthly=d.months.map(x=>({name:x.name,value:Number(x[m]??(m==='revenue'?x.value:0))}));
 const dimension=w.dimension||'months',series=m==='revenue'&&['categories','branches','channels'].includes(dimension)?d[dimension]:monthly;
 const names=series.map(x=>({...x,name:dimension==='branches'&&m==='revenue'?branchName(x.name):x.name}));
 if(w.chart==='donut'||w.chart==='gauge')return donut(names,w.chart==='gauge'?'participação':'grupos');
 if(w.chart==='heatmap')return `<div class="cohort">${names.map(x=>`<div style="background:rgba(114,81,181,${.12+.6*x.value/Math.max(1,...names.map(y=>y.value))})">${esc(x.name)}<br><b>${fmt(x.value)}</b></div>`).join('')}</div>`;
 if(w.chart==='map'||w.chart==='funnel')return `<div class="insight-strip">${d.branches.map(x=>`<button class="insight" style="cursor:pointer;text-align:left" data-action="branch" data-name="${esc(branchName(x.name))}"><b>${esc(branchName(x.name))}</b><small>${money(x.value)}</small></button>`).join('')}</div>`;
 if(w.chart==='bar'||w.chart==='ranking')return names.map(x=>`<div class="bar-row"><span class="bar-label">${esc(x.name)}<b>${fmt(x.value)}</b></span><span class="bar-track"><span class="bar-fill" style="display:block;width:${100*Math.max(0,x.value)/Math.max(1,...names.map(y=>y.value))}%"></span></span></div>`).join('');
 if(w.chart==='scatter')return `<div class="chart"><svg viewBox="0 0 400 160" aria-label="Distribuição mensal">${monthly.map((x,i)=>`<circle cx="${15+i*370/Math.max(1,monthly.length-1)}" cy="${145-125*x.value/Math.max(1,...monthly.map(y=>y.value))}" r="5" fill="#7251b5"><title>${esc(x.name)} ${fmt(x.value)}</title></circle>`).join('')}</svg></div>`;
 return lineChart(monthly,[],m==='margin'?'percent':count?'units':'money');
}
function dashboardPage(){
 return `<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h2>Painéis salvos</h2><p>Abra um modelo ou crie um painel.</p></div>${btn('Novo painel','new-builder','primary','plus')}</div><div class="actions">${state.lists.dashboards.map(x=>btn(esc(x.name)+(x.local?' · rascunho':''),'open-builder','outline','layers',`data-id="${esc(x.id)}"`)).join('')}</div></div>
 <div class="card-head"><div><h2>${esc(state.builderName)}</h2><p>Arraste os componentes ou use os controles de organização.</p></div><div class="actions">${btn('Componente','add-widget','outline','plus')}${btn('Salvar versão','save-builder','primary','check')}</div></div>
 <div class="builder-grid">${state.widgets.map((w,i)=>`<article draggable="true" data-widget="${i}" class="card widget ${w.size==='full'?'full':''}"><div class="card-head"><div><h2>${esc(metricNames[w.metric]||w.metric)}</h2><p>${esc(w.chart)}</p></div>${icon('layers')}</div>${widgetBody(w)}<div class="actions">${btn('Mover','move-widget','subtle','',`data-index="${i}"`)}${btn('Redimensionar','resize-widget','subtle','',`data-index="${i}"`)}${btn('Remover','remove-widget','outline','',`data-index="${i}"`)}</div></article>`).join('')||'<div class="empty">Adicione um componente para começar.</div>'}</div>`;
}
function copilotPage(){
 return `<section class="card"><div class="card-head"><div><h2>Faça uma pergunta</h2><p>O copiloto consulta o catálogo permitido e os filtros atuais.</p></div>${tileIcon('spark')}</div>
 <form id="ask-form" class="form"><label>Consulta<textarea name="question" placeholder="Exemplo: compare as vendas por filial" required></textarea></label><div class="actions"><button class="btn primary">Consultar ${icon('spark')}</button></div></form>
 <div class="actions" style="margin-top:14px">${['Evolução da receita','Comparar filiais','Produtos mais vendidos','Clientes recorrentes'].map(q=>btn(esc(q),'suggest','subtle','',`data-question="${esc(q)}"`)).join('')}</div></section>
 <div class="stack" style="margin-top:16px">${state.answers.map((a,i)=>card('Análise '+(state.answers.length-i),esc(a.question),`<p>${esc(a.explanation)}</p><div style="margin:12px 0">${a.kind==='months'?lineChart(state.data.months):a.kind==='segments'?donut(state.data.customers.segments):bars(state.data[a.kind]||[])}</div><small>Fonte · Dados do período e filial selecionados</small><div class="actions" style="margin-top:10px">${btn('Adicionar ao painel','answer-save','outline','plus',`data-index="${i}"`)}</div>`)).join('')}</div>`;
}
function scenarioResult(){
 let s=state.scenario,k=state.data.kpis,revenue=k.revenue*(1+s.price/100)*(1+s.volume/100)*(1-s.returns/100),cost=(k.revenue-k.profit)*(1+s.cost/100)*(1+s.volume/100),profit=revenue-cost-s.campaign;
 return {revenue,profit,margin:revenue?100*profit/revenue:0};
}
function scenarioPage(){
 const s=state.scenario,r=scenarioResult();
 return `<div class="lower-grid"><section class="card"><div class="card-head"><div><h2>Hipóteses</h2><p>Ajuste as variáveis do cenário.</p></div></div>
 ${[['price','Preço (%)',-50,50],['volume','Volume (%)',-50,100],['cost','Custo (%)',-50,50],['returns','Devoluções adicionais (%)',0,30],['campaign','Campanha (R$)',0,100000]].map(([k,l,min,max])=>`<label style="display:block;margin:14px 0"><span class="bar-label">${l}<b id="val-${k}">${num(s[k])}</b></span><input type="range" style="width:100%;accent-color:var(--red)" data-scenario="${k}" min="${min}" max="${max}" value="${s[k]}"></label>`).join('')}
 <div class="actions">${btn('Salvar cenário','save-scenario','primary','check')}${btn('Zerar','reset-scenario','outline')}</div></section>
 <section class="card"><h2>Resultado projetado</h2><div id="scenario-result">${scenarioResultHTML(r)}</div><small>Simulação gerencial com hipóteses informadas.</small></section></div>
 ${card('Cenários salvos','Abra uma hipótese para reutilizá-la',`<div class="cards3">${state.lists.scenarios.map(s=>`<article class="tile"><h3>${esc(s.name)}</h3><p>${s.local?'Rascunho local':'Salvo'}</p><div class="actions">${btn('Abrir','open-scenario','outline','',`data-id="${esc(s.id)}"`)}${btn('Excluir','delete-item','subtle','',`data-group="scenarios" data-id="${esc(s.id)}"`)}</div></article>`).join('')||'<p class="muted">Nenhum cenário salvo.</p>'}</div>`)}`;
}
function scenarioResultHTML(r){return `<div class="insight-strip" style="grid-template-columns:1fr;margin:15px 0">${[['Receita projetada',money(r.revenue)],['Resultado projetado',money(r.profit)],['Margem projetada',num(r.margin)+'%']].map(([a,b])=>`<div class="insight"><small>${a}</small><b>${b}</b></div>`).join('')}</div>`}
const sourceLabel=name=>String(name||'').replace(/demonstrativas/gi,'de referência');
function sourcesPage(){
 return `<div class="card-head"><div><h2>Fontes conectadas</h2><p>Selecione uma fonte para importar ou testar.</p></div><div class="actions">${btn('Nova fonte','new-source','outline','plus')}${btn('Importar arquivo','import','primary','upload')}</div></div>
 <div class="cards3">${state.lists.sources.map(s=>`<article class="tile">${tileIcon('database')}<h3>${esc(sourceLabel(s.name))}</h3><p>${esc(s.kind)} · ${s.local?'Rascunho local':s.active?'Ativa':'Pausada'}</p><div class="actions">${btn('Detalhes','source-detail','outline','',`data-id="${esc(s.id)}"`)}${s.id!=='demo'?btn(s.active?'Pausar':'Ativar','toggle-source','subtle','',`data-id="${esc(s.id)}"`):''}</div></article>`).join('')}</div>
 <div style="margin-top:16px">${card('Execuções recentes','Histórico de importações e validação',state.lists.runs.length?state.lists.runs.map(r=>`<div class="list-row"><div><b>${esc(r.status)}</b><small>${esc(r.created)}</small></div><span class="tag">${num(r.rows_count)} registros</span></div>`).join(''):'<div class="empty">As execuções aparecerão após a primeira importação.</div>')}</div>`;
}
function qualityPage(){
 let runs=state.lists.runs,issues=runs.reduce((a,r)=>a+Number(r.issues||0),0),count=runs.reduce((a,r)=>a+Number(r.rows_count||0),0);
 return `<div class="lower-grid">${card('Validação de registros','Resultados dos lotes importados',`<div class="kpi-value">${num(count)}</div><p class="muted">Registros aceitos</p>`)}${card('Inconsistências','Linhas rejeitadas por validação',`<div class="kpi-value">${num(issues)}</div><p class="muted">Confira os lotes em execução.</p>`)}</div>
 ${card('Regras de qualidade','Verificações aplicadas antes da carga',`<div class="cards3">${[['file','Chave obrigatória','Identificador único para reprocessamento.'],['calendar','Data válida','Formato ISO AAAA-MM-DD.'],['coins','Valor monetário','Valor numérico igual ou maior que zero.']].map(([i,t,d])=>`<div class="tile">${tileIcon(i)}<h3>${t}</h3><p>${d}</p></div>`).join('')}</div>`)}
 <div style="margin-top:16px">${btn('Importar e validar','import','primary','upload')}</div>`;
}
const modelDocs=[
 ['stg_vendas','Dados brutos','SELECT tenant_id, source_id, row_key, payload\nFROM staging\nWHERE tenant_id = :tenant;','Origem dos arquivos e registros recebidos.'],
 ['fato_pedidos','Fato de pedidos','SELECT id, tenant_id, branch_id, day, returned\nFROM orders\nWHERE tenant_id = :tenant;','Granularidade de um pedido por linha.'],
 ['fato_itens','Fato de itens','SELECT order_id, product_id, qty, price, cost\nFROM items\nWHERE tenant_id = :tenant;','Granularidade de um item por pedido.'],
 ['m_receita','Receita líquida','SELECT SUM(i.price * i.qty) / 100.0 AS receita\nFROM items i JOIN orders o ON o.id = i.order_id\nWHERE i.tenant_id = :tenant AND o.returned = 0;','Soma dos itens de pedidos não devolvidos.']
];
function engineeringPage(){
 return `${card('Linhagem analítica','Selecione um modelo para consultar SQL e granularidade',`<div class="builder-grid">${modelDocs.map(([id,t,,d],i)=>`<button class="tile" style="text-align:left;cursor:pointer;color:inherit" data-action="model-detail" data-index="${i}">${tileIcon(i===0?'database':'branch')}<h3>${t}</h3><p>${esc(d)}</p><span class="tag">${id} · v1</span></button>`).join('')}</div>`)}
 <div style="margin-top:16px">${card('Modelo dimensional','Relações e granularidade',`<div class="insight-strip">${[['users','Clientes','orders.customer_id'],['branch','Filiais','orders.branch_id'],['box','Produtos','items.product_id']].map(([i,t,d])=>`<div class="insight">${tileIcon(i)}<b>${t}</b><small>${d}</small></div>`).join('')}</div><p class="desc" style="margin-top:12px">Pedidos → itens → produtos. Empresas delimitam todas as consultas.</p>`)}</div>`;
}
const metricDocs=[
 ['Receita líquida','Soma dos itens confirmados sem pedidos devolvidos.','Σ preço × quantidade − devoluções','BRL'],
 ['Lucro bruto','Receita líquida menos custo dos itens vendidos.','Receita líquida − custo','BRL'],
 ['Pedidos','Número de pedidos elegíveis no período.','COUNT(pedido)','unidades'],
 ['Ticket médio','Receita líquida dividida pelos pedidos do período.','Receita líquida ÷ pedidos','BRL'],
 ['Margem bruta','Participação do lucro na receita líquida.','Lucro bruto ÷ receita líquida × 100','%'],
 ['Unidades','Quantidade líquida de itens vendidos.','Σ quantidade não devolvida','unidades'],
 ['Devoluções','Pedidos integralmente devolvidos.','COUNT(pedido devolvido)','pedidos'],
 ['Estoque','Saldo atual das filiais selecionadas.','Σ saldo disponível','unidades'],
 ['Recompra','Clientes com mais de um pedido no recorte.','Clientes recorrentes ÷ clientes × 100','%']
];
function catalogPage(){return `<div class="cards3">${metricDocs.map(([t,d,f,u],i)=>`<article class="tile">${tileIcon('layers')}<h3>${t}</h3><p>${d}</p><span class="tag">${u} · v1</span><br>${btn('Fórmula e origem','catalog-detail','outline','',`data-index="${i}"`)}</article>`).join('')}</div>`;}
function alertsPage(){
 let d=state.data,alerts=[['box','Estoque em atenção',d.stock.filter(s=>s.qty<20).length+' itens com saldo abaixo de 20','stock'],['shield','Qualidade de dados',state.lists.runs.reduce((a,r)=>a+Number(r.issues||0),0)+' registros rejeitados nos lotes','quality'],['forecast','Previsão disponível','Compare a projeção com o histórico observado','forecast']];
 return `<div class="cards3">${alerts.map(([i,t,d,p])=>`<article class="tile">${tileIcon(i)}<h3>${t}</h3><p>${d}</p>${btn('Investigar','navigate','outline','arrow',`data-page="${p}"`)}</article>`).join('')}</div>`;
}
function reportsPage(){return `<div class="cards3">${[['Executivo','Visão consolidada de receita e margem.','chart'],['Comercial','Vendas, produtos e filiais.','cart'],['Estoque','Saldo e itens críticos.','box'],['Clientes','Recompra e segmentos.','users'],['Previsão','Projeção e avaliação de modelos.','forecast'],['Qualidade','Histórico de validação dos lotes.','shield']].map(([t,d,i])=>`<article class="tile">${tileIcon(i)}<h3>${t}</h3><p>${d}</p>${btn('Exportar relatório','export','outline','download',`data-report="${t}"`)}</article>`).join('')}</div>`;}
function portalsPage(){return `<div class="lower-grid">${[['portal-retail','Portal de varejo','Indicadores comerciais da empresa selecionada.'],['portal-distribution','Portal incorporado','Compartilhamento com domínio autorizado.']].map(([img,t,d])=>`<article class="card"><img class="portal-hero" src="./assets/${img}.webp" alt=""><h2>${t}</h2><p class="desc">${d}</p>${btn('Pré-visualizar','portal-preview','outline','expand',`data-name="${t}"`)}</article>`).join('')}</div>
 ${card('Acessos compartilhados','Tokens temporários vinculados à empresa',`<div class="actions">${btn('Gerar acesso','new-share','primary','link')}</div>${state.lists.shares.map(s=>`<div class="list-row"><div><b>${esc(s.domain)}</b><small>${s.revoked?'Revogado':'Válido até '+new Date(s.expires).toLocaleString('pt-BR')}</small></div>${!s.revoked?btn('Revogar','revoke-share','outline','',`data-id="${esc(s.id)}"`):''}</div>`).join('')||'<p class="desc">Nenhum acesso gerado.</p>'}`)}`;}
let pendingImport=null;
function requireEdit(){if(canEdit())return true;toast('Seu perfil tem acesso somente leitura.');return false}
function exportModal(report='Executivo'){
 modal('Exportar '+report,`<form id="export-form" class="form">${formSelect('format','Formato',[['pdf','PDF profissional'],['xlsx','Excel'],['csv','CSV'],['json','JSON'],['png','PNG do gráfico']], 'pdf')}<small>O relatório respeita o período e a filial selecionados.</small><button class="btn primary">Gerar arquivo ${icon('download')}</button></form>`,'Escolha o formato da exportação.');
}
function exportRows(report){
 let d=state.data;if(report==='Clientes')return [['Segmento','Clientes'],...d.customers.segments.map(x=>[x.name,x.value])];
 if(report==='Estoque')return [['Produto','Filial','Saldo'],...d.stock.map(x=>[x.name,branchName(x.branch),x.qty])];
 if(report==='Comercial')return [['Filial','Receita'],...d.branches.map(x=>[branchName(x.name),x.value])];
 if(report==='Qualidade')return [['Lote','Status','Registros','Inconsistências'],...state.lists.runs.map(x=>[x.id,x.status,x.rows_count,x.issues])];
 if(report==='Previsão')return [['Dia','Unidades projetadas'],...demandForecast(d.months,state.horizon,state.model).points.map(x=>[x.name,Math.round(x.value)])];
 return [['Indicador','Valor'],...Object.entries(d.kpis).map(([k,v])=>[metricNames[k]||k,v]),[],['Mês','Receita'],...d.months.map(x=>[x.name,x.value])];
}
function doExport(format,report){
 let rows=exportRows(report),name='Talhe-'+report.toLowerCase();
 if(format==='csv')download(name+'.csv','\ufeff'+csv(rows),'text/csv;charset=utf-8');
 if(format==='xlsx')download(name+'.xlsx',xlsx(rows));
 if(format==='json')download(name+'.json',JSON.stringify({report,filter:state.filter,rows},null,2),'application/json');
 if(format==='pdf')download(name+'.pdf',pdfReport('Relatorio '+report,tenants[state.session.tenant-1],state.data.kpis,state.data.months),'application/pdf');
 if(format==='png'){
 let canvas=document.createElement('canvas');canvas.width=1200;canvas.height=650;let c=canvas.getContext('2d');c.fillStyle='#faf7f2';c.fillRect(0,0,1200,650);c.fillStyle='#241c2b';c.font='bold 34px sans-serif';c.fillText('Talhe · Evolução da receita',55,65);let a=state.data.months,max=Math.max(1,...a.map(x=>x.value));a.forEach((x,i)=>{let w=1080/Math.max(1,a.length),h=x.value/max*420;c.fillStyle='#c93626';c.fillRect(60+i*w,560-h,w-7,h);c.fillStyle='#241c2b';c.font='14px monospace';if(i%2===0)c.fillText(x.name,60+i*w,590)});canvas.toBlob(b=>b&&download(name+'.png',b));
 }close();toast('Arquivo preparado.');
}
function widgetModal(){
 modal('Adicionar componente',`<form class="form" id="widget-form">${formSelect('metric','Métrica',metrics.map(m=>[m,metricNames[m]]),'revenue')}${formSelect('chart','Visualização',[['line','Linha / evolução'],['card','Cartão'],['bar','Barras'],['donut','Rosca'],['scatter','Dispersão'],['heatmap','Mapa de calor'],['ranking','Ranking'],['map','Filiais'],['funnel','Distribuição por filial'],['gauge','Participação']], 'line')}${formSelect('dimension','Agrupamento para receita',[['months','Meses'],['categories','Categorias'],['branches','Filiais'],['channels','Canais']],'months')}
 ${formSelect('size','Largura',[['half','Meia largura'],['full','Largura total']],'half')}<button class="btn primary">Adicionar</button></form>`);
}
function newSource(){
 modal('Nova fonte',`<form class="form" id="source-form"><label>Nome da fonte<input name="name" required maxlength="80" placeholder="Ex. Vendas do ERP"></label>${formSelect('kind','Tipo',[['CSV','CSV'],['Excel','Excel'],['JSON','JSON'],['API','API REST']], 'CSV')}<label>Frequência desejada (minutos)<input type="number" name="frequency" min="0" max="1440" value="0"></label><small>Zero indica importação manual. Arquivos são enviados pelo navegador.</small><button class="btn primary">Cadastrar fonte</button></form>`);
}
function importModal(){
 modal('Importar dados',`<form class="form" id="file-form">${formSelect('source','Fonte',state.lists.sources.filter(x=>x.active).map(x=>[x.id,x.name]),state.lists.sources[0]?.id)}<label>Arquivo CSV, Excel ou JSON<input type="file" name="file" accept=".csv,.xlsx,.json" required></label><small>Colunas esperadas · chave, data e receita. A próxima etapa permite mapear campos.</small><button class="btn primary">Pré-visualizar</button><button type="button" class="btn outline" data-action="sample">Baixar exemplo CSV</button></form>`,'Até 5.000 registros por arquivo.');
}
function previewImport(rows,source){
 pendingImport={rows,source};let cols=Object.keys(rows[0]||{});if(!cols.length)throw Error('Arquivo sem registros.');
 let choose=(names)=>cols.find(c=>names.includes(c.toLowerCase()))||cols[0];
 modal('Mapear e validar',`<form class="form" id="mapping-form">
 ${formSelect('key','Identificador',cols.map(x=>[x,x]),choose(['chave','id','key']))}
 ${formSelect('day','Data ISO',cols.map(x=>[x,x]),choose(['data','day','date']))}
 ${formSelect('revenue','Receita em reais',cols.map(x=>[x,x]),choose(['receita','revenue','valor']))}
 <div class="insight"><b>${num(rows.length)} registros encontrados</b><small>As primeiras linhas serão validadas antes da carga.</small></div>
 <button class="btn primary">Validar e importar</button></form>`,'Mapeie os campos para o formato comercial.',true);
}
function profileModal(){
 modal('Perfil de acesso',`<div class="insight"><b>${esc(roles[roleCodes.indexOf(role())])}</b><small>${esc(tenants[state.session.tenant-1])}</small></div><div class="actions" style="margin-top:15px">${btn('Trocar perfil','switch-profile','primary','users')}${btn('Sair','logout','outline','logout')}</div>`);
}
function ask(question){
 let q=question.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(/sql|delete|drop|senha|outra empresa|todas as empresas|token/.test(q)){toast('Consulta fora do catálogo autorizado.');return}
 let kind=/filial|unidade|regiao/.test(q)?'branches':/produto|categoria/.test(q)?'products':/cliente|recompra/.test(q)?'segments':/canal/.test(q)?'channels':/venda|receita|faturamento|evolucao|mes/.test(q)?'months':null;
 if(!kind){toast('Informe receita, filiais, produtos, canais ou clientes.');return}
 let d=state.data,explanation=kind==='months'?'A receita líquida no período é '+money(d.kpis.revenue)+'. A série mostra a evolução mensal.':kind==='segments'?'Há '+num(d.customers.total)+' clientes no período, dos quais '+num(d.customers.repeat)+' compraram mais de uma vez.':'O destaque do recorte é '+(kind==='branches'?branchName(d[kind][0]?.name):d[kind][0]?.name||'sem dados')+'.';
 state.answers.unshift({question,kind,explanation});shell();
}
async function refreshLists(){await loadLists();shell()}
async function login(tenant,role,password,targetPage='',email=''){
 const s=await api('/session','POST',{tenant,role,password,email},null);
 if(!s.token||!roleCodes.includes(s.role)||!tenants[s.tenant-1])throw Error('Resposta de acesso inválida.');
 state.session=s;sessionStorage.setItem('talhe-session',JSON.stringify(s));state.page=Object.hasOwn(pages,targetPage)?targetPage:'overview';state.filter={from:'2026-01-01',to:'2026-12-31',branch:0};state.widgets=defaultWidgets();state.builderName='Meu painel';state.builderId=null;state.answers=[];close();
 history.replaceState(null,'','#app/'+state.page);beginWorkspace();window.scrollTo(0,0);
}
function logout(){++dataRequest;++listRequest;state.session=null;state.data=null;state.menu=false;state.lists={};sessionStorage.removeItem('talhe-session');close();history.replaceState(null,'','#home');landing()}
function navigate(page){if(!pages[page])return;state.page=page;state.menu=false;close();location.hash='app/'+page;shell();window.scrollTo(0,0)}
function updateHash(){
 let h=location.hash.slice(1);if(h.startsWith('app/')){let p=h.slice(4);if(!state.session){landing();loginModal();return;}state.page=pages[p]?p:'overview';state.menu=false;shell();}
 else if(!state.session){if(!root.querySelector('.marketing'))landing();if(h&&h!=='home')window.requestAnimationFrame(()=>document.getElementById(h)?.scrollIntoView());else if(h==='home')window.scrollTo(0,0)}
}
document.addEventListener('click',async e=>{
 let b=e.target.closest('[data-action]');if(!b){if(e.target.hasAttribute('data-backdrop'))close();return}
 let a=b.dataset.action,id=b.dataset.id,i=Number(b.dataset.index);
 try{
 switch(a){
 case 'retry-data':await loadData(true);break;
 case 'login':loginModal();break;
 case 'role-login':loginModal(1,b.dataset.role,b.dataset.targetPage||'');break;
 case 'sync':await syncDrafts();break;
 case 'status':{modal('Status dos dados','<p>Consultando a conexão com o D1…</p>');let h;try{h=await api('/health')}catch{}if(state.modal==='Status dos dados')modal('Status dos dados',`<p>${h?'API Cloudflare conectada.':'API indisponível nesta sessão.'}</p><p class="muted">Banco D1 · ${h?.ready?'Carga concluída':'Carga pendente ou em andamento'}. Se a conexão falhar, alterações locais pendentes podem ser sincronizadas quando o banco estiver disponível.</p>`);break;}
 
 case 'tenant-login':loginModal(Number(b.dataset.tenant));break;
 case 'close':close();break;
 case 'scroll':document.querySelector('#solucao')?.scrollIntoView();break;
 case 'menu-open':state.menu=true;document.querySelector('.shell')?.classList.add('menu-open');break;
 case 'menu-close':state.menu=false;document.querySelector('.shell')?.classList.remove('menu-open');break;
 case 'navigate':navigate(b.dataset.page);break;
 case 'logout':logout();break;
 case 'profile':profileModal();break;
 case 'switch-profile':{let t=state.session.tenant;logout();loginModal(t);break;}
 case 'branch':{let n=branches().find(x=>x.name===b.dataset.name);if(n&&!isRegional()){state.filter.branch=n.id;await loadData()}else toast('Filial selecionada.');break;}
 case 'detail':modal('Detalhe analítico',`<div class="insight"><b>${esc(b.dataset.name)}</b><div class="kpi-value">${money(b.dataset.value)}</div><small>Receita no período selecionado</small></div>`);break;
 case 'metric':{let k=b.dataset.metric;modal(metricNames[k]||k,`<div class="kpi-value">${k==='margin'?num(state.data.kpis[k])+'%':['orders','units','stock','returns'].includes(k)?num(state.data.kpis[k]):money(state.data.kpis[k])}</div><p class="muted">${esc(metricDocs[metrics.indexOf(k)]?.[1]||'Indicador do período selecionado.')}</p><div class="actions" style="margin-top:14px">${btn('Ver catálogo','navigate','outline','layers','data-page="catalog"')}</div>`);break;}
 case 'export':exportModal(b.dataset.report||'Executivo');break;
 case 'new-builder':if(!requireEdit())break;state.builderId=null;state.builderName='Meu painel';state.widgets=defaultWidgets();shell();toast('Novo painel em edição.');break;
 case 'open-builder':{let d=state.lists.dashboards.find(x=>x.id===id);if(!d)break;let conf=parseConfig(d.config);state.widgets=Array.isArray(conf)?conf:defaultWidgets();state.builderName=d.name;state.builderId=d.id==='default'?null:d.id;shell();break;}
 case 'add-widget':if(requireEdit())widgetModal();break;
 case 'remove-widget':if(requireEdit()){state.widgets.splice(i,1);shell()}break;
 case 'resize-widget':if(requireEdit()){state.widgets[i].size=state.widgets[i].size==='full'?'half':'full';shell()}break;
 case 'move-widget':if(requireEdit()){if(i>0)[state.widgets[i-1],state.widgets[i]]=[state.widgets[i],state.widgets[i-1]];else if(state.widgets.length>1)[state.widgets[0],state.widgets[1]]=[state.widgets[1],state.widgets[0]];shell()}break;
 case 'save-builder':if(requireEdit())modal('Salvar painel',`<form class="form" id="builder-save"><label>Nome<input name="name" required maxlength="80" value="${esc(state.builderName)}"></label><label class="check"><input name="copy" type="checkbox"> Salvar como nova versão</label><button class="btn primary">Salvar</button></form>`);break;
 case 'suggest':ask(b.dataset.question);break;
 case 'answer-save':if(requireEdit()){state.widgets=defaultWidgets();state.builderId=null;state.builderName='Análise do copiloto';let q=state.answers[i];state.widgets[0].chart=q.kind==='months'?'line':q.kind==='segments'?'donut':'bar';navigate('dashboards')}break;
 case 'save-scenario':if(requireEdit())modal('Salvar cenário',`<form class="form" id="scenario-save"><label>Nome<input name="name" required maxlength="80" placeholder="Ex. Campanha de verão"></label><button class="btn primary">Salvar cenário</button></form>`);break;
 case 'reset-scenario':state.scenario={price:0,volume:0,cost:0,returns:0,campaign:0};shell();break;
 case 'open-scenario':{let s=state.lists.scenarios.find(x=>x.id===id);if(s){state.scenario=parseConfig(s.config)||state.scenario;shell()}break;}
 case 'delete-item':if(requireEdit())modal('Excluir registro',`<p>Deseja excluir este registro?</p><div class="actions" style="margin-top:14px">${btn('Cancelar','close','outline')}${btn('Excluir','confirm-delete','primary','',`data-group="${esc(b.dataset.group)}" data-id="${esc(id)}"`)}</div>`);break;
 case 'confirm-delete':await mutate(b.dataset.group,'DELETE',null,id);close();await refreshLists();break;
 case 'new-source':if(requireEdit())newSource();break;
 case 'import':if(requireEdit())importModal();break;
 case 'sample':download('talhe-exemplo.csv','chave;data;receita\nPED-001;2026-10-10;250\nPED-002;2026-10-11;420\n','text/csv');break;
 case 'toggle-source':if(requireEdit()){let s=state.lists.sources.find(x=>x.id===id);await mutate('sources','PUT',{...s,mapping:parseConfig(s.mapping)||{},active:!s.active},id);await refreshLists()}break;
 case 'source-detail':{let s=state.lists.sources.find(x=>x.id===id);modal('Fonte de dados',`<div class="insight"><b>${esc(sourceLabel(s.name))}</b><small>${esc(s.kind)} · ${s.active?'Ativa':'Pausada'}</small></div><p class="muted" style="margin-top:12px">A validação de arquivo ocorre antes da carga. Reimportar a mesma chave atualiza o registro.</p><div class="actions" style="margin-top:12px">${btn('Importar arquivo','import','primary','upload')}</div>`);break;}
 case 'model-detail':{let [n,t,sql,d]=modelDocs[i];modal(t,`<p class="muted">${esc(d)}</p><pre>${esc(sql)}</pre><span class="tag">${esc(n)} · versão 1</span>`);break;}
 case 'catalog-detail':{let [t,d,f,u]=metricDocs[i];modal(t,`<p>${esc(d)}</p><div class="insight" style="margin-top:12px"><b>${esc(f)}</b><small>Unidade · ${esc(u)}</small></div><p class="muted" style="margin-top:12px">Origem · pedidos, itens e dimensões da empresa selecionada. Fórmula v1.</p>`);break;}
 case 'replenish':modal('Simular reposição',`<form id="replenish-form" class="form"><p>${esc(b.dataset.name)} · saldo ${num(b.dataset.qty)}</p><label>Quantidade proposta<input type="number" name="qty" min="1" max="100000" value="50" required></label><button class="btn primary">Calcular saldo projetado</button><input type="hidden" name="current" value="${esc(b.dataset.qty)}"></form>`);break;
 case 'portal-preview':modal(b.dataset.name,`<p class="muted">Prévia da visão incorporada da empresa atual.</p><div style="margin-top:14px">${kpis()}</div>${lineChart(state.data.months)}`,'Acesso restrito ao espaço selecionado.',true);break;
 case 'new-share':if(!requireEdit())break;modal('Gerar acesso temporário',`<form class="form" id="share-form"><label>Origem autorizada<input name="domain" type="url" placeholder="https://portal.exemplo.com" required></label><small>O acesso expira em 24 horas e permite apenas leitura.</small><button class="btn primary">Gerar link</button></form>`);break;
 case 'revoke-share':await api('/shares/'+id,'DELETE');await refreshLists();toast('Acesso revogado.');break;
 }
 }catch(err){toast(err.message||'Não foi possível concluir.')}
});
document.addEventListener('change',async e=>{
 let el=e.target;
 if(el.closest('#login-form')&&['role','tenant'].includes(el.name)){
  let f=el.closest('form'),r=f.querySelector('[name=role]:checked')?.value,t=f.querySelector('[name=tenant]')?.value;
  if(r&&t)void fillDemoCredentials();
 }
 if(el.dataset.filter==='period'){
 let v=el.value;if(v==='dates'){modal('Personalizar período',`<form class="form" id="date-form"><label>Início<input type="date" name="from" value="${state.filter.from}" required></label><label>Fim<input type="date" name="to" value="${state.filter.to}" required></label><button class="btn primary">Aplicar</button></form>`);return;}
 state.filter.from=v==='24'?'2025-01-01':v==='6'?'2026-07-01':'2026-01-01';state.filter.to='2026-12-31';await loadData();
 }
 if(el.dataset.filter==='branch'){if(isRegional())return;state.filter.branch=Number(el.value);await loadData();}
 if(el.name==='model'){state.model=el.value;shell()}
 if(el.name==='horizon'){state.horizon=Number(el.value);shell()}
});
document.addEventListener('input',e=>{
 let k=e.target.dataset.scenario;if(!k)return;state.scenario[k]=Number(e.target.value);document.getElementById('val-'+k).textContent=num(state.scenario[k]);document.querySelector('#scenario-result').innerHTML=scenarioResultHTML(scenarioResult());
});
document.addEventListener('submit',async e=>{
 let f=e.target;if(!(f instanceof HTMLFormElement))return;e.preventDefault();let data=new FormData(f),obj=Object.fromEntries(data.entries()),submit=f.querySelector('[type=submit],button:not([type=button])');if(submit)submit.disabled=true;
 try{
 switch(f.id){
 case 'login-form':{if(submit)submit.textContent='Abrindo painel…';await login(Number(obj.tenant),obj.role,obj.password,obj.targetPage,obj.email);break;}
 case 'date-form':if(obj.from>obj.to)throw Error('O fim deve ser após o início.');state.filter.from=obj.from;state.filter.to=obj.to;close();await loadData();break;
 case 'widget-form':state.widgets.push({metric:obj.metric,chart:obj.chart,size:obj.size,dimension:obj.dimension});close();shell();break;
 case 'builder-save':{let id=data.has('copy')?null:state.builderId;let config=JSON.stringify(state.widgets);let r=await mutate('dashboards',id?'PUT':'POST',{name:obj.name,config:parseConfig(config)},id);state.builderId=r.id||id;state.builderName=obj.name;close();await refreshLists();toast(r.local?'Rascunho local salvo.':'Painel salvo no D1.');break;}
 case 'ask-form':ask(obj.question);break;
 case 'scenario-save':{let r=await mutate('scenarios','POST',{name:obj.name,config:state.scenario});close();await refreshLists();toast(r.local?'Rascunho local salvo.':'Cenário salvo no D1.');break;}
 case 'source-form':{let r=await mutate('sources','POST',{name:obj.name,kind:obj.kind,frequency:Number(obj.frequency),active:true,mapping:{}});close();await refreshLists();toast(r.local?'Fonte em rascunho local.':'Fonte cadastrada.');break;}
 case 'file-form':{
 let file=data.get('file');if(!file?.size||file.size>10*1024*1024)throw Error('Selecione um arquivo de até 10 MB.');
 let ext=file.name.split('.').pop().toLowerCase(),rows=ext==='xlsx'?await readXlsx(file):ext==='json'?JSON.parse(await file.text()):parseCSV(await file.text());if(!Array.isArray(rows)||rows.length>5000)throw Error('O arquivo deve conter até 5.000 objetos.');previewImport(rows,obj.source);break;}
 case 'mapping-form':{
 if(!pendingImport)throw Error('Selecione um arquivo.');let rows=pendingImport.rows.map(r=>({key:String(r[obj.key]??'').trim(),day:String(r[obj.day]??'').trim(),revenue:Number(String(r[obj.revenue]??'').replace(',','.'))}));
 let valid=rows.filter(r=>r.key&&r.key.length<=100&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&Number.isFinite(Date.parse(r.day))&&Number.isFinite(r.revenue)&&r.revenue>=0);
 if(!valid.length)throw Error('Nenhum registro válido. Confira os campos.');let local=!state.ready;
 if(!local&&state.session.token){try{for(let i=0;i<valid.length;i+=15)await api('/import','POST',{source:pendingImport.source,rows:valid.slice(i,i+15)});}catch(err){if(err.code==='D1_QUOTA')throw Error('Cota D1 atingida. Tente novamente após a liberação.');throw err;}}
 if(local){save(sk()+':import-source',pendingImport.source);let old=mem(sk()+':imports',[]),map=new Map(old.map(r=>[r.key,r]));valid.forEach(r=>map.set(r.key,r));save(sk()+':imports',[...map.values()]);let runs=mem(sk()+':runs',[]);runs.unshift({id:crypto.randomUUID(),status:'Rascunho local',rows_count:valid.length,issues:rows.length-valid.length,created:new Date().toISOString()});save(sk()+':runs',runs);}
 pendingImport=null;close();await loadData(true);toast(local?'Importação em rascunho local.': 'Importação concluída.');break;}
 case 'export-form':doExport(obj.format,f.closest('.modal').querySelector('h2').textContent.replace('Exportar ',''));break;
 case 'replenish-form':{let total=Number(obj.current)+Number(obj.qty);modal('Saldo projetado',`<div class="kpi-value">${num(total)} un.</div><p class="muted">Simulação de saldo após a reposição.</p>`);break;}
 case 'share-form':{let r=await api('/shares','POST',{domain:obj.domain});let url=API+'/embed?token='+encodeURIComponent(r.token);modal('Acesso criado',`<p class="muted">Link de leitura válido por 24 horas.</p><input class="field" readonly value="${esc(url)}" onclick="this.select()"><small>Origem configurada · ${esc(r.domain)}</small>`);await loadLists();break;}
 }
 }catch(err){if(f.id==='login-form'){let error=f.querySelector('.form-error');error.hidden=false;error.textContent=err.offline?'Não foi possível conectar à API. Verifique a conexão e tente novamente.':err.message; if(submit)submit.innerHTML='Entrar no painel '+icon('arrow');}else toast(err.message||'Falha ao processar.')}finally{if(submit)submit.disabled=false}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(state.modal)close();else if(state.menu){state.menu=false;document.querySelector('.shell')?.classList.remove('menu-open')}}
 if(e.key==='Tab'&&state.modal){let focus=[...overlay.querySelectorAll('button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]')];if(!focus.length)return;if(e.shiftKey&&document.activeElement===focus[0]){e.preventDefault();focus.at(-1).focus()}else if(!e.shiftKey&&document.activeElement===focus.at(-1)){e.preventDefault();focus[0].focus()}}
});
let dragIndex=null;
document.addEventListener('dragstart',e=>{let w=e.target.closest('[data-widget]');if(w&&canEdit()){dragIndex=Number(w.dataset.widget);w.classList.add('dragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(dragIndex))}});
document.addEventListener('dragover',e=>{if(e.target.closest('[data-widget]'))e.preventDefault()});
document.addEventListener('drop',e=>{let w=e.target.closest('[data-widget]');if(w&&dragIndex!==null){e.preventDefault();let to=Number(w.dataset.widget),[item]=state.widgets.splice(dragIndex,1);state.widgets.splice(to,0,item);dragIndex=null;shell()}});
document.addEventListener('dragend',()=>{dragIndex=null;document.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'))});
async function syncDrafts(){
 if(!state.session?.token){toast('Entre com um perfil conectado para sincronizar.');return}
 if(!canEdit()){toast('Seu perfil não pode sincronizar alterações.');return}
 let queue=mem(sk()+':outbox',[]),ids=mem(sk()+':idmap',{}),done=0;
 try{
 while(queue.length){let q=queue[0],id=ids[q.id]||q.id;
 if(q.method==='POST'){let r=await api('/'+q.group,'POST',q.body);ids[q.id]=r.id;}
 else if(q.method==='DELETE'){if(!id.startsWith('local-'))await api('/'+q.group+'/'+encodeURIComponent(id),'DELETE');}
 else await api('/'+q.group+'/'+encodeURIComponent(id),'PUT',q.body);
 queue.shift();done++;save(sk()+':outbox',queue);save(sk()+':idmap',ids);
 }
 for(let g of ['dashboards','scenarios','sources'])save(sk()+':'+g,null);
 let imports=mem(sk()+':imports',[]);if(imports.length&&state.ready){let source=ids[mem(sk()+':import-source','demo')]||mem(sk()+':import-source','demo');if(source==='demo')source='source-'+sk();for(let i=0;i<imports.length;i+=15)await api('/import','POST',{source,rows:imports.slice(i,i+15)});save(sk()+':imports',[]);save(sk()+':runs',[]);}
 await loadData();toast(done?'Rascunhos sincronizados com o D1.':'Nenhuma alteração pendente.');
 }catch(e){toast('Sincronização interrompida. '+e.message)}
}
window.addEventListener('hashchange',updateHash);
async function boot(){
 const hash=location.hash.slice(1);state.widgets=defaultWidgets();
 if(hash.startsWith('share=')){
  const token=decodeURIComponent(hash.slice(6));
  try{let r=await api('/share-session','GET',null,token);state.session={...r,token};state.page='overview';beginWorkspace();return;}
  catch{landing();toast('Acesso compartilhado inválido ou revogado.');return;}
 }
 try{const saved=JSON.parse(sessionStorage.getItem('talhe-session')||'null');state.session=saved?.token?saved:null;}catch{}
 if(state.session){state.page=hash.startsWith('app/')&&pages[hash.slice(4)]?hash.slice(4):'overview';beginWorkspace();}
 else updateHash();
}
boot();

let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(state.session&&state.data&&!state.modal&&!state.menu)shell()},250)});
