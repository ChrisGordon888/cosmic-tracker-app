const catalog=require('./catalogFields');
const TYPES=['beatstars','calcom','affiliate_external','cosmic_service','hosted_digital_product'];
const CATEGORIES=['music','services','selects','originals'];
const SERVICES=['creative-direction-session','song-project-development-pack','music-daw-workflow-lesson','artist-world-audit','not-sure'];
function fail(message,status=400){throw Object.assign(Error(message),{status});}
function text(v,max=1000){if(v==null)return '';if(typeof v!=='string'||v.length>max)fail('Invalid text or field too long.');return v.trim();}
function https(value){let u;try{u=new URL(text(value,2000));}catch{fail('Use a complete HTTPS URL.');}if(u.protocol!=='https:'||u.username||u.password||u.port||! /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(u.hostname)||/(^|\.)(localhost|local|internal|test|invalid)$/.test(u.hostname)||/^[\d.]+$/.test(u.hostname)||u.hostname.includes(':'))fail('Use a public HTTPS destination without credentials or a custom port.');return u;}
function hosts(value){if(!Array.isArray(value)||value.length>20)fail('Provide up to 20 exact approved hosts.');return [...new Set(value.map(h=>{h=text(h,253).toLowerCase();if(https('https://'+h).hostname!==h)fail('Enter exact hosts, not URLs or wildcards.');return h;}))];}
function serviceDestination(value){const u=new URL(value,'https://cosmic.example');if(!value.startsWith('/services/inquire?')||u.origin!=='https://cosmic.example'||u.pathname!=='/services/inquire'||!SERVICES.includes(u.searchParams.get('offer')))fail('Select an existing COSMIC service inquiry.');return `/services/inquire?offer=${encodeURIComponent(u.searchParams.get('offer'))}`;}
function destination(type,value,approved=[]){if(type==='cosmic_service'||type==='calcom')return serviceDestination(value);const u=https(value);const allowed=type==='beatstars'?['beatstars.com','www.beatstars.com','player.beatstars.com']:approved;if(!allowed.includes(u.hostname))fail('Destination host is not approved for this provider.');return u.href;}
function blaze(value){if(!value)return '';let raw=text(value,5000);if(raw.startsWith('<')){const m=raw.match(/^\s*<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/iframe>\s*$/i);if(!m)fail('Paste one official iframe or its player URL. Scripts and other HTML are not accepted.');raw=m[1].replace(/&amp;/g,'&');}const u=https(raw);if(u.hostname!=='player.beatstars.com')fail('Only the official player.beatstars.com embed host is supported.');return u.href;}
function providerInput(input){const type=text(input.type,40);if(!TYPES.includes(type))fail('Unsupported provider.');const allowedHosts=hosts(input.allowedHosts||[]);const dest=text(input.destination,2000);return {type,enabled:input.enabled===true,allowedHosts,destination:dest?destination(type,dest,allowedHosts):'',embedUrl:type==='beatstars'?blaze(input.embedUrl):''};}
// The launcher validates the isolated Mongo target before backend startup.
function sandboxCover(o,raw){
 const env=process.env;
 return raw==='http://127.0.0.1:3001/sandbox-covers/session-blueprint.png' &&
  o.slug==='session-blueprint' && o.provider==='hosted_digital_product' && o.productType==='download' &&
  env.STUDIO_TEST_SLUG===o.slug && require('./studioVault').paymentTest(env) &&
  env.MONGODB_URI===require('../../scripts/delivery-sandbox.cjs').local.MONGODB_URI;
}
function offeringInput(input){const o={};for(const [k,n] of Object.entries({slug:80,title:160,description:4000,category:30,provider:40,artwork:2000,pricing:300,merchant:160,recommendation:1500,destination:2000,display:20,cta:80,status:20,included:3000,evidence:2000,faq:3000}))o[k]=text(input[k],n);if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(o.slug)||!o.title)fail('A title and lowercase hyphenated slug are required.');if(!CATEGORIES.includes(o.category)||!TYPES.includes(o.provider)||!['draft','coming_soon','published'].includes(o.status)||!['external','embedded','internal'].includes(o.display))fail('Choose valid category, provider, status and display.');const expected={beatstars:'music',calcom:'services',cosmic_service:'services',affiliate_external:'selects',hosted_digital_product:'originals'};if(expected[o.provider]!==o.category)fail('Provider does not match offering category.');o.featured=Number(input.featured)||0;if(!Number.isInteger(o.featured)||o.featured<0||o.featured>999)fail('Featured order must be 0–999 (0 is not featured).');o.affiliateConfirmed=input.affiliateConfirmed===true;
 if(input.benefits!==undefined){if(!Array.isArray(input.benefits)||input.benefits.length>12)fail('Use up to 12 benefits.');o.benefits=input.benefits.map(v=>text(v,300)).filter(Boolean);}
 if(input.faqItems!==undefined){if(!Array.isArray(input.faqItems)||input.faqItems.length>12)fail('Use up to 12 questions.');o.faqItems=input.faqItems.map(v=>{if(!v||typeof v!=='object')fail('Invalid question.');return {question:text(v.question,300),answer:text(v.answer,2000)};});}
 if(input.supportingImages!==undefined){if(!Array.isArray(input.supportingImages)||input.supportingImages.length>6)fail('Use up to six supporting images.');o.supportingImages=input.supportingImages.map(v=>{if(!v||typeof v!=='object')fail('Invalid supporting image.');return {url:https(v.url).href,caption:text(v.caption,300)};});}
 if(input.technical!==undefined){if(!input.technical||typeof input.technical!=='object'||Array.isArray(input.technical))fail('Invalid technical specification.');o.technical={};for(const key of ['routing','plugins','processing','compatibility','interface','recording','walkthrough'])o.technical[key]=text(input.technical[key],4000);if(o.technical.walkthrough)o.technical.walkthrough=require('./commerceMedia').source(o.technical.walkthrough).url;}
 catalog.fields(input,o,text,fail);
 if(o.artwork&&!sandboxCover(o,input.artwork))o.artwork=https(o.artwork).href;
 o.topic=text(input.topic,40);
 o.shopCollection=text(input.shopCollection,40);
 o.sortOrder=Number(input.sortOrder??0);
 if(!['','Music & Production','Creative Technology','Daily Practice','Movement','Lifestyle'].includes(o.topic) ||
    !['','Studio Essentials','Creative Workflow','Creator Infrastructure','COSMIC Studio'].includes(o.shopCollection) ||
    (o.shopCollection==='COSMIC Studio' && o.category==='selects'))fail('Choose a valid shop category and collection.');
 if(!Number.isInteger(o.sortOrder)||o.sortOrder<0||o.sortOrder>999)fail('Display order must be 0–999.');
 o.campaigns=Array.isArray(input.campaigns)?input.campaigns:[];if(o.campaigns.length>10||o.campaigns.some(c=>typeof c!=='string'||! /^[a-z0-9-]{1,30}$/.test(c)))fail('Use at most 10 non-personal campaign codes.');return o;}
