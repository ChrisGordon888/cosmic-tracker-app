const {test}=require('node:test'),assert=require('node:assert/strict'),c=require('../lib/commerceCatalog');
const base={slug:'fictional-pack',title:'Fixture only',category:'originals',provider:'hosted_digital_product',artwork:'https://example.com/art.jpg',description:'Fixture',pricing:'Provider price',cta:'View product',display:'external',status:'draft',destination:'https://example.com/product'};
test('catalog publication requires configured trusted delivery and whitelists public fields',()=>{const o=c.offeringInput({...base,category:'music',provider:'beatstars',destination:'https://beatstars.com/fixture',ownerId:'injected'});assert.equal(o.ownerId,undefined);assert.throws(()=>c.delivery(o,null));const p=c.providerInput({type:o.provider,enabled:true,allowedHosts:['example.com']});const pub=c.publicOffering({...o,privateSecret:'never'},p);assert.equal(pub.href,o.destination);assert.equal(pub.privateSecret,undefined);assert.equal(pub.ownerId,undefined);assert.throws(()=>c.delivery({...o,destination:'https://evil.example.net'},p));assert.throws(()=>c.delivery(o,{...p,enabled:false}));});
test('URL validation rejects scripts, local targets, host confusion and credentials',()=>{for(const url of ['javascript:alert(1)','http://example.com','https://localhost','https://127.0.0.1','https://user:pass@example.com','https://example.com:3001'])assert.throws(()=>c.https(url));assert.throws(()=>c.providerInput({type:'unknown'}));assert.throws(()=>c.providerInput({type:'affiliate_external',allowedHosts:['*.example.com']}));});
test('affiliate publication requires actual relationship and visible disclosure',()=>{const o=c.offeringInput({...base,category:'selects',provider:'affiliate_external'}),p={type:o.provider,enabled:true,allowedHosts:['example.com']};assert.throws(()=>c.delivery(o,p),/affiliate/);const pub=c.publicOffering({...o,affiliateConfirmed:true,merchant:'Fixture merchant',recommendation:'Owner supplied'},p);assert.match(pub.disclosure,/commission/);});
test('paid scheduling cannot be embedded or directly exposed by catalog',()=>{const o=c.offeringInput({...base,category:'services',provider:'calcom',display:'internal',destination:'/services/inquire?offer=creative-direction-session'}),p={type:'calcom',enabled:true};assert.match(c.delivery(o,p).href,/services\/inquire/);assert.throws(()=>c.delivery({...o,destination:'https://cal.com/name/paid'},p));assert.throws(()=>c.delivery({...o,display:'embedded'},p));});
test('Blaze accepts only official URL extracted from iframe, never executable HTML',()=>{assert.equal(c.blaze('<iframe src="https://player.beatstars.com/?storeId=123&amp;theme=dark"></iframe>'),'https://player.beatstars.com/?storeId=123&theme=dark');for(const s of ['<script>alert(1)</script>','https://player.beatstars.com.evil.com/','<iframe src="https://evil.com"></iframe>'])assert.throws(()=>c.blaze(s));});

test('private preview tolerates incomplete drafts without relaxing public delivery',()=>{const draft=c.offeringInput({...base,artwork:'',description:''});const preview=c.previewOffering(draft,null);assert.equal(preview.title,base.title);assert.ok(preview.requirements.some(r=>r.includes('artwork')));assert.equal(preview.href,undefined);assert.throws(()=>c.publicOffering(draft,null));assert.equal(preview.ownerId,undefined);});
test('structured content validates and old edits preserve omitted extensions',()=>{const o=c.offeringInput({...base,benefits:['Clarity'],faqItems:[{question:'Who?',answer:'Artists'}],supportingImages:[{url:'https://example.com/art.jpg',caption:'Sample'}]});assert.equal(o.faqItems[0].answer,'Artists');assert.equal(c.offeringInput(base).faqItems,undefined);assert.throws(()=>c.offeringInput({...base,supportingImages:[{url:'javascript:alert(1)'}]}));assert.throws(()=>c.delivery({...o,faqItems:[{question:'Who?',answer:''}]},{type:base.provider,enabled:true,allowedHosts:['example.com']}));});

test('payment sandbox accepts only the exact Blueprint cover in the primary artwork field',t=>{
 const {local}=require('../../scripts/delivery-sandbox.cjs');
 const original=process.env;
 t.after(()=>{process.env=original;});
 const env={...local,COSMIC_DELIVERY_PAYMENTS:'test',STUDIO_TEST_ORIGIN:'http://localhost:3001',
  STUDIO_TEST_SLUG:'session-blueprint',STUDIO_TEST_BUYER_ID:'a'.repeat(24),SERVICES_OPERATOR_ID:'b'.repeat(24),
  STRIPE_SECRET_KEY:'sk_test_fixture',STUDIO_TEST_WEBHOOK_SECRET:'whsec_fixture'};
 const url='http://127.0.0.1:3001/sandbox-covers/session-blueprint.png';
 const draft={...base,slug:'session-blueprint',productType:'download',artwork:url,destination:''};
 process.env={...env};
 assert.equal(c.offeringInput(draft).artwork,url);
 for(const artwork of [url+'?v=1',url+'#cover',url+' ',url+'.bak',url.replace('3001','3000'),
  url.replace('127.0.0.1','localhost'),url.replace('127.0.0.1','127.0.0.1.example.org'),
  url.replace('127.0.0.1','user@127.0.0.1'),url.replace('session-blueprint','other'),
  url.replace('sandbox-covers','other/../sandbox-covers')]){
  assert.throws(()=>c.offeringInput({...draft,artwork}),/HTTPS/);
 }
 for(const change of [{slug:'vocal-chain-cheat-sheet'},{productType:'course'},
  {category:'selects',provider:'affiliate_external',productType:'affiliate'},{supportingImages:[{url}]}]){
  assert.throws(()=>c.offeringInput({...draft,...change}),/HTTPS/);
 }
 assert.throws(()=>c.https(url),/HTTPS/);
 assert.throws(()=>c.destination('affiliate_external',url,['127.0.0.1']),/HTTPS/);
 assert.throws(()=>c.providerInput({type:'affiliate_external',allowedHosts:['127.0.0.1:3001']}),/HTTPS/);
 for(const change of [{NODE_ENV:'production'},{COSMIC_DELIVERY_SANDBOX:'0'},{COSMIC_DELIVERY_PAYMENTS:''},
  {MONGODB_URI:'mongodb://127.0.0.1:27017/cosmic-tracker'},{COSMIC_STUDIO_VAULT:'attach-drafts'},
  {COSMIC_DELIVERY_SANDBOX:undefined,COSMIC_LOCAL_STAGING:'1'},{STRIPE_SECRET_KEY:'sk_live_rejected'}]){
  process.env={...env,...change};
  assert.throws(()=>c.offeringInput(draft),/HTTPS/);
  assert.equal(c.offeringInput(base).artwork,base.artwork);
 }
});
