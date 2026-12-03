import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { clientComponent, clientModule } from "./helpers/client-component";
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;

function panel(fetchImpl:any){
 const css=new Proxy({},{get:(_t,k)=>String(k)});
 const lib=clientModule('../../src/lib/admin-sales.ts',{}, {Intl,fetch:fetchImpl});
 const ui=clientModule('../../src/app/admin/subscriptions/ui.tsx',{'./sales.module.css':css,'@/lib/admin-sales':lib},{fetch:fetchImpl});
 return clientComponent('../../src/app/admin/subscriptions/BusinessPanel.tsx',{'./ui':ui,'@/lib/admin-sales':lib},{fetch:fetchImpl});
}
test('Business sales stays in read-only existing panel; Live default, isolated Test totals and backend pagination',async()=>{
 const calls:any[]=[];
 const Panel=panel(async(url:string,init:any)=>{
  calls.push({url,init});const q=new URL(url,'http://fixture').searchParams;
  return {ok:true,json:async()=>({ok:true,sourceReady:true,mode:q.get('mode'),status:q.get('status')||'all',page:Number(q.get('page')),pageSize:25,total:26,
   totals:[{currency:'EUR',payments:26,gross:2450,refunds:100,net:2350,partialRefunds:1,disputes:1}],
   rows:[{id:1,organizationName:'Scuola sintetica',organizationId:'org-fixture',organizationType:'education',orderId:'order-fixture',sourceType:'invoice',quantity:5,purchasedCapacity:5,assignments:2,reservations:1,unassignedCapacity:2,currency:'EUR',paidMinor:2450,refundedMinor:100,netMinor:2350,partialRefund:true,disputeState:'open',disputed:true,subscriptionStatus:'past_due',inGrace:true,stripeReference:'in_fixture'}]})};
 });
 let r!:ReactTestRenderer;await act(async()=>{r=create(<Panel token="synthetic-token"/>);});
 assert.match(calls[0].url,/mode=live/);assert.equal(calls[0].init.headers.Authorization,'Bearer synthetic-token');
 const mode=r.root.findAllByType('select')[0];await act(async()=>mode.props.onChange({target:{value:'test'}}));
 assert.match(calls.at(-1).url,/mode=test/);
 assert.match(JSON.stringify(r.toJSON()),/Tolleranza rinnovo 72 ore/);assert.match(JSON.stringify(r.toJSON()),/23,50/);
 const next=r.root.findAllByType('button').find(b=>String(b.props.children).includes('Successiva'))!;
 await act(async()=>next.props.onClick());assert.match(calls.at(-1).url,/page=2/);
 const status=r.root.findAllByType('select')[1];await act(async()=>status.props.onChange({target:{value:'dispute_lost'}}));
 assert.match(calls.at(-1).url,/status=dispute_lost/);assert.match(calls.at(-1).url,/page=1/);
 assert(calls.every(c=>!c.init.method||c.init.method==='GET'));assert.equal(r.root.findAllByType('button').length,3);
 await act(async()=>r.unmount());
});
test('unmigrated registry is explicitly unavailable rather than showing zero Live revenue',async()=>{
 const Panel=panel(async()=>({ok:true,json:async()=>({sourceReady:false,mode:'live',status:'all',page:1,total:0,totals:[],rows:[]})}));
 let r!:ReactTestRenderer;await act(async()=>{r=create(<Panel token="synthetic-token"/>);});
 assert.match(JSON.stringify(r.toJSON()),/migrazione Business billing richiesta/);assert.equal(r.root.findAllByType('table').length,0);
 await act(async()=>r.unmount());
});
