'use strict';
let source=JSON.parse(document.getElementById('sourceData').textContent);
const M=MonthlyRTC;
let state=M.defaults(source),lastResult=null;
const P=AstroturPricing;
let contracts=[],savedScenarios=[],priceSettings={targetExtra:'0',testUplift:'0',confirmGross:false,confirmTaxes:false};
const $=id=>document.getElementById(id);
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n===null?'Não informado':new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(M.rounded(n,100n))/100);
const pct=(n,d)=>d?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:2}).format(Number(n)*100/Number(d))+'%':'—';
const percent=n=>new Intl.NumberFormat('pt-BR',{maximumFractionDigits:4}).format(Number(n)/10000)+'%';
const fields=['mode','pricing','cbs','ibsUF','ibsMun','period','oldMode','oldRate','oldActual','remainingOld','remainingNew','payroll'];
const storageKey='astrotur-system-v3', scenariosKey='astrotur-scenarios-v3';
function status(message){$('status').className='toast';$('status').textContent=message;}
function clearStatus(){$('status').className='';$('status').textContent='';}
function showPage(page){
 document.querySelectorAll('[data-page]').forEach(el=>el.hidden=el.dataset.page!==page);
 document.querySelectorAll('[data-nav]').forEach(el=>el.classList.toggle('active',el.dataset.nav===page));
 $('pageTitle').textContent={overview:'A reforma no seu faturamento.',accounts:'Seu mês, conta por conta.',credits:'Créditos sob controle.',memory:'Cada número tem uma origem.',repricing:'Preço para preservar o resultado.',contracts:'Sua carteira de contratos.',engine:'Cálculo com o motor da Receita.',scenarios:'Compare as suas alternativas.'}[page];
 if(page==='accounts')renderAccounts();if(page==='credits')renderCredits();if(page==='repricing')renderPricing();if(page==='contracts')renderContracts();if(page==='scenarios')renderScenarios();
}
document.querySelectorAll('[data-nav]').forEach(el=>el.onclick=()=>showPage(el.dataset.nav));
document.querySelectorAll('[data-go]').forEach(el=>el.onclick=()=>showPage(el.dataset.go));
function setControls(){for(const id of fields)$(id).value=state[id];}
function syncControls(){for(const id of fields)state[id]=$(id).value;}
function line(name,value,cls=''){return '<div class="line '+cls+'"><span>'+name+'</span><b>'+money(value)+'</b></div>'}
function bar(name,value,max,red=false){const width=Math.max(0,Math.min(100,Number(value)*100/Math.max(1,Number(max))));return '<div class="barrow"><div><span>'+name+'</span><b>'+money(value)+'</b></div><div class="track"><div class="fill '+(red?'red':'')+'" style="width:'+width+'%"></div></div></div>'}
function calculate(){
 clearStatus();$('error').textContent='';
 $('oldRateWrap').hidden=state.oldMode==='actual';$('oldActualWrap').hidden=state.oldMode!=='actual';
 for(const id of ['cbs','ibsUF','ibsMun'])$(id).disabled=state.mode==='manager';
 try{
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(state.period))throw Error('Informe o mês-base da simulação.');
  lastResult=M.calculate(source,state);renderResults(lastResult);renderPricing();renderContracts();return lastResult;
 }catch(e){lastResult=null;const hasRevenue=source.rows.filter(r=>r.type==='revenue').some(r=>Number(state.overrides[r.code]??r.amount)>0);$('error').textContent=hasRevenue?e.message:'';for(const id of ['revenueValue','oldValue','netValue','deltaValue'])$(id).textContent=hasRevenue?'Confira os dados':'Importe ou preencha';for(const id of ['waterfall','bars','comparisonRows','memorySummary','marginResults','meaning'])$(id).textContent='Resultado indisponível enquanto houver campos inválidos.';for(const id of ['deltaNote','oldNote','netNote'])$(id).textContent='Preencha os campos destacados para atualizar.';renderPricing();renderContracts();return null;}
}
function renderResults(r){
 const manager=state.mode==='manager',validated=state.mode==='validated';
 const period=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(state.period+'-01T12:00:00Z'));
 $('periodLabel').textContent='Mês simulado: '+period;
 $('revenueValue').textContent=money(r.revenue);$('oldValue').textContent=money(r.oldTax);$('netValue').textContent=money(r.net);$('deltaValue').textContent=(r.delta>0n?'+ ':'')+money(r.delta);
 $('deltaValue').className='value '+(r.delta>0n?'negative':'positive');
 $('deltaNote').textContent=(r.delta>0n?'Aumento':'Redução')+' de '+pct(r.delta<0n?-r.delta:r.delta,r.oldTax)+' sobre o PIS/Cofins comparado. Não é a carga tributária total.';
 $('oldNote').textContent=state.oldMode==='actual'?'Valor líquido informado por você; conferir com a apuração.':'Estimativa de '+state.oldRate.replace('.',',')+'% da receita, sem confirmação de recolhimento.';
 $('netTitle').textContent=validated&&r.pending?'Saldo parcial com créditos informados':'IBS/CBS líquido simulado';
 $('netNote').textContent=validated?(r.pending+' contas de crédito ainda pendentes. Não é imposto definitivo.'):'Créditos estimados pela mesma lógica da planilha. Não comprovados.';
 $('scopeNote').textContent=validated?'Simulação com créditos informados e '+r.pending+' contas da hipótese original ainda pendentes. A separação CBS/IBS foi preservada. Não é apuração oficial; faltam regras e tributos específicos de cada operação.':'Simulação, não guia de pagamento. Os créditos são hipóteses calculadas sobre despesas e ainda não foram comprovados por documentos fiscais. ISS/ICMS e outros tributos remanescentes não estão no comparativo principal.';
 $('modeHelp').textContent=manager?'Reproduz a alíquota combinada de 11,3% do gerente; não inventa a divisão CBS/IBS.':validated?'Só entram créditos com CBS, IBS e a conferência preenchidos. Pendências ficam explícitas.':'Alíquotas padrão de 2027 aplicadas à base simplificada da DRE. Mantém créditos estimados para comparar.';
 for(const id of ['cbs','ibsUF','ibsMun'])$(id).disabled=manager;
 $('oldRateWrap').hidden=state.oldMode==='actual';$('oldActualWrap').hidden=state.oldMode!=='actual';
 let flow=line('Base estimada da operação',r.base);
 if(manager)flow+=line('Débito IBS/CBS — 11,3% combinados',r.debit);else flow+=line('Débito de CBS — '+state.cbs.replace('.',',')+'%',r.taxes[0])+line('Débito de IBS estadual',r.taxes[1])+line('Débito de IBS municipal',r.taxes[2]);
 flow+=line(validated?'Créditos informados utilizáveis':'Créditos estimados da DRE',-r.usedCredit);
 flow+=line('Saldo líquido simulado',r.net,'total');
 const carry=r.carry.reduce((a,b)=>a+b,0n);if(carry)flow+=line('Crédito excedente, sem restituição presumida',carry);
 $('waterfall').innerHTML=flow;
 const max=r.oldTax>r.net?r.oldTax:r.net;$('bars').innerHTML=bar('PIS/Cofins de comparação',r.oldTax,max)+bar('IBS/CBS no cenário',r.net,max,true);
 $('meaning').textContent=validated?'As contas sem revisão não geram crédito no saldo parcial. Informe os documentos para completar o cenário.':'Com os mesmos custos e a hipótese de créditos da DRE, a diferença é '+money(r.delta)+'. Esse valor compara somente as parcelas exibidas; não representa uma mudança definitiva no lucro ou no preço dos contratos.';
 const managerResult=M.calculate(source,{...state,mode:'manager'});
 let updateRow;try{const updateResult=M.calculate(source,{...state,mode:'updated'});updateRow='<td class="money">'+percent(updateResult.totalRate)+'</td><td class="money">'+money(updateResult.net)+'</td>';}catch{updateRow='<td colspan="2">Informe as alíquotas de 2027 para comparar.</td>';}
 $('comparisonRows').innerHTML='<tr><td>Hipótese do gerente</td><td class="money">11,3%</td><td class="money">'+money(managerResult.net)+'</td></tr><tr><td>Alíquotas informadas de 2027</td>'+updateRow+'</tr>';
 const special=r.rows.filter(x=>x.sourceCredit&&x.review==='special').reduce((a,x)=>a+x.value,0n);
 $('findings').innerHTML='<ul class="checklist"><li><strong>'+money(r.payrollDifference)+'</strong> de diferença entre total e detalhe de pessoal. Custo selecionado: '+(state.payroll==='subtotal'?'total informado':'linhas detalhadas')+'.</li><li><strong>'+money(special)+'</strong> em despesas marcadas para revisão específica, incluindo diesel, leasing, seguros e aluguéis.</li><li>Valores negativos da base são preservados; confira estornos e ajustes.</li><li>O PIS/Cofins da planilha foi calculado a 3,65%. Use o valor real do fiscal quando disponível.</li></ul>';
 $('marginResults').innerHTML=r.complete?line('Custos da DRE considerados',r.cost)+line('Resultado gerencial anterior',r.oldMargin)+line('Resultado gerencial no cenário',r.newMargin)+'<small class="hint">Antes de IRPJ/CSLL. Despesas contábeis, juros e depreciação seguem a DRE. Não representa caixa disponível.</small>':'Informe os dois valores de demais tributos, inclusive zero quando efetivamente não houver, para exibir a comparação gerencial.';
 $('pendingLabel').textContent=r.pending+' de '+r.eligible+' contas da hipótese original pendentes';
 $('memorySummary').innerHTML='<div class="params"><div><span class="muted">Receita original</span><div class="bigvalue">'+money(r.original.revenue)+'</div></div><div><span class="muted">Saldo da planilha original</span><div class="bigvalue">'+money(r.original.net)+'</div></div></div><div class="divider"></div>'+line('Crédito original estimado (11,3%)',r.original.credits)+line('PIS/Cofins original estimado (3,65%)',r.original.old)+line('Diferença original',r.original.delta)+'<p class="muted">As fórmulas de origem foram conferidas na barra de fórmulas da planilha: D48 = SOMA(F3:F5); D49 = SOMA(F6:F45); D50 = D48 − D49; D52 = SOMA(D3:D5) × 3,65%; D54 = D50 − D52. Os valores foram preservados com quatro casas decimais até a exibição.</p>';
}
function renderAccounts(){
 const groups=[...new Set(source.rows.map(r=>r.type==='revenue'?'Receitas':r.group))];let html='';
 for(const group of groups){html+='<tr class="grouphead"><td colspan="4">'+esc(group)+'</td></tr>';for(const r of source.rows.filter(r=>(r.type==='revenue'?'Receitas':r.group)===group)){const val=state.overrides[r.code]??r.amount;html+='<tr><td>'+esc(r.name)+'<small>'+esc(r.code)+' · '+esc(r.cell)+'</small></td><td>'+(r.type==='subtotal'?'<span class="tag amber">Total alternativo</span>':esc(r.group))+'</td><td class="money">'+money(M.fixed(r.amount,4,true))+'</td><td class="money"><input aria-label="Valor de '+esc(r.name)+'" data-account="'+esc(r.code)+'" type="number" step="0.0001" '+(r.type==='revenue'?'min="0"':'')+' value="'+esc(val)+'"></td></tr>';}}
 $('accountRows').innerHTML=html;
 document.querySelectorAll('[data-account]').forEach(el=>{el.oninput=el.onchange=()=>{state.overrides[el.dataset.account]=el.value;calculate();};});
}
function renderCredits(){
 let html='';for(const r of source.rows.filter(r=>r.type==='cost')){
  const c=state.credits[r.code]??{cbs:'',ibs:'',documented:false};
  const note=r.note||(r.review==='special'?'Tratamento específico: conferir documento, fornecedor e elegibilidade.':r.sourceCredit?'A planilha presume crédito pleno; confirmar imposto do documento e elegibilidade.':'A planilha não atribui crédito a esta conta. Um eventual valor exige fundamentação e documentação próprias.');
  html+='<tr><td>'+esc(r.name)+'<small>'+esc(note)+'</small></td><td class="money">'+money(M.fixed(state.overrides[r.code]??r.amount,4,true))+'</td><td><input type="number" min="0" step="0.01" placeholder="Pendente" data-credit="'+esc(r.code)+'" data-tax="cbs" aria-label="Crédito CBS de '+esc(r.name)+'" value="'+esc(c.cbs)+'"></td><td><input type="number" min="0" step="0.01" placeholder="Pendente" data-credit="'+esc(r.code)+'" data-tax="ibs" aria-label="Crédito IBS de '+esc(r.name)+'" value="'+esc(c.ibs)+'"></td><td><label class="check"><input type="checkbox" data-reviewed="'+esc(r.code)+'" '+(c.documented?'checked':'')+'>Conferido</label></td></tr>';
 }
 $('creditRows').innerHTML=html;
 document.querySelectorAll('[data-credit]').forEach(el=>{el.oninput=el.onchange=()=>{const code=el.dataset.credit;if(!state.credits[code])state.credits[code]={cbs:'',ibs:'',documented:false};state.credits[code][el.dataset.tax]=el.value;calculate();};});
 document.querySelectorAll('[data-reviewed]').forEach(el=>{el.oninput=el.onchange=()=>{const code=el.dataset.reviewed;if(!state.credits[code])state.credits[code]={cbs:'',ibs:'',documented:false};state.credits[code].documented=el.checked;calculate();};});
}
function captureCreditInputs(){document.querySelectorAll('[data-credit]').forEach(el=>{const code=el.dataset.credit;if(!state.credits[code])state.credits[code]={cbs:'',ibs:'',documented:false};state.credits[code][el.dataset.tax]=el.value;});document.querySelectorAll('[data-reviewed]').forEach(el=>{state.credits[el.dataset.reviewed].documented=el.checked;});}
for(const id of fields){$(id).oninput=$(id).onchange=()=>{syncControls();calculate();};}
$('useValidated').onclick=()=>{captureCreditInputs();state.mode='validated';setControls();calculate();showPage('overview');};
function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime}));const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
function memory(){return {application:'Astrotur RTC mensal',version:3,exportedAt:new Date().toISOString(),dataset:source,state,contracts,priceSettings,result:lastResult};}
$('exportJson').onclick=()=>{calculate();download('astrotur-rtc-'+state.period+'.json',JSON.stringify(memory(),(_,v)=>typeof v==='bigint'?{unidade:'0.0001 BRL',valor:v.toString()}:v,2),'application/json');};
$('exportCsv').onclick=()=>{if(!calculate())return;const quote=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const rows=[['Codigo','Descricao','Tipo','Grupo','Original BRL','Cenario BRL','Credito CBS informado BRL','Credito IBS informado BRL','Conferido']];for(const r of source.rows){const c=state.credits[r.code]??{};rows.push([r.code,r.name,r.type,r.group,r.amount,state.overrides[r.code]??r.amount,c.cbs??'',c.ibs??'',c.documented?'Sim':'Nao']);}download('astrotur-contas-'+state.period+'.csv','\uFEFF'+rows.map(r=>r.map(quote).join(';')).join('\r\n'),'text/csv;charset=utf-8');};
$('save').onclick=saveCurrent;
function validateImported(input){
 if(!input||input.version!==2)throw Error('Selecione uma memória exportada por esta calculadora.');
 const next=M.defaults(source);for(const key of fields)if(typeof input[key]==='string')next[key]=input[key];
 if(!['updated','manager','validated'].includes(next.mode)||!['base','total'].includes(next.pricing)||!['actual','estimate'].includes(next.oldMode)||!['detail','subtotal'].includes(next.payroll)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(next.period))throw Error('Configuração inválida no arquivo.');
 for(const r of source.rows){const amount=input.overrides?.[r.code];if(amount!==undefined){M.fixed(amount,4,r.type!=='revenue');next.overrides[r.code]=String(amount);}const c=input.credits?.[r.code];if(c&&r.type==='cost'){for(const key of ['cbs','ibs'])if(c[key]!=='')M.fixed(c[key],2);next.credits[r.code]={cbs:String(c.cbs),ibs:String(c.ibs),documented:c.documented===true};}}
 for(const key of ['cbs','ibsUF','ibsMun','oldRate'])if(next[key]!==''&&M.fixed(next[key])>1000000n)throw Error('Alíquota fora do intervalo de 0% a 100%.');
 for(const key of ['oldActual','remainingOld','remainingNew'])if(next[key]!=='')M.fixed(next[key],2);
 return next;
}
for(const id of ['importJson','importBase'])$(id).onchange=()=>importFile($(id));
$('reset').onclick=()=>{state=M.defaults(source);priceSettings.confirmGross=false;priceSettings.confirmTaxes=false;setPriceControls();setControls();calculate();renderAccounts();renderCredits();try{localStorage.removeItem(storageKey);}catch{}status('Valores e parâmetros restaurados à base inicial. CBS atualizada de 2027 preservada; a hipótese antiga continua no seletor.');};
$('print').onclick=()=>{if(!calculate())return;const pages=[...document.querySelectorAll('[data-page]')],visibility=pages.map(x=>x.hidden);for(const page of pages)page.hidden=!['overview','repricing','contracts'].includes(page.dataset.page);const restore=()=>{pages.forEach((x,i)=>x.hidden=visibility[i]);window.removeEventListener('afterprint',restore);};window.addEventListener('afterprint',restore);window.print();restore();};

