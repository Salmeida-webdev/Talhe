import {esc} from './charts.js';

const stories=[
 {id:'director',label:'Diretoria',title:'Uma leitura clara do resultado comercial.',desc:'Acompanhe receita, lucro e margem no mesmo período. Compare unidades e abra os indicadores para entender onde concentrar a investigação.',points:['Visão executiva com filtros de período e filial','Participação dos canais e desempenho por unidade','Exportação dos resultados para reuniões'],chart:'Receita por canal',unit:'Participação na receita',items:[['Loja física',48],['E-commerce',30],['Marketplace',22]],metric:'Margem bruta',value:'34,9%'},
 {id:'commercial',label:'Comercial',title:'Entenda quais produtos e canais puxam as vendas.',desc:'Explore o desempenho por produto, categoria e vendedor. Use os recortes comerciais para identificar oportunidades e acompanhar a evolução das vendas.',points:['Ranking de produtos por receita','Comparação de vendedores e filiais','Consulta de métricas no Copiloto de BI'],chart:'Receita por categoria',unit:'Participação no recorte',items:[['Premium',34],['Essenciais',26],['Acessórios',22],['Novidades',18]],metric:'Pedidos no período',value:'8.325'},
 {id:'stock',label:'Estoque',title:'Priorize a reposição com contexto.',desc:'Consulte os saldos disponíveis por unidade, investigue itens críticos e simule a quantidade de reposição antes de definir o próximo passo.',points:['Saldos consolidados e itens críticos','Simulação do saldo após reposição','Comparação de modelos de previsão'],chart:'Saldo por unidade',unit:'Distribuição ilustrativa',items:[['Unidade 1',38],['Unidade 2',29],['Unidade 3',21],['Unidade 4',12]],metric:'Horizonte de previsão',value:'30 dias'},
 {id:'engineer',label:'Dados',title:'Acompanhe a origem e a qualidade dos registros.',desc:'Organize fontes, valide arquivos e consulte a linhagem dos modelos. Os critérios de qualidade ajudam a localizar registros que precisam de correção.',points:['Importação de CSV, Excel e JSON','Validação de chaves, datas e valores','Catálogo de métricas e modelos SQL'],chart:'Validação de registros',unit:'Exemplo de lote',items:[['Aceitos',92],['Rejeitados',8]],metric:'Formatos de arquivo',value:'3 formatos'}
];
function storyPanel(s){
 return `<div class="story-copy"><div class="eyebrow">Aplicação por equipe</div><h3>${esc(s.title)}</h3><p>${esc(s.desc)}</p><ul>${s.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul><button type="button" class="btn primary" data-action="role-login" data-role="${s.id}">Explorar este perfil</button></div>
 <div class="story-visual"><div class="story-chart"><div class="story-chart-heading"><div><small>Leitura analítica</small><h4>${esc(s.chart)}</h4></div><span class="story-chart-mark"></span></div><p class="story-unit">${esc(s.unit)}</p>
 ${s.items.map(([name,v],i)=>`<div class="story-bar"><div><span>${esc(name)}</span><b>${v}%</b></div><div class="story-track"><i style="width:${v}%;background:${['#c93626','#7251b5','#a58ce0','#f35a3d'][i]}"></i></div></div>`).join('')}</div>
 <div class="story-stat"><span>${esc(s.metric)}</span><strong>${esc(s.value)}</strong></div></div>`;
}
export function applications(){
 return `<section id="aplicacoes" class="landing-section applications"><div class="section-title"><div><div class="eyebrow">Aplicações</div><h2>Uma visão para cada equipe.</h2><p>Selecione uma função e conheça as decisões que os módulos do Talhe apoiam.</p></div></div>
 <div class="story-tabs" role="tablist" aria-label="Aplicações por equipe">${stories.map((s,i)=>`<button type="button" role="tab" id="tab-${s.id}" aria-controls="story-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-story="${s.id}">${esc(s.label)}</button>`).join('')}</div>
 <div id="story-panel" class="story-panel" role="tabpanel" aria-labelledby="tab-director">${storyPanel(stories[0])}</div></section>`;
}
export function planning(){
 return `<section id="simulacao" class="landing-section planning"><div class="section-title"><div><div class="eyebrow">Planejamento</div><h2>Teste uma hipótese comercial.</h2><p>Ajuste preço e volume para observar o efeito estimado sobre receita e lucro bruto.</p></div></div>
 <div class="sim-layout"><div class="sim-controls"><h3>Premissas do cenário</h3><p>Base ilustrativa de R$ 250 mil em receita, com margem bruta de 32%. O custo unitário permanece constante.</p>
 <label for="price-range">Variação de preço <output id="price-val">0%</output></label><input id="price-range" type="range" min="-10" max="20" step="1" value="0" data-sim="price">
 <label for="volume-range">Variação de volume <output id="volume-val">0%</output></label><input id="volume-range" type="range" min="-30" max="30" step="1" value="0" data-sim="volume">
 <button class="btn outline" type="button" data-reset-sim>Restaurar valores</button></div>
 <div class="sim-results" aria-live="polite"><small>Resultado estimado</small><div class="sim-primary"><span>Receita projetada</span><strong id="sim-revenue">R$ 250.000</strong></div><div class="sim-secondary"><div><span>Lucro bruto</span><b id="sim-profit">R$ 80.000</b></div><div><span>Margem bruta</span><b id="sim-margin">32%</b></div></div></div></div></section>`;
}
const faqs=[
 ['Quais dados posso importar?','A central de fontes aceita arquivos CSV, Excel e JSON. O fluxo permite mapear chave, data e receita, conferir os registros e acompanhar a validação do lote.'],
 ['Posso analisar uma única filial?','Sim. Os filtros permitem escolher o período e a filial. O perfil regional fica limitado à unidade vinculada ao seu acesso.'],
 ['Como funcionam as previsões?','O módulo compara modelos como média móvel, média ponderada e regressão linear. O painel apresenta uma projeção por horizonte e medidas de erro retrospectivo para apoiar a avaliação.'],
 ['O que o Copiloto de BI consegue consultar?','O copiloto localiza análises do catálogo para receita, filiais, produtos, canais e clientes. Consultas fora desse catálogo são recusadas.'],
 ['Como acesso os painéis e relatórios?','Escolha a empresa e o perfil na tela de acesso. No workspace, abra o módulo desejado para explorar os indicadores e exportar relatórios nos formatos disponíveis.'],
 ['Este ambiente está pronto para dados reais?','O acesso atual usa perfis compartilhados e dados de referência. A conexão ao D1 depende da conclusão da carga. Para uso com dados reais, é necessário configurar autenticação individual, revisar permissões e validar a operação do banco.']
];
export function questions(){
 return `<section id="perguntas" class="landing-section questions"><div class="question-intro"><div class="eyebrow">Perguntas frequentes</div><h2>Antes de começar.</h2><p>Veja como o Talhe organiza acesso, dados e análises.</p><button class="btn primary" data-action="login">Acessar plataforma</button></div>
 <div class="question-list">${faqs.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`;
}
export function bindLanding(root){
 const tabs=[...root.querySelectorAll('[data-story]')],panel=root.querySelector('#story-panel');
 function select(tab,focus=false){
  const story=stories.find(s=>s.id===tab.dataset.story);if(!story||!panel)return;
  tabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;});
  panel.setAttribute('aria-labelledby',tab.id);panel.innerHTML=storyPanel(story);if(focus)tab.focus();
 }
 tabs.forEach((tab,i)=>{
  tab.addEventListener('click',()=>select(tab));
  tab.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(tabs[n],true);});
 });
 const price=root.querySelector('[data-sim=price]'),volume=root.querySelector('[data-sim=volume]');
 if(!price||!volume)return;
 const money=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
 const percent=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1});
 const signed=v=>(v>0?'+':'')+v+'%';
 function calculate(){
  const p=Number(price.value),v=Number(volume.value),revenue=250000*(1+p/100)*(1+v/100),cost=170000*(1+v/100),profit=revenue-cost;
  root.querySelector('#price-val').textContent=signed(p);root.querySelector('#volume-val').textContent=signed(v);
  root.querySelector('#sim-revenue').textContent=money.format(revenue);root.querySelector('#sim-profit').textContent=money.format(profit);root.querySelector('#sim-margin').textContent=percent.format(revenue?100*profit/revenue:0)+'%';
 }
 price.addEventListener('input',calculate);volume.addEventListener('input',calculate);
 root.querySelector('[data-reset-sim]')?.addEventListener('click',()=>{price.value=0;volume.value=0;calculate();});
 calculate();
}
export function investigation(){
 return `<section class="landing-section investigation" id="investigacao">
 <div class="investigation-photo"><img src="./assets/portal-retail.webp" alt="Gestora de varejo consultando um tablet na loja" loading="lazy" decoding="async" width="700" height="440"><div><span>Exemplo de investigação</span><strong>Queda de receita em uma unidade</strong></div></div>
 <div class="investigation-copy"><div class="eyebrow">Da análise à ação</div><h2>Uma decisão comercial, passo a passo.</h2><p>Imagine que a receita de uma filial passou de R$ 250 mil para R$ 200 mil entre dois períodos comparáveis. A queda de 20% pode ser investigada em três etapas.</p>
 <ol class="investigation-steps"><li><b>Compare o recorte</b><span>Filtre a unidade e examine a evolução da receita, dos pedidos e do ticket médio.</span></li><li><b>Investigue os fatores</b><span>Compare categorias e canais. Consulte os saldos dos itens que perderam participação.</span></li><li><b>Teste a resposta</b><span>Simule mudanças de preço e volume. Exporte a análise para discutir as hipóteses com a equipe.</span></li></ol>
 <button class="btn outline" type="button" data-action="role-login" data-role="commercial" data-target-page="commercial">Explorar análise comercial</button></div></section>`;
}
const moduleGroups=[
 ['Análises','Entenda os resultados',['Visão executiva · indicadores consolidados','Inteligência comercial · vendas e canais','Clientes e recompra · segmentação'], 'director','overview'],
 ['Operação','Planeje a demanda',['Inteligência de estoque · saldos e reposição','Previsão de demanda · comparação de modelos','Simulador de cenários · preço e volume'],'stock','stock'],
 ['Estúdio','Explore e compartilhe',['Construtor de painéis · componentes e versões','Copiloto de BI · consultas do catálogo','Relatórios · exportação de resultados'],'analyst','dashboards'],
 ['Dados','Cuide da origem',['Central de fontes · importação de arquivos','Qualidade dos dados · regras de validação','Engenharia e catálogo · modelos e métricas'],'engineer','sources']
];
export function directory(){
 return `<section class="landing-section directory" id="modulos"><div class="section-title"><div><div class="eyebrow">Guia da plataforma</div><h2>Conheça os módulos.</h2><p>Encontre a área que atende ao seu trabalho e abra o workspace com o perfil correspondente.</p></div></div>
 <div class="directory-grid">${moduleGroups.map(([group,title,items,role,page],i)=>`<article class="directory-card"><span class="directory-index">0${i+1} / ${esc(group)}</span><h3>${esc(title)}</h3><ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn outline" type="button" data-action="role-login" data-role="${role}" data-target-page="${page}">Acessar ${esc(group.toLowerCase())}</button></article>`).join('')}</div></section>`;
}
