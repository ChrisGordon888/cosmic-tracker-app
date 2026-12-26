'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import MediaPresentation from '@/components/media/MediaPresentation';
import {blankMedia} from '@/lib/creativeMedia';
import {useOfferMeasurement} from './OfferMeasurement';
import ProviderEmbed from './ProviderEmbed';
import type {CommerceOffer} from '@/lib/commerce';
import {commerceCategories} from '@/lib/commerce';
function SandboxCheckout({slug}:{slug:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [attempt,retry]=useState(0);
 const [access,setAccess]=useState<{status:string;receipt?:string}>();
 useEffect(()=>{
  const controller=new AbortController();
  async function check(){
   const response=await fetch('/api/commerce/studio/buyer/status/'+encodeURIComponent(slug),{cache:'no-store',signal:controller.signal});
   const result=response.ok?await response.json():{status:response.status===403?'restricted':'failed'};
   if(!controller.signal.aborted)setAccess(result);
  }
  check().catch(()=>{if(!controller.signal.aborted)setAccess({status:'failed'});});
  return ()=>controller.abort();
 },[slug,attempt]);
 if(!access)return <p role="status">Checking buyer access…</p>;
 if(access.status==='restricted')return <p role="status">Test checkout is restricted. Use the designated buyer account.</p>;
 if((access.status==='paid'||access.status==='ended')&&access.receipt&&/^[a-f0-9]{24}$/.test(access.receipt))
  return <Link className="commerce-cta" href={'/shop/orders/'+access.receipt}>{access.status==='paid'?'View receipt & downloads':'Download window ended · View receipt'} →</Link>;
 if(access.status!=='new'&&access.status!=='pending')return <p role="alert">Unable to verify checkout. <button type="button" onClick={()=>{setAccess(undefined);retry(n=>n+1);}}>Try again</button></p>;
 async function begin(){
  setBusy(true);setMessage('');
  try{
   const response=await fetch('/api/commerce/studio/buyer/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Checkout unavailable.');
   if(typeof data.order==='string'&&/^[a-f0-9]{24}$/.test(data.order))window.location.assign('/shop/orders/'+data.order);
   else if(typeof data.url==='string'&&data.url.startsWith('https://checkout.stripe.com/'))window.location.assign(data.url);
   else throw Error('Invalid session.');
  }catch(e){setMessage(e instanceof Error?e.message:'Try again later.');setBusy(false);}
 }
 return <><button type="button" className="commerce-cta" disabled={busy} onClick={begin}>{busy?'Checking order…':access.status==='pending'?'Resume test checkout':'Open Stripe test checkout'}</button><p role="status">{message}</p></>;
}
export default function OfferPresentation({offer,preview=false,cover,checkoutSession,accountKey}:{accountKey?:string;checkoutSession?:'authenticated'|'loading'|'unauthenticated';offer:CommerceOffer;preview?:boolean;cover?:React.ReactNode}){
 const details=<>{offer.longDescription&&<section><h2>About this offering</h2><p className="commerce-copy">{offer.longDescription}</p></section>}
 {offer.productRequirements&&<section><h2>What you’ll need</h2><p className="commerce-copy">{offer.productRequirements}</p></section>}</>;
 const soon=offer.status==='coming_soon';
 const internal=['cosmic_service','calcom'].includes(offer.provider);
 const measurement=useOfferMeasurement(offer.slug,offer.campaigns||[],preview||soon);
 const href=internal&&measurement.enabled?`${offer.href}&commerce=${encodeURIComponent(offer.slug)}`:offer.href;
 const requirements=offer.requirements||[];
 if(soon)return <div className="offer-presentation">
   {preview&&<p>Private preview · announcement only</p>}
   <div className="offer-hero">
     <div className="offer-visual"><img className="commerce-art" src={offer.artwork} alt=""/></div>
     <div className="offer-intro">
       <p className="commerce-kicker">{offer.shopCollection||commerceCategories[offer.category]} · Coming soon</p>
       <h1>{offer.title}</h1>{offer.subtitle&&<p>{offer.subtitle}</p>}<p className="commerce-copy">{offer.description}</p>
       <div className="offer-action"><strong>{offer.pricing}</strong><p>Preview only. Pricing may change. Purchases and bookings are closed.</p></div>
     </div>
   </div>
   {details}{!!offer.benefits?.length&&<section><h2>Learning goals</h2><ul>{offer.benefits.map((b,i)=><li key={i}>{b}</li>)}</ul></section>}
   {offer.supportingImages?.map((image,i)=><figure key={i}><img className="commerce-art" src={image.url} alt={image.caption||''}/><figcaption>{image.caption}</figcaption></figure>)}
   {offer.included&&<section><h2>Planned contents</h2><p className="commerce-copy">{offer.included}</p></section>}
 </div>;
 const affiliate = offer.provider === 'affiliate_external' && !preview;
 const destinationHost = affiliate && href ? new URL(href).hostname : '';
 const providerNames:Record<string,string>={cosmic_service:'With Christopher',calcom:'With Christopher',beatstars:'Licensing through BeatStars',affiliate_external:offer.merchant||'Selected tools',hosted_digital_product:'COSMIC Originals'};
 const action=preview?<button disabled className="commerce-cta">{offer.cta||'Your primary action'} →</button>:offer.sandbox&&offer.provider==='hosted_digital_product'&&offer.status!=='draft'?(!checkoutSession||checkoutSession==='loading'?<p role="status">Checking sign-in…</p>:checkoutSession==='unauthenticated'?<Link className="commerce-cta" href={'/auth?callbackUrl='+encodeURIComponent('/shop/'+offer.slug)}>Sign in for test checkout →</Link>:<SandboxCheckout key={accountKey} slug={offer.slug}/>):href&&(internal?<Link className="commerce-cta" href={href} onClick={measurement.click}>Start an inquiry →</Link>:<a className="commerce-cta" href={href} onClick={measurement.click} target="_blank" rel={offer.provider==='affiliate_external'?'sponsored noopener noreferrer':'noopener noreferrer'}>{offer.cta} ↗</a>);
 return <div className="offer-presentation">{preview&&<aside className="offer-readiness" aria-label="Publication readiness"><strong>Private draft preview</strong><p>Preview actions are disabled. This does not publish the offering or verify its destination.</p>{requirements.length?<><h2>Before publication</h2><ul>{requirements.map((r,i)=><li key={i}>{r}</li>)}</ul></>:<p>Content is ready for review. The server verifies provider eligibility when you publish.</p>}</aside>}<div className="offer-hero"><div className="offer-visual">{offer.artwork?<img className="commerce-art" src={offer.artwork} alt={offer.title||'Offering artwork'} referrerPolicy="no-referrer"/>:cover??<div className="offer-art-placeholder"><span>YOUR NEXT CREATIVE CHAPTER</span><p>Artwork will appear here</p></div>}</div><div className="offer-intro"><p className="commerce-kicker">{commerceCategories[offer.category]}</p><p>{affiliate && 'Merchant · '}{providerNames[offer.provider]||'COSMIC'}</p><h1>{offer.title||'Give your offering a name'}</h1>{offer.subtitle&&<p>{offer.subtitle}</p>}<p className="commerce-copy offer-description">{offer.description||'Describe who this is for, what you will work on, and the change it can help them make.'}</p><div className="offer-action"><strong>{offer.pricing||'Add a clear pricing explanation'}</strong>{offer.disclosure&&<p>{offer.disclosure}</p>}{action}<small>{offer.sandbox?'Test buyer only · No real charge. After payment verification, download your PDFs from the receipt for 24 hours. Use the same account to return.':internal?'Start with an inquiry. Agree on scope before payment or scheduling.':offer.provider==='beatstars'?'Licensing and delivery by BeatStars.':destinationHost ? `Opens ${destinationHost} in a new tab. Check current pricing and terms with the merchant.` : 'Purchase through the approved external provider.'}</small></div></div></div>{details}{!!offer.benefits?.length&&<section><p className="commerce-kicker">Why this work</p><h2>A clearer way forward</h2><ul className="offer-benefits">{offer.benefits.map((b,i)=><li key={i}>{b}</li>)}</ul></section>}<div className="offer-content-grid">{offer.included&&<section><h2>What’s included</h2><ul>{offer.included.split('\n').filter(Boolean).map((line,i)=><li key={i}>{line}</li>)}</ul></section>}{offer.recommendation&&<section><h2>{affiliate ? 'Why this selection' : 'Why I chose it'}</h2><p className="commerce-copy">{offer.recommendation}</p></section>}{offer.evidence&&<section><h2>From the work</h2><p className="commerce-copy">{offer.evidence}</p></section>}</div>{!!offer.supportingImages?.length&&<section aria-label="Supporting artwork" className="commerce-grid">{offer.supportingImages.map((image,i)=><figure key={i}><img className="commerce-art" src={image.url} alt={image.caption||'Supporting offering image'} loading="lazy" referrerPolicy="no-referrer"/>{image.caption&&<figcaption>{image.caption}</figcaption>}</figure>)}</section>}{offer.embedUrl&&offer.href&&!preview&&<ProviderEmbed src={offer.embedUrl} fallback={offer.href}/>} {(offer.faq||!!offer.faqItems?.length)&&<section><h2>Good to know</h2>{offer.faq&&<p className="commerce-copy">{offer.faq}</p>}{offer.faqItems?.map((item,i)=><details className="offer-faq" key={i}><summary>{item.question||'Your question'}</summary><p className="commerce-copy">{item.answer||'Add the answer in Offering Studio.'}</p></details>)}</section>}{offer.technical&&<section><h2>Requirements & compatibility</h2><p>Third-party licenses and digital files are not included unless explicitly stated in the approved offer.</p>{(['routing','plugins','processing','compatibility','interface','recording'] as const).filter(key=>offer.technical?.[key]).map(key=><details className="offer-faq" key={key}><summary>{{routing:'Architecture & routing',plugins:'Plugins',processing:'Processing & alternatives',compatibility:'Compatibility',interface:'Interface requirements',recording:'Recording setup'}[key]}</summary><p className="commerce-copy">{offer.technical?.[key]}</p></details>)}{offer.technical.walkthrough&&<MediaPresentation item={{...blankMedia,title:'Product walkthrough',url:offer.technical.walkthrough}} preview={preview}/>}</section>}<footer className="offer-footer"><p>{offer.sandbox?'Test access lasts 24 hours from payment. Sign in with the purchasing account.':internal?'Inquiry only. Scope approval and verified payment when required precede booking.':offer.provider==='beatstars'?'Licensing contracts, checkout and delivery are handled by BeatStars.':'Checkout, pricing, returns and fulfillment are handled by the destination provider. COSMIC does not verify external purchases.'}</p>{!preview&&<details><summary>Optional page measurement</summary><label><input type="checkbox" checked={measurement.enabled} onChange={e=>measurement.toggle(e.target.checked)}/> Allow optional first-party visit/click counts for this page. No cookies or persistent visitor ID; approved campaign code only. Turning off stops future events. Consented service referrals may be attached to your inquiry.</label></details>}</footer></div>;
}
