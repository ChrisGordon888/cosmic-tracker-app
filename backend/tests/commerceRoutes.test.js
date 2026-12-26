const {test}=require('node:test'),assert=require('node:assert/strict'),express=require('express'),jwt=require('jsonwebtoken');
const O=require('../models/CommerceOffering'),P=require('../models/CommerceProvider'),U=require('../models/User'),E=require('../models/CommerceEvent');
test('actual router enforces owner CRUD, public publication/disable rules, stale edits and idempotent opt-in events',async()=>{
 const saved=[],oldEnv={...process.env};const patch=(obj,k,v)=>{saved.push([obj,k,obj[k]]);obj[k]=v;};let rows=[],providers=[],events=[],mediaRows=[];const M=require('../models/CommerceMedia'),ml=require('../lib/commerceMediaLinks');patch(ml,'candidates',async()=>({worlds:[],tracks:[]}));patch(M,'init',async()=>{});patch(M,'find',q=>chain(mediaRows.filter(r=>match(r,q))));
 const match=(o,q)=>Object.entries(q).every(([k,v])=>v?.$in?v.$in.includes(o[k]):String(o[k])===String(v));
 const chain=list=>({sort:()=>({lean:async()=>list}),lean:async()=>list});
 process.env.SERVICES_OPERATOR_ID='operator';process.env.NEXTAUTH_SECRET='fictional-commerce-tests';
 patch(U,'findOne',async q=>({_id:q.email==='owner@example.test'?'operator':'other',role:'creator',creatorStatus:'active'}));
 patch(O,'find',q=>chain(rows.filter(r=>match(r,q))));patch(P,'find',q=>chain(providers.filter(r=>match(r,q))));
 for(const [model,list] of [[O,rows],[P,providers],[M,mediaRows]]){patch(model,'findOne',q=>({lean:async()=>list.find(r=>match(r,q))||null}));patch(model,'create',async o=>{const row={...o,_id:(model===O?'a':'b').repeat(24),revision:0};list.push(row);return row;});patch(model,'findOneAndUpdate',async(q,u)=>{const row=list.find(r=>match(r,q));if(!row)return null;Object.assign(row,u.$set);row.revision++;return row;});}
 patch(E,'init',async()=>{});patch(E,'updateOne',async(q,u)=>{if(!events.some(e=>e.eventId===q.eventId))events.push(u.$setOnInsert);});
 const app=express();app.use('/commerce',require('../routes/commerce'));const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});const url=`http://127.0.0.1:${server.address().port}/commerce`;
 async function request(path,body,identity){const r=await fetch(url+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(identity?{Authorization:'Bearer '+jwt.sign({email:identity+'@example.test'},process.env.NEXTAUTH_SECRET,{expiresIn:'5m'})}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()};}
 try{
 for(const [path,body] of [['/studio/assets',{}],['/studio/assets/'+ 'a'.repeat(24),null],['/studio/inspect/'+ 'a'.repeat(24)+'/chain-v1',null],['/studio/buyer/checkout',{slug:'session-blueprint',price:1}],['/studio/buyer/orders/'+ 'a'.repeat(24)+'/0',null]]){
  assert.equal((await request(path,body)).status,401);
  assert.equal((await request(path,body,'foreign')).status,403);
 }
 assert.equal((await request('/media/operator')).status,401);
 assert.equal((await request('/media/operator',null,'foreign')).status,403);
 const mi={slug:'process',title:'Process fixture',status:'draft',url:'https://youtu.be/abcdefghijk',description:'Test process',worldId:'c'.repeat(24)};
 assert.equal((await request('/media/save',mi,'foreign')).status,403);
 let mr=await request('/media/save',mi,'owner');assert.equal(mr.status,200);
 assert.deepEqual((await request('/media/public')).body.items,[]);
 assert.equal((await request('/media/save',{...mi,id:mr.body._id,revision:0,status:'published'},'owner')).status,200);
 let pub=(await request('/media/public')).body.items;assert.equal(pub.length,1);assert.equal(pub[0].ownerId,undefined);assert.deepEqual(pub[0].links,[]);
 assert.equal((await request('/media/save',{...mi,id:mr.body._id,revision:0},'owner')).status,409);
 assert.equal((await request('/media/save',{...mi,id:mr.body._id,revision:1},'owner')).status,200);
 assert.deepEqual((await request('/media/public')).body.items,[]);
 assert.equal((await request('/operator')).status,401);assert.equal((await request('/operator',null,'foreign')).status,403);
 const p={type:'affiliate_external',enabled:true,allowedHosts:['example.com'],destination:'https://example.com/product'};assert.equal((await request('/providers',p,'owner')).status,200);
 const input={slug:'fixture',title:'Fictional recommendation',category:'selects',provider:'affiliate_external',description:'Fixture only',artwork:'https://example.com/art.png',pricing:'Merchant pricing',display:'external',cta:'Visit merchant',status:'draft',affiliateConfirmed:true,merchant:'Fixture',recommendation:'Owner authored'};
 assert.equal((await request('/offerings',input,'foreign')).status,403);let r=await request('/offerings',input,'owner');assert.equal(r.status,200);const id=r.body._id;
 assert.deepEqual((await request('/public')).body.offerings,[]);assert.equal((await request('/public/fixture')).status,404);assert.equal((await request('/preview/'+id,null,'foreign')).status,403);
 assert.equal((await request('/preview/'+id,null,'owner')).status,200);
 assert.equal((await request('/offerings',{...input,id,revision:0,status:'published'},'owner')).status,200);
 assert.equal((await request('/offerings',{...input,id,revision:0},'owner')).status,409);
 r=await request('/public/fixture');assert.equal(r.status,200);assert.match(r.body.disclosure,/commission/);assert.equal(r.body.ownerId,undefined);assert.equal(r.body.revision,undefined);
 const event={slug:'fixture',kind:'cta',consent:true,eventId:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',campaign:'private-email@example.test'};
 assert.equal((await request('/events',{...event,consent:false})).status,400);assert.equal((await request('/events',event)).status,200);assert.equal((await request('/events',event)).status,200);assert.equal(events.length,1);assert.equal(events[0].campaign,'direct');assert.equal(events[0].kind,'affiliate-outbound');
 assert.equal((await request('/providers',{...p,revision:0,enabled:false},'owner')).status,200);assert.deepEqual((await request('/public')).body.offerings,[]);
 assert.equal((await request('/offerings',{...input,id,revision:1,status:'draft'},'owner')).status,200);
 rows[0].privateReview=true;assert.equal((await request('/offerings',{...input,id,revision:2,status:'published',privateReview:false},'owner')).status,400);
 const soon={...input,id,revision:2,category:'originals',provider:'hosted_digital_product',status:'coming_soon',topic:'Creative Technology',shopCollection:'COSMIC Studio',sortOrder:4};
 assert.equal((await request('/offerings',soon,'owner')).status,400);
 rows[0].privateReview=false;
 assert.equal((await request('/offerings',soon,'foreign')).status,403);
 assert.equal((await request('/offerings',{...soon,sortOrder:-1},'owner')).status,400);
 assert.equal((await request('/offerings',{...input,status:'coming_soon'},'owner')).status,400);
 assert.equal((await request('/offerings',soon,'owner')).status,200);
 const notice=(await request('/public/fixture')).body;
 assert.equal(notice.status,'coming_soon');assert.equal(notice.sortOrder,4);
 assert.equal(notice.topic,soon.topic);assert.equal(notice.shopCollection,soon.shopCollection);
 assert.deepEqual((await request('/public')).body.offerings,[notice]);
 for(const field of ['href','destination','merchant','campaigns','ownerId','cta'])assert.ok(!(field in notice));
 assert.equal((await request('/events',event)).status,404);
 assert.equal((await request('/offerings',{...soon,revision:3,status:'published'},'owner')).status,400);
 const history=require('../models/CatalogImport');
 const logs=[];
 patch(history,'create',async data=>{logs.push(data);return Object.assign(data,{save:async()=>{}});});
 patch(history,'find',()=>({sort:()=>({limit:()=>({lean:async()=>logs})})}));
 const {encode}=require('../lib/catalogCsv');
 const csv=encode([{slug:'new',title:'New product',topic:'Movement',productType:'course'}]);
 for(const [path,body] of [['export',null],['history',null],['preview',{csv}],['apply',{csv}]]){
  assert.equal((await request('/catalog/'+path,body)).status,401);
  assert.equal((await request('/catalog/'+path,body,'foreign')).status,403);
 }
 const preview=(await request('/catalog/preview',{csv},'owner')).body;
 assert.ok(preview.token);assert.equal(rows.length,1);
 const apply={...preview,csv,confirm:true};
 for(const change of [{confirm:false},{expires:0},{csv:csv+'\n'},{token:'invalid'}]){
  assert.equal((await request('/catalog/apply',{...apply,...change},'owner')).status,409);
 }
 assert.equal((await request('/catalog/apply',apply,'owner')).status,200);
 assert.equal(rows.length,2);assert.equal(rows[1].status,'draft');
 assert.equal((await request('/catalog/apply',apply,'owner')).status,409);
 assert.equal((await request('/catalog/history',null,'owner')).body.history[0].created,1);
 assert.equal((await request('/public/new')).status,404);
 assert.match((await request('/catalog/export',null,'owner')).body.csv,/New product/);
 }finally{await new Promise(resolve=>server.close(resolve));for(const [obj,k,v] of saved)obj[k]=v;for(const k of ['SERVICES_OPERATOR_ID','NEXTAUTH_SECRET'])if(oldEnv[k]===undefined)delete process.env[k];else process.env[k]=oldEnv[k];}
});