function formatUplift(value,revenue){return new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(value)*100/Number(revenue))+'%';}
function scenarioRates(){return [M.fixed(state.cbs),M.fixed(state.ibsUF)+M.fixed(state.ibsMun)];}
function scenarioCredits(r){return state.mode==='validated'?r.creditTotals:[r.creditTotals[0],r.creditTotals[1]+r.creditTotals[2]];}
function pricingInput(r){return {revenue:r.revenue,oldTax:r.oldTax,remainingOld:r.remainingOld,remainingNew:r.remainingNew,credits:scenarioCredits(r),rates:scenarioRates(),cost:r.cost,targetExtra:M.fixed(priceSettings.targetExtra,2)*100n};}
function renderPricing(){
 $('priceResults').replaceChildren();
 const missing=[];if(!lastResult)missing.push('Preencha receitas e parâmetros válidos na visão do mês.');
 if(state.mode==='manager')missing.push('Use um cenário com CBS e IBS separados.');
 if(state.oldMode!=='actual')missing.push('Informe o PIS/Cofins líquido real na visão do mês. A estimativa de 3,65% não fecha o preço.');
 if(!lastResult?.complete)missing.push('Informe os demais tributos dos cenários antigo e novo; zero também precisa ser conferido.');
 if(!priceSettings.confirmGross)missing.push('Confirme que a receita atual é o total cobrado do cliente.');
 if(!priceSettings.confirmTaxes)missing.push('Confirme a conferência dos tributos e os limites do modelo.');
 if(missing.length){$('priceRequirements').textContent=missing.join(' ');return;}
 try{
  const input=pricingInput(lastResult),result=P.solve(input),sensitivity=P.sensitivity(input);
  const quality=state.mode==='validated'?(lastResult.pending?'Créditos parcialmente revisados: '+lastResult.pending+' contas pendentes.':'Créditos informados pela equipe fiscal; revisar elegibilidade e período.'):'Créditos estimados sobre despesas: hipótese de sensibilidade, não comprovados.';
  $('priceRequirements').textContent=quality+' Os tributos remanescentes são valores líquidos fixos em reais. Nenhuma exclusão fiscal de base foi presumida.';
  let html='<div class="cards">'+[['Preço total atual',money(input.revenue)],['Preço total alvo',money(result.total)],['Variação no preço',formatUplift(result.difference,input.revenue)],['Diferença mensal',money(result.difference)]].map(([label,value])=>'<div class="metric"><label>'+label+'</label><div class="value">'+value+'</div></div>').join('')+'</div>';
  html+='<div class="panel"><h2>Preservação do resultado</h2>'+line('Resultado atual antes de IRPJ/CSLL',result.oldResult)+line('Resultado no preço alvo',result.newResult)+line('Débitos novos de CBS + IBS',result.debits[0]+result.debits[1])+line('Créditos utilizáveis no preço alvo',result.used[0]+result.used[1])+line('Crédito excedente sem restituição presumida',result.carry[0]+result.carry[1])+'<p class="muted">Não se soma a nova alíquota ao percentual do contrato. O preço é resolvido com o imposto por fora, respeitando o limite de utilização dos créditos.</p></div>';
  html+='<div class="panel"><h2>Sensibilidade dos créditos</h2><div class="tablewrap"><table><thead><tr><th>Hipótese</th><th class="money">Preço alvo</th><th class="money">Variação</th><th class="money">Em contrato de R$ 100 mil</th></tr></thead><tbody>'+sensitivity.map(x=>'<tr><td>'+x.name+'</td><td class="money">'+money(x.total)+'</td><td class="money">'+formatUplift(x.difference,input.revenue)+'</td><td class="money">'+money(1000000000n+x.deltaPer100k)+'</td></tr>').join('')+'</tbody></table></div><p class="muted">As hipóteses reduzem créditos já informados ou estimados, mantendo os demais parâmetros. Não representam probabilidades.</p></div>';
  const uplift=M.fixed(priceSettings.testUplift,2,true);if(uplift<=-10000n)throw Error('O reajuste de teste precisa ser maior que −100%.');
  const testedTotal=M.rounded(input.revenue*(10000n+uplift),10000n),testedBase=M.rounded(testedTotal*1000000n,1000000n+input.rates[0]+input.rates[1]);
  const debts=input.rates.map(r=>M.rounded(testedBase*r,1000000n));
  const netTax=debts.reduce((sum,d,i)=>sum+(d>input.credits[i]?d-input.credits[i]:0n),0n);
  const testedResult=testedTotal-netTax-input.remainingNew-input.cost;
  html+='<div class="panel"><h2>Seu reajuste em teste: '+esc(priceSettings.testUplift)+'%</h2>'+line('Preço total ao cliente',testedTotal)+line('Resultado no preço testado',testedResult)+line('Variação do resultado frente ao atual',testedResult-result.oldResult)+'</div>';
  $('priceResults').innerHTML=html;
 }catch(e){$('priceRequirements').textContent=e.message;}
}
for(const id of ['targetExtra','testUplift','confirmGross','confirmTaxes']){
 $(id).oninput=$(id).onchange=()=>{priceSettings[id]=$(id).type==='checkbox'?$(id).checked:$(id).value;renderPricing();};
}
function setPriceControls(){for(const id of ['targetExtra','testUplift'])$(id).value=priceSettings[id];for(const id of ['confirmGross','confirmTaxes'])$(id).checked=priceSettings[id];}