function delivery(o,p){if(o.privateReview)fail('This concept is locked to private review pending distribution authorization or an independently authored replacement.');if(o.faqItems?.some(x=>!x.question||!x.answer))fail('Complete both parts of each question.');catalog.requireDelivery(o,fail);if(!p?.enabled||p.type!==o.provider)fail('Provider is disabled or missing.');if(o.provider==='hosted_digital_product')return {sandbox:true,href:null,embedUrl:null};if(!o.description||!o.pricing||!o.cta||!o.artwork)fail('Description, pricing, artwork and CTA are required to publish.');if(o.provider==='affiliate_external'&&(!o.affiliateConfirmed||!o.merchant||!o.recommendation))fail('Confirm the actual affiliate relationship, merchant and honest recommendation.');const href=destination(o.provider,o.destination||p.destination,p.allowedHosts);const internal=['cosmic_service','calcom'].includes(o.provider);if(internal&&o.display!=='internal')fail('Services and scheduling must use the gated COSMIC inquiry workflow.');if(!internal&&o.display==='internal')fail('This provider requires an external destination.');if(o.display==='embedded'&&(o.provider!=='beatstars'||!p.embedUrl))fail('A configured official BeatStars player is required for embedding.');return {href,embedUrl:o.display==='embedded'?blaze(p.embedUrl):null};}
// Public announcements have no checkout, campaign, technical, or destination fields.
function announcement(o){
 if(o.privateReview || o.status!=='coming_soon' ||
    !['hosted_digital_product','cosmic_service'].includes(o.provider) ||
    !o.title || !o.description || !o.artwork)fail('Coming soon requires an original or service with description and artwork.');
 return Object.fromEntries([...catalog.publicFields,'slug','title','description','category','provider','artwork','pricing','topic','shopCollection','sortOrder','featured','status','included','benefits','supportingImages'].map(k=>[k,o[k]]));
}

function publicOffering(o,p){const d=delivery(o,p);
 if(d.sandbox)o={...o,pricing:'Sandbox only · USD '+o.price,cta:'Test checkout'};
 return Object.fromEntries([...[...catalog.publicFields,'slug','title','description','category','provider','artwork','pricing','merchant','recommendation','topic','shopCollection','sortOrder','featured','included','evidence','faq','cta','campaigns','benefits','faqItems','supportingImages','technical'].map(k=>[k,o[k]]),['sandbox',d.sandbox],['href',d.href],['embedUrl',d.embedUrl],['disclosure',o.provider==='affiliate_external'?'I may earn a commission if you buy through this link.':null]]);}
module.exports={announcement,destination,TYPES,CATEGORIES,fail,https,blaze,providerInput,offeringInput,delivery,publicOffering};

function previewOffering(o,p){
 if(o.status==="coming_soon")return announcement(o);
 const requirements=[];if(o.privateReview)requirements.push('Private review only: distribution rights and technical compatibility are not approved.');
 for(const [field,label] of [['title','title'],['slug','page address'],['description','description'],['pricing','pricing explanation'],['artwork','cover artwork'],['cta','action label']])if(!o[field])requirements.push(`Add ${label}.`);
 let href;let embedUrl=null;
 try{const d=delivery(o,p);href=d.href;embedUrl=d.embedUrl;}catch(error){if(!requirements.includes(error.message))requirements.push(error.message);}
 if(o.faqItems?.some(x=>!x.question||!x.answer))requirements.push('Complete both parts of each question.');
 return {...Object.fromEntries([...catalog.publicFields,'slug','title','description','category','provider','artwork','pricing','merchant','recommendation','topic','shopCollection','sortOrder','featured','included','evidence','faq','cta','campaigns','benefits','faqItems','supportingImages','technical'].map(k=>[k,o[k]])),href,embedUrl,requirements,disclosure:o.provider==='affiliate_external'?'I may earn a commission if you buy through this link.':null};
}
module.exports.previewOffering=previewOffering;
