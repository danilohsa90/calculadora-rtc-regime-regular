const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'../../src/main/resources/static');
const dom=new JSDOM(fs.readFileSync(path.join(root,'astrotur.html'),'utf8'),{url:'https://astrotur-rtc-api.onrender.com/api/astrotur.html',runScripts:'outside-only'});
const w=dom.window,document=w.document;
const evaluate=code=>require('node:vm').runInContext(code,dom.getInternalVMContext());
w.fetch=async()=>({ok:true,json:async()=>({versaoApp:'1.7.3',versaoDb:'V0074'})});w.AbortSignal=global.AbortSignal;
for(const file of ['model.js','pricing.js','app.js'])evaluate(fs.readFileSync(path.join(root,'gestao',file),'utf8'));
assert.equal(document.querySelectorAll('[data-nav]').length,8);assert.equal(document.querySelectorAll('[data-page]').length,8);
assert.equal(document.getElementById('error').textContent,'');assert.match(document.getElementById('revenueValue').textContent,/Importe/);
const data=JSON.parse(fs.readFileSync(path.join(root,'gestao/template-data.json')));
data.source.name='Exemplo fictício para teste';data.rows.find(r=>r.type==='revenue').amount='100000';
const fuel=data.rows.find(r=>r.type==='cost'&&r.sourceCredit);fuel.amount='30000';
const payroll=data.rows.find(r=>r.type==='cost'&&r.group==='Pessoal');payroll.amount='40000';data.rows.find(r=>r.type==='subtotal').amount='41000';
const state={...w.MonthlyRTC.defaults(data),oldActual:'3650',remainingOld:'0',remainingNew:'0'};
w.testBundle={version:3,dataset:data,state,contracts:[]};evaluate('applyBundle(testBundle)');
assert.match(document.getElementById('revenueValue').textContent,/100\.000,00/);
assert.equal(document.getElementById('error').textContent,'');
evaluate("priceSettings.confirmGross=true;priceSettings.confirmTaxes=true;renderPricing()");
assert.match(document.getElementById('priceResults').textContent,/106\.466,75/);
assert.match(document.getElementById('priceRequirements').textContent,/pendentes/);
document.getElementById('scenarioName').value='Cenário A';document.getElementById('saveNamed').onclick();
const saved=JSON.parse(w.localStorage.getItem('astrotur-scenarios-v3'));assert.equal(saved.length,1);
evaluate("state.overrides[source.rows.find(r=>r.type==='revenue').code]='200000';calculate()");
assert.match(document.getElementById('revenueValue').textContent,/200\.000,00/);
const savedAfter=evaluate('savedScenarios[0].bundle');assert.equal(savedAfter.state.overrides[data.rows.find(r=>r.type==='revenue').code],undefined);
document.querySelector('[data-load-scenario]').onclick();assert.match(document.getElementById('revenueValue').textContent,/100\.000,00/);assert.equal(document.getElementById('confirmGross').checked,false);
for(const [key,value] of Object.entries({Name:'Contrato fictício',Type:'Municipal',Revenue:'100000',Cost:'70000',OldTax:'3650',RemainingOld:'0',RemainingNew:'0',CreditCBS:'0',CreditIBS:'0'}))document.getElementById('contract'+key).value=value;
document.getElementById('contractConfirmed').checked=true;document.getElementById('contractForm').onsubmit({preventDefault(){}});
assert.match(document.getElementById('contractRows').textContent,/106\.466,75/);
document.getElementById('save').onclick();const session=JSON.parse(w.localStorage.getItem('astrotur-system-v3'));assert.equal(session.contracts.length,1);assert.ok(session.dataset.rows.length);
evaluate("state.oldActual='';calculate()");document.getElementById('save').onclick();assert.equal(JSON.parse(w.localStorage.getItem('astrotur-system-v3')).state.oldActual,''); // rascunhos incompletos não se perdem
const invalid=structuredClone(data);invalid.rows[1].code=invalid.rows[0].code;w.invalid=invalid;
assert.throws(()=>evaluate('applyBundle({dataset:invalid,state:testBundle.state})'));
assert.equal(evaluate('source.rows[0].code'),data.rows[0].code); // importação rejeitada não substitui a base
const safe=structuredClone(data);safe.rows[0].name='<img src=x onerror=alert(1)>';safe.rows[0].cell='<img src=x>';w.safe=safe;evaluate('applyBundle({dataset:safe,state:testBundle.state})');assert.equal(document.querySelectorAll('#accountRows img').length,0);
for(const el of document.querySelectorAll('[data-nav]')){el.onclick();assert.equal(document.querySelectorAll('[data-page]:not([hidden])').length,1);}
dom.window.close();console.log('OK: oito módulos, importação, preço, contrato, cenários independentes, rascunho e rejeição de base inválida.');
