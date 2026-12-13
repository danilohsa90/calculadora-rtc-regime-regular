/* Simulação gerencial: não emite documentos, DARF ou apuração oficial. */
(function(root){
 'use strict';
 const UNIT=10000n, RATE=1000000n;
 function fixed(value,digits=4,signed=false){
  const text=String(value??'').trim().replace(',','.');
  if(!new RegExp('^'+(signed?'-?':'')+'\\d+(?:\\.\\d{1,'+digits+'})?$').test(text))throw Error('Preencha um valor válido com até '+digits+' casas decimais.');
  const negative=text.startsWith('-');const [whole,fraction='']=text.replace('-','').split('.');
  const result=BigInt(whole)*10n**BigInt(digits)+BigInt(fraction.padEnd(digits,'0'));
  if(result>999999999999999n)throw Error('Valor acima do limite da calculadora.');
  return negative?-result:result;
 }
 function rounded(a,b){return a<0n?-((-a+b/2n)/b):(a+b/2n)/b}
 function rate(value){const n=fixed(value);if(n>RATE)throw Error('As alíquotas devem estar entre 0% e 100%.');return n}
 const sum=a=>a.reduce((x,y)=>x+y,0n);
 const min=(a,b)=>a<b?a:b;
 function defaults(data){return {version:2,period:data.period,mode:'validated',pricing:'total',cbs:'10.4',ibsUF:'0.05',ibsMun:'0.05',oldMode:'actual',oldRate:'3.65',oldActual:'',remainingOld:'',remainingNew:'',payroll:'detail',overrides:{},credits:{}}}
 function calculate(data,state){
  if(!['updated','manager','validated'].includes(state.mode))throw Error('Selecione um cenário.');
  const rows=data.rows.map(r=>({...r,value:fixed(state.overrides[r.code]??r.amount,4,r.type!=='revenue')}));
  const revenue=sum(rows.filter(r=>r.type==='revenue').map(r=>r.value));
  if(revenue<=0n)throw Error('O faturamento precisa ser maior que zero.');
  const allCosts=rows.filter(r=>r.type==='cost');
  const payrollDetails=sum(allCosts.filter(r=>r.group==='Pessoal').map(r=>r.value));
  const payrollTotal=rows.find(r=>r.type==='subtotal').value;
  const cost=sum(allCosts.map(r=>r.value))+(state.payroll==='subtotal'?payrollTotal-payrollDetails:0n);
  const sourceRevenue=sum(data.rows.filter(r=>r.type==='revenue').map(r=>fixed(r.amount)));
  const sourceCreditBase=sum(data.rows.filter(r=>r.sourceCredit).map(r=>fixed(r.amount,4,true)));
  const original={revenue:sourceRevenue,debit:rounded(sourceRevenue*113000n,RATE),credits:rounded(sourceCreditBase*113000n,RATE)};
  original.net=original.debit-original.credits; original.old=rounded(sourceRevenue*36500n,RATE);original.delta=original.net-original.old;
  const rates=state.mode==='manager'?[113000n]:[rate(state.cbs),rate(state.ibsUF),rate(state.ibsMun)];
  const totalRate=sum(rates);
  const base=state.pricing==='total'?rounded(revenue*RATE,RATE+totalRate):revenue;
  const taxes=rates.map(r=>rounded(base*r,RATE));const debit=sum(taxes);
  const invoice=state.pricing==='total'?revenue:revenue+debit;
  const eligible=allCosts.filter(r=>r.sourceCredit);
  const creditBase=sum(eligible.map(r=>r.value));
  const estimatedCredits=rates.map(r=>rounded(creditBase*r,RATE));
  const pending=eligible.filter(r=>{const c=state.credits[r.code];return !c||c.cbs===''||c.ibs===''||!c.documented;});
  let creditTotals=estimatedCredits,used,carry,payable;
  if(state.mode==='validated'){
   creditTotals=[0n,0n];
   for(const row of allCosts){const c=state.credits[row.code];if(c&&c.documented&&c.cbs!==''&&c.ibs!==''){creditTotals[0]+=fixed(c.cbs,2)*100n;creditTotals[1]+=fixed(c.ibs,2)*100n;}}
   const debt=[taxes[0],taxes[1]+taxes[2]];
   used=debt.map((d,i)=>min(d,creditTotals[i]));carry=creditTotals.map((c,i)=>c-used[i]);payable=debt.map((d,i)=>d-used[i]);
  }else{
   used=taxes.map((d,i)=>min(d,creditTotals[i]));carry=creditTotals.map((c,i)=>c-used[i]);payable=taxes.map((d,i)=>d-used[i]);
  }
  const net=sum(payable),credit=sum(creditTotals),usedCredit=sum(used);
  const oldTax=state.oldMode==='actual'?fixed(state.oldActual,2)*100n:rounded(revenue*rate(state.oldRate),RATE);
  const remainingOld=state.remainingOld===''?null:fixed(state.remainingOld,2)*100n;
  const remainingNew=state.remainingNew===''?null:fixed(state.remainingNew,2)*100n;
  const complete=remainingOld!==null&&remainingNew!==null;
  const oldMargin=complete?revenue-cost-oldTax-remainingOld:null;
  const newMargin=complete?invoice-cost-net-remainingNew:null;
  return {rows,revenue,base,invoice,taxes,debit,rates,totalRate,credit,usedCredit,creditTotals,payable,net,carry,cost,payrollDetails,payrollTotal,payrollDifference:payrollTotal-payrollDetails,oldTax,delta:net-oldTax,original,creditBase,pending:pending.length,eligible:eligible.length,oldMargin,newMargin,complete,remainingOld,remainingNew,scope:state.mode==='validated'?'CRÉDITOS INFORMADOS; REVISÃO FISCAL NECESSÁRIA':'CRÉDITOS ESTIMADOS; SIMULAÇÃO GERENCIAL'};
 }
 const api={calculate,defaults,fixed,rounded};if(typeof module!=='undefined')module.exports=api;root.MonthlyRTC=api;
})(typeof globalThis!=='undefined'?globalThis:window);
