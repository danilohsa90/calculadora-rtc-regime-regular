const assert=require('node:assert/strict');
const M=require('../../src/main/resources/static/gestao/model.js');
const P=require('../../src/main/resources/static/gestao/pricing.js');
const source={period:'2026-09',rows:[
 {code:'rev',type:'revenue',group:'Receita',name:'Receita fictícia',amount:'100000',sourceCredit:false},
 {code:'fuel',type:'cost',group:'Operação',name:'Combustível fictício',amount:'30000',sourceCredit:true},
 {code:'payroll',type:'cost',group:'Pessoal',name:'Pessoal fictício',amount:'40000',sourceCredit:false},
 {code:'subtotal',type:'subtotal',group:'Pessoal',name:'Subtotal fictício',amount:'41000',sourceCredit:false}
]};
const state={...M.defaults(source),oldMode:'actual',oldActual:'3650',remainingOld:'2000',remainingNew:'2000'};
let r=M.calculate(source,state);
assert.equal(r.pending,1);assert.equal(r.credit,0n);assert.equal(r.net,95022625n); // preço final dividido por 1,105
const cbs={...state,credits:{fuel:{cbs:'999999',ibs:'0',documented:true}}};
r=M.calculate(source,cbs);assert.equal(r.payable[0],0n);assert.ok(r.payable[1]>0n);assert.ok(r.carry[0]>0n);
const input={revenue:1000000000n,oldTax:36500000n,remainingOld:0n,remainingNew:0n,credits:[0n,0n],rates:[104000n,1000n],cost:700000000n};
const noCredits=P.solve(input);assert.equal(noCredits.total,1064667500n);assert.equal(noCredits.newResult,noCredits.oldResult);
const fullCredit=P.solve({...input,credits:[999999999999n,999999999999n]});assert.ok(fullCredit.total<input.revenue);assert.ok(fullCredit.carry[0]>0n);assert.ok(fullCredit.newResult>=fullCredit.oldResult);
const cbsExcess=P.solve({...input,credits:[999999999999n,0n]});assert.equal(cbsExcess.payable[0],0n);assert.ok(cbsExcess.payable[1]>0n);
const sensitivity=P.sensitivity({...input,credits:[20000000n,1000000n]});assert.ok(sensitivity[0].total<sensitivity[1].total);assert.ok(sensitivity[1].total<sensitivity[2].total);
const higherCosts=P.solve({...input,cost:800000000n});assert.equal(higherCosts.total,noCredits.total); // preservar mesmo resultado anterior, mantendo custos constantes
const extra=P.solve({...input,targetExtra:10000000n});assert.ok(extra.newResult>=extra.oldResult+10000000n);
assert.throws(()=>P.solve({...input,revenue:0n}));assert.throws(()=>P.contractInput({revenue:''},input.rates));
assert.throws(()=>M.calculate(source,{...state,cbs:'101'}));
console.log('OK: imposto por fora, créditos por tributo, excedentes, preço e meta de resultado.');