const contractFields={Name:'name',Type:'type',Revenue:'revenue',Cost:'cost',OldTax:'oldTax',RemainingOld:'remainingOld',RemainingNew:'remainingNew',CreditCBS:'creditCBS',CreditIBS:'creditIBS'};
function clearContract(){$('contractForm').reset();$('contractId').value='';}
$('clearContract').onclick=clearContract;
$('contractForm').onsubmit=event=>{
 event.preventDefault();
 try{
  if(!$('contractForm').reportValidity())return;
  const c={id:$('contractId').value||crypto.randomUUID()};for(const [id,key] of Object.entries(contractFields))c[key]=$('contract'+id).value.trim();
  if(!c.name)throw Error('Informe o nome do contrato.');P.contractInput(c,scenarioRates());
  const index=contracts.findIndex(x=>x.id===c.id);if(index<0){if(contracts.length>=200)throw Error('Limite de 200 contratos por cenário.');contracts.push(c);}else contracts[index]=c;
  clearContract();renderContracts();status('Contrato atualizado no cenário. Use “Salvar cenário” ou exporte para guardar.');
 }catch(e){$('error').textContent=e.message;}
};
function renderContracts(){
 let html='',revenue=0n,target=0n,failed=0,creditCBS=0n,creditIBS=0n;
 for(const c of contracts){let values;
  try{if(state.mode==='manager')throw Error('Escolha cenário com CBS e IBS separados.');const input=P.contractInput(c,scenarioRates()),r=P.solve(input);revenue+=input.revenue;target+=r.total;creditCBS+=input.credits[0];creditIBS+=input.credits[1];values='<td class="money">'+money(input.revenue)+'</td><td class="money">'+money(r.total)+'</td><td class="money">'+formatUplift(r.difference,input.revenue)+'</td><td class="money">'+money(r.oldResult)+'</td>';}
  catch(e){failed++;values='<td colspan="4">'+esc(e.message)+'</td>';}
  html+='<tr><td>'+esc(c.name)+'<small>'+esc(c.type)+'</small></td>'+values+'<td><button data-edit-contract="'+esc(c.id)+'">Editar</button> <button class="danger" data-delete-contract="'+esc(c.id)+'">Excluir</button></td></tr>';
 }
 $('contractRows').innerHTML=html||'<tr><td colspan="6">Nenhum contrato cadastrado. Preencha os números próprios de cada contrato no formulário acima.</td></tr>';
 const excess=lastResult&&state.mode!=='manager'&&(creditCBS>scenarioCredits(lastResult)[0]||creditIBS>scenarioCredits(lastResult)[1]);
 $('contractSummary').textContent=contracts.length+' contratos · receita informada '+money(revenue)+' · receita alvo '+money(target)+(failed?' · '+failed+' com pendências':'')+(excess?' · Atenção: os créditos atribuídos aos contratos excedem os créditos do cenário mensal. Confira a alocação.':'')+'. Os créditos não são rateados automaticamente; evite duplicá-los entre contratos.';
 document.querySelectorAll('[data-edit-contract]').forEach(el=>el.onclick=()=>{const c=contracts.find(x=>x.id===el.dataset.editContract);$('contractId').value=c.id;for(const [id,key] of Object.entries(contractFields))$('contract'+id).value=c[key];$('contractConfirmed').checked=false;$('contractName').focus();});
 document.querySelectorAll('[data-delete-contract]').forEach(el=>el.onclick=()=>{contracts=contracts.filter(c=>c.id!==el.dataset.deleteContract);renderContracts();status('Contrato removido do cenário atual. Cenários salvos continuam preservados.');});
}
$('exportContracts').onclick=()=>{try{const q=x=>'"'+String(x??'').replace(/"/g,'""')+'"';const rows=[['Contrato','Tipo','Receita atual BRL','Custos BRL','PIS Cofins BRL','Demais antigos BRL','Demais novos BRL','Credito CBS BRL','Credito IBS BRL','Preco alvo BRL','Variacao percentual']];for(const c of contracts){const input=P.contractInput(c,scenarioRates()),r=P.solve(input);rows.push([c.name,c.type,c.revenue,c.cost,c.oldTax,c.remainingOld,c.remainingNew,c.creditCBS,c.creditIBS,(Number(r.total)/10000).toFixed(2),formatUplift(r.difference,input.revenue)]);}download('astrotur-contratos-'+state.period+'.csv','\uFEFF'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv;charset=utf-8');}catch(e){$('error').textContent=e.message;}};