test('operator can inspect then attach verified local PDFs only to owned drafts at the expected revision',{
 skip:!require('node:fs').existsSync(require('node:path').resolve(__dirname,'../../product-assets/cosmic-studio'))
},async t=>{
 const original=process.env;
 process.env={NODE_ENV:'development',PORT:'4000',FRONTEND_URL:'http://localhost:3000',
  MONGODB_URI:'mongodb://localhost/cosmic-tracker',COSMIC_STUDIO_VAULT:'inspect-drafts',
  SERVICES_OPERATOR_ID:'operator',NEXTAUTH_SECRET:require('node:crypto').randomBytes(32).toString('hex')};
 t.after(()=>{process.env=original;});
 const id='d'.repeat(24);
 const row={_id:id,ownerId:'operator',status:'draft',category:'originals',provider:'hosted_digital_product',
  productType:'download',revision:2,slug:'vocal-chain-cheat-sheet'};
 const matches=q=>Object.entries(q).every(([k,v])=>v?.$ne?row[k]!==v.$ne:row[k]===v);
 t.mock.method(U,'findOne',async q=>({_id:q.email.split('@')[0],role:'creator',creatorStatus:'active'}));
 t.mock.method(O,'findOne',q=>({lean:async()=>matches(q)?{...row}:null}));
 t.mock.method(O,'findOneAndUpdate',async(q,u)=>{
  assert.deepEqual(Object.keys(u.$set),['assetIds']);
  assert.equal(q.slug,row.slug);
  if(!matches(q))return null;
  row.revision+=u.$inc.revision;
  return Object.assign(row,u.$set);
 });
 const app=express();app.use('/commerce',require('../routes/commerce'));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 t.after(()=>new Promise(resolve=>server.close(resolve)));
 function request(path,body,who='operator'){
  return fetch('http://127.0.0.1:'+server.address().port+'/commerce/studio/'+path,{
   method:body?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({email:who+'@example.test'},process.env.NEXTAUTH_SECRET,{expiresIn:'1m'})},
   body:body?JSON.stringify(body):undefined});
 }
 const body={id,revision:2,assetIds:['chain-v1']};
 const inspect='inspect/'+id+'/chain-v1';
 assert.equal((await request(inspect,null,'other')).status,403);
 assert.equal((await request(inspect)).headers.get('content-type'),'application/pdf');
 assert.equal((await request('assets',body)).status,403);
 process.env.COSMIC_STUDIO_VAULT='attach-drafts';
 assert.equal((await request('assets',body,'other')).status,403);
 assert.equal((await request('assets',{...body,assetIds:['print-v1']})).status,400);
 assert.equal((await request('assets',body)).status,200);
 assert.equal((await request('assets',body)).status,409);
 const review=async()=>await (await request('assets/'+id)).json();
 assert.equal((await review()).files[0].attached,true);
 assert.equal(row.status,'draft');
 row.ownerId='other';
 assert.equal((await request(inspect)).status,404);
 row.ownerId='operator';row.slug='session-blueprint';row.assetIds=[];row.status='published';
 const both={id,revision:3,assetIds:['fill-v1','print-v1']};
 assert.equal((await request('assets',both)).status,409);
 row.status='draft';
 assert.equal((await request('assets',both)).status,200);
 assert.equal((await review()).files.filter(f=>f.valid&&f.attached).length,2);
 assert.equal(row.status,'draft');
});
