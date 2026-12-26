// Explicit 3000/4000 opt-in. Read only the three First Delivery values.
// Never inject the Studio API key into Services or depend on the sandbox database.
const fs=require('node:fs');
const path=require('node:path');
const {parse}=require('dotenv');
const vault=require('./studioVault');

function settings(env){
 if(!vault.developmentStore(env)||!env.NEXTAUTH_SECRET||!/^[a-f0-9]{24}$/.test(env.SERVICES_OPERATOR_ID))
  throw Error('Expected the authenticated local 3000/4000 development catalog.');
 const read=file=>{
  const target=path.resolve(__dirname,'../../.delivery-sandbox',file+'.env');
  if(fs.realpathSync(target)!==target || fs.statSync(target).mode&0o077)throw Error('Check private First Delivery file permissions.');
  return parse(fs.readFileSync(target));
 };
 const email=read('operators').BUYER_EMAIL;
 const payment=read('payment');
 if(!email?.trim()||!/^sk_test_[A-Za-z0-9]+$/.test(payment.STRIPE_SECRET_KEY||'')||
    !/^whsec_[A-Za-z0-9]+$/.test(payment.STUDIO_TEST_WEBHOOK_SECRET||''))
  throw Error('Configure the First Delivery test buyer, Stripe test key and listener secret.');
 return {email,credentials:{STUDIO_TEST_SECRET_KEY:payment.STRIPE_SECRET_KEY,
  STUDIO_TEST_WEBHOOK_SECRET:payment.STUDIO_TEST_WEBHOOK_SECRET,STUDIO_TEST_ORIGIN:'http://localhost:3000',
  COSMIC_DELIVERY_PAYMENTS:'test'}};
}
async function configure(env,db,config){
 if(db.databaseName!=='cosmic-tracker'||!vault.developmentStore(env))throw Error('Unexpected development database.');
 const users=db.collection('users');
 const buyer=await users.findOne({email:config.email,creatorStatus:{$ne:'suspended'}},{projection:{_id:1}});
 const next={...env,...config.credentials,STUDIO_TEST_BUYER_ID:String(buyer?._id||'')};
 if(!vault.paymentTest(next))throw Error('Separate registered test buyer and valid Studio configuration required.');
 Object.assign(env,config.credentials,{STUDIO_TEST_BUYER_ID:next.STUDIO_TEST_BUYER_ID});
}
module.exports={settings,configure};