function validateDataset(input){
 if(!input||!Array.isArray(input.rows)||input.rows.length>300||input.rows.length<2)throw Error('Base sem estrutura de contas válida.');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.period))throw Error('Mês-base inválido no arquivo.');
 const codes=new Set();
 const rows=input.rows.map(row=>{
  const code=String(row.code),type=String(row.type);
  if(!/^[A-Za-z0-9_.-]{1,60}$/.test(code)||['__proto__','constructor','prototype'].includes(code)||codes.has(code)||!['revenue','cost','subtotal'].includes(type))throw Error('Código duplicado ou estrutura inválida na base.');
  codes.add(code);M.fixed(row.amount,4,type!=='revenue');
  return {code,type,name:String(row.name??'Conta').slice(0,120),group:String(row.group??'Outras contas').slice(0,60),cell:String(row.cell??'Importação').slice(0,40),amount:String(row.amount),sourceCredit:type==='cost'&&row.sourceCredit===true,review:row.review==='special'?'special':undefined,note:String(row.note??'').slice(0,500)};
 });
 if(rows.filter(r=>r.type==='subtotal').length!==1||!rows.some(r=>r.type==='revenue'))throw Error('A base precisa de receitas e de um único subtotal alternativo de pessoal.');
 return {period:input.period,rows,source:{name:String(input.source?.name??'Base importada').slice(0,160),retrieved:String(input.source?.retrieved??'').slice(0,30)},reference:{}};
}
function validateContracts(input){
 if(!Array.isArray(input)||input.length>200)throw Error('Lista de contratos inválida.');
 const ids=new Set();return input.map(row=>{
  const c={id:String(row.id??crypto.randomUUID())};if(!/^[A-Za-z0-9-]{1,80}$/.test(c.id)||ids.has(c.id))throw Error('Contrato duplicado ou inválido.');ids.add(c.id);
  c.name=String(row.name??'Contrato').slice(0,120);c.type=['Municipal','Intermunicipal'].includes(row.type)?row.type:'Municipal';
  for(const key of ['revenue','cost','oldTax','remainingOld','remainingNew','creditCBS','creditIBS']){c[key]=String(row[key]??'');M.fixed(c[key],2);}
  return c;
 });
}
function applyBundle(bundle){
 if(!bundle||typeof bundle!=='object')throw Error('Arquivo inválido.');
 const oldSource=source;
 try{
  const dataset=bundle.dataset??(Array.isArray(bundle.rows)?bundle:null);
  if(dataset)source=validateDataset(dataset);
  const imported=bundle.state??(bundle.version===2?bundle:M.defaults(source));
  const next=validateImported(imported);
  const nextContracts=validateContracts(bundle.contracts??[]);
  const settings={targetExtra:'0',testUplift:'0',confirmGross:false,confirmTaxes:false};
  if(bundle.priceSettings){for(const k of ['targetExtra','testUplift']){const value=String(bundle.priceSettings[k]??'0');M.fixed(value,2,k==='testUplift');settings[k]=value;}}
  // As confirmações fiscais são renovadas ao importar ou abrir uma cópia.
  state=next;contracts=nextContracts;priceSettings=settings;setControls();setPriceControls();calculate();renderAccounts();renderCredits();renderScenarios();updateDatasetLabel();
 }catch(e){source=oldSource;throw e;}
}
async function importFile(input){
 try{const file=input.files[0];if(!file)return;if(file.size>2000000)throw Error('Arquivo acima de 2 MB.');const parsed=JSON.parse(await file.text());applyBundle(parsed);showPage('overview');status('Base carregada somente neste navegador. Valores importados não foram enviados ao servidor. Confira tributos e créditos antes de usar o reajuste.');}
 catch(e){$('error').textContent=e.message;}finally{input.value='';}
}
function updateDatasetLabel(){$('datasetName').textContent=source.source.name+' · '+source.rows.length+' contas';}
function saveCurrent(){try{calculate();localStorage.setItem(storageKey,JSON.stringify({...memory(),result:undefined}));status('Cenário atual salvo neste navegador. Exporte uma cópia para backup ou outro computador.');}catch(e){status('Não foi possível salvar neste navegador. Exporte o arquivo JSON para guardar o cenário.');}}
function saveNamed(){try{calculate();const name=$('scenarioName').value.trim();if(!name)throw Error('Dê um nome ao cenário na seção “Cenários salvos”.');const entry={id:crypto.randomUUID(),name,savedAt:new Date().toISOString(),bundle:{...memory(),result:undefined}};if(savedScenarios.length>=20)throw Error('Limite de 20 cenários. Exporte e remova uma cópia antiga para continuar.');const next=[...savedScenarios,entry];localStorage.setItem(scenariosKey,JSON.stringify(next));savedScenarios=JSON.parse(JSON.stringify(next));renderScenarios();status('Cenário salvo com o nome “'+name+'”, somente neste navegador.');}catch(e){$('error').textContent=e.message;}}
$('saveNamed').onclick=saveNamed;$('exportJsonAll').onclick=()=>$('exportJson').click();
function renderScenarios(){
 let html='';for(const entry of savedScenarios){let values;try{const r=M.calculate(entry.bundle.dataset,entry.bundle.state);values='<td>'+esc(entry.bundle.state.period)+'</td><td class="money">'+money(r.revenue)+'</td><td class="money">'+money(r.net)+'</td><td class="money">'+money(r.delta)+'</td>';}catch{values='<td colspan="4">Revisão de parâmetros necessária</td>';}
  html+='<tr><td>'+esc(entry.name)+'<small>'+esc(new Date(entry.savedAt).toLocaleString('pt-BR'))+'</small></td>'+values+'<td><button data-load-scenario="'+esc(entry.id)+'">Abrir</button> <button data-remove-scenario="'+esc(entry.id)+'" class="danger">Excluir cópia</button></td></tr>';
 }
 $('scenarioRows').innerHTML=html||'<tr><td colspan="6">Nenhum cenário nomeado salvo. O botão no topo salva apenas a sessão atual.</td></tr>';
 document.querySelectorAll('[data-load-scenario]').forEach(el=>el.onclick=()=>{try{const entry=savedScenarios.find(x=>x.id===el.dataset.loadScenario);applyBundle(entry.bundle);$('scenarioName').value=entry.name;showPage('overview');status('Cenário aberto. As confirmações fiscais do preço precisam ser renovadas.');}catch(e){$('error').textContent=e.message;}});
 document.querySelectorAll('[data-remove-scenario]').forEach(el=>el.onclick=()=>{try{const next=savedScenarios.filter(x=>x.id!==el.dataset.removeScenario);localStorage.setItem(scenariosKey,JSON.stringify(next));savedScenarios=next;renderScenarios();status('Cópia nomeada removida. O cenário atual continua aberto.');}catch{status('Não foi possível remover a cópia local.');}});
}
$('addAccountForm').onsubmit=event=>{event.preventDefault();try{if(!$('addAccountForm').reportValidity())return;const type=$('accountType').value,amount=$('accountAmount').value;M.fixed(amount,4,type!=='revenue');if(source.rows.length>=300)throw Error('Limite de 300 contas por base.');const code='custom-'+crypto.randomUUID();source.rows.push({code,name:$('accountName').value.trim(),type,group:$('accountGroup').value.trim(),cell:'Nova conta',amount:'0.0000',sourceCredit:type==='cost'&&$('accountEligible').checked});state.overrides[code]=amount;renderAccounts();renderCredits();calculate();status('Conta adicionada ao cenário. Salve ou exporte para guardar.');}catch(e){$('error').textContent=e.message;}};

try{const list=JSON.parse(localStorage.getItem(scenariosKey)||'[]');if(Array.isArray(list)&&list.length<=20)savedScenarios=list.filter(x=>typeof x.name==='string'&&/^[A-Za-z0-9-]+$/.test(x.id));}catch{}
setControls();setPriceControls();calculate();renderAccounts();renderCredits();renderScenarios();updateDatasetLabel();
try{const saved=localStorage.getItem(storageKey);if(saved)applyBundle(JSON.parse(saved));}catch{status('A cópia salva não pôde ser aberta. Importe um arquivo JSON válido.');}
fetch('calculadora/dados-abertos/versao',{signal:AbortSignal.timeout(90000)}).then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>{$('connectionStatus').textContent='Motor oficial conectado · versão '+data.versaoApp+' · banco '+data.versaoDb;}).catch(()=>{$('connectionStatus').textContent='Motor oficial iniciando ou indisponível. A simulação mensal continua funcionando localmente.';});

