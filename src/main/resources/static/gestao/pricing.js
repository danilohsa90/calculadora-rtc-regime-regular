/* Sensibilidade gerencial de preço. Não substitui base fiscal por documento. */
(function(root){
 'use strict';
 const M=typeof module!=='undefined'?require('./model.js'):root.MonthlyRTC;
 const RATE=1000000n,UNIT=10000n;
 const min=(a,b)=>a<b?a:b;
 function solve({revenue,oldTax,remainingOld,remainingNew,credits,rates,cost=0n,targetExtra=0n}){
  if(revenue<=0n)throw Error('Informe uma receita atual maior que zero.');
  if(credits.length!==2||rates.length!==2||[...credits,...rates].some(x=>x<0n))throw Error('Créditos ou alíquotas inválidos.');
  const target=revenue-oldTax-remainingOld+remainingNew+targetExtra;
  if(target<=0n)throw Error('A receita líquida alvo precisa ser positiva. Confira tributos e meta.');
  function at(base){const debits=rates.map(r=>M.rounded(base*r,RATE));const used=debits.map((d,i)=>min(d,credits[i]));return {base,debits,used,net:base+used[0]+used[1]};}
  let low=0n,high=target;
  while(low<high){const middle=(low+high)/2n;if(at(middle).net>=target)high=middle;else low=middle+1n;}
  const result=at(low);
  const total=result.base+result.debits[0]+result.debits[1];
  const payable=result.debits.map((d,i)=>d-result.used[i]);
  const oldResult=revenue-oldTax-remainingOld-cost;
  const newResult=total-payable[0]-payable[1]-remainingNew-cost;
  return {...result,total,payable,oldResult,newResult,difference:total-revenue,
   carry:credits.map((c,i)=>c-result.used[i]),
   upliftBasisPoints:M.rounded((total-revenue)*10000n,revenue),
   deltaPer100k:M.rounded((total-revenue)*100000n*UNIT,revenue)};
 }
 function sensitivity(input){return [
  {name:'Créditos do cenário',factor:100},
  {name:'Metade dos créditos',factor:50},
  {name:'Sem créditos',factor:0}
 ].map(x=>({...x,...solve({...input,credits:input.credits.map(c=>M.rounded(c*BigInt(x.factor),100n))})}));}
 function contractInput(c,rates){
  for(const key of ['revenue','oldTax','remainingOld','remainingNew','creditCBS','creditIBS','cost'])if(c[key]==='')throw Error('Preencha receita, custos, tributos e créditos; use zero quando conferido.');
  const amount=k=>M.fixed(c[k],2)*100n;
  return {revenue:amount('revenue'),oldTax:amount('oldTax'),remainingOld:amount('remainingOld'),remainingNew:amount('remainingNew'),credits:[amount('creditCBS'),amount('creditIBS')],cost:amount('cost'),rates};
 }
 const api={solve,sensitivity,contractInput};if(typeof module!=='undefined')module.exports=api;root.AstroturPricing=api;
})(typeof globalThis!=='undefined'?globalThis:window);
