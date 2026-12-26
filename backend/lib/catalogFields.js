const kinds = {
 download:'hosted_digital_product', bundle:'hosted_digital_product', course:'hosted_digital_product',
 free:'hosted_digital_product', affiliate:'affiliate_external', service:'cosmic_service', license:'beatstars'
};
const defaults={hosted_digital_product:'download',affiliate_external:'affiliate',cosmic_service:'service',calcom:'service',beatstars:'license'};
const publicFields=['productType','subtitle','longDescription','price','currency','productRequirements','tags','seoTitle','seoDescription'];
function fields(input,o,text,fail){
 o.productType=text(input.productType,20)||defaults[o.provider];
 if(kinds[o.productType]!==o.provider && !(o.provider==='calcom'&&o.productType==='service'))fail('Product type does not match provider.');
 for(const [key,max] of Object.entries({subtitle:180,longDescription:5000,price:12,currency:3,productRequirements:1500,tags:400,seoTitle:100,seoDescription:300,deliverableRef:100})){
  o[key]=text(input[key],max);
 }
 if(o.deliverableRef&&!/^[a-zA-Z0-9_-]{1,100}$/.test(o.deliverableRef))fail('Use an opaque asset ID, never a download address.');
 if(o.price && !/^(0|[1-9]\d{0,6})(\.\d{1,2})?$/.test(o.price))fail('Use a nonnegative decimal price with up to two decimals.');
 if(o.price ? !['USD','EUR','GBP','CAD','AUD'].includes(o.currency) : o.currency)fail('Pair a price with USD, EUR, GBP, CAD or AUD.');
 if(o.productType==='free'&&Number(o.price)!==0)fail('A free resource must have zero price.');
 if(o.price){
  o.price=Number(o.price).toFixed(2);
  if(!o.pricing)o.pricing=Number(o.price)===0?'Free':'Proposed '+o.currency+' '+o.price;
 }
}
function requireDelivery(o,fail){
 if(o.provider==='hosted_digital_product'){
  if(!o.assetIds?.length)fail('Attach a confirmed deliverable before fulfillment.');
  require('./studioVault').readiness(o);
 }
}
module.exports={fields,requireDelivery,kinds,defaults,publicFields};
