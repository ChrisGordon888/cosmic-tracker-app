const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
function load(file){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(`${__dirname}/../src/${file}`,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;vm.runInNewContext(`(function(require,module,exports){${code}})`,{URL})(n=>n==='next/link'?{default:({children,...props})=>React.createElement('a',props,children)}:n==='@/components/media/MediaPresentation'?load('components/media/MediaPresentation.tsx'):n==='@/lib/creativeMedia'?load('lib/creativeMedia.ts'):n==='./worldProof'?load('lib/worldProof.ts'):n.endsWith('catalog.module.css')?{default:{}}:n==='@/lib/commerce'?load('lib/commerce.ts'):n==='@/lib/serviceOffers'?load('lib/serviceOffers.ts'):n==='./ArtworkPicker'?{default:()=>null}:n==='./OfferPresentation'?load('components/commerce/OfferPresentation.tsx'):n==='./OfferMeasurement'?load('components/commerce/OfferMeasurement.tsx'):n==='./ProviderEmbed'?load('components/commerce/ProviderEmbed.tsx'):require(n),m,m.exports);return m.exports;}
const Offer=load('components/commerce/OfferPresentation.tsx').default,Embed=load('components/commerce/ProviderEmbed.tsx').default;
test('affiliate presentation discloses commission next to sponsored action and escapes content',()=>{const html=renderToStaticMarkup(React.createElement(Offer,{preview:false,offer:{category:'selects',provider:'affiliate_external',title:'<script>bad</script>',description:'Fixture',pricing:'Merchant price',href:'https://example.com',cta:'Visit merchant',disclosure:'I may earn a commission if you buy through this link.'}}));assert.match(html,/commission/);assert.match(html,/sponsored noopener noreferrer/);assert.doesNotMatch(html,/<script>/);assert.match(html,/does not verify external purchases/);});
test('Blaze loads only on explicit choice and never embeds unsupported hosts',()=>{let html=renderToStaticMarkup(React.createElement(Embed,{src:'https://player.beatstars.com/?storeId=123',fallback:'https://www.beatstars.com'}));assert.match(html,/Load BeatStars player/);assert.doesNotMatch(html,/<iframe/);html=renderToStaticMarkup(React.createElement(Embed,{src:'https://evil.com',fallback:'https://www.beatstars.com'}));assert.doesNotMatch(html,/Load BeatStars/);assert.match(html,/unavailable/);});

test('incomplete private preview remains visual and cannot initiate commerce',()=>{const html=renderToStaticMarkup(React.createElement(Offer,{preview:true,offer:{category:'services',provider:'cosmic_service',title:'Creative Development Session',requirements:['Add cover artwork.'],href:'/services/inquire?offer=creative-direction-session'}}));assert.match(html,/Creative Development Session/);assert.match(html,/Artwork will appear here/);assert.match(html,/Add cover artwork/);assert.match(html,/disabled/);assert.doesNotMatch(html,/href=/);});
test('structured content and legacy FAQ render together safely',()=>{const html=renderToStaticMarkup(React.createElement(Offer,{preview:true,offer:{category:'services',provider:'cosmic_service',title:'Fixture',benefits:['Clarity'],included:'One session\nWritten notes',faq:'Legacy content',faqItems:[{question:'How?',answer:'Together'}],supportingImages:[{url:'https://example.com/art.jpg',caption:'Work sample'}]}}));for(const value of ['Clarity','One session','Written notes','Legacy content','Together','Work sample'])assert.ok(html.includes(value));});

test('service picker renders existing canonical service identifiers without free-form destinations',()=>{const Selector=load('components/commerce/OfferingEditor.tsx').ServiceSelector;const html=renderToStaticMarkup(React.createElement(Selector,{value:'/services/inquire?offer=creative-direction-session',onChange:()=>{}}));assert.match(html,/value="creative-direction-session" selected/);assert.match(html,/artist-world-audit/);assert.match(html,/song-project-development-pack/);assert.doesNotMatch(html,/<input/);});

test('media does not embed or load provider scripts before visitor choice',()=>{const Media=load('components/media/MediaPresentation.tsx').default;const base={title:'Process',description:'Inside the session',url:'https://youtu.be/abcdefghijk',links:[]};const html=renderToStaticMarkup(React.createElement(Media,{item:base}));assert.match(html,/Load video/);assert.doesNotMatch(html,/<iframe|<script/);const instagram=renderToStaticMarkup(React.createElement(Media,{item:{...base,url:'https://www.instagram.com/reel/Abc123/'}}));assert.match(instagram,/Open on Instagram/);assert.doesNotMatch(instagram,/<iframe|<script/);});

test('affiliate CTA retains the server href, displays the merchant and hostname, and stays inert in preview',()=>{
 const offer={slug:'fixture',category:'selects',merchant:'Example merchant',title:'Test tools',provider:'affiliate_external',cta:'Visit store',disclosure:'Commission disclosure',href:'https://example.invalid/verified-path'};
 const render=preview=>renderToStaticMarkup(React.createElement(Offer,{offer,preview}));
 const html=render(false);
 assert.match(html,/Merchant · Example merchant/);
 assert.match(html,/Opens example.invalid in a new tab/);
 assert.match(html,/href="https:\/\/example.invalid\/verified-path"/);
 assert.ok(html.indexOf('Commission disclosure')<html.indexOf('Visit store'));
 assert.doesNotMatch(render(true),/href="https:\/\/example.invalid/);
});
test('coming soon has no action, measurement or embed even with stale provider fields',()=>{
 const html=renderToStaticMarkup(React.createElement(Offer,{offer:{status:'coming_soon',artwork:'https://example.com/a.png',provider:'hosted_digital_product',title:'Preview',href:'https://example.com/buy',cta:'Buy'}}));
 assert.match(html,/Coming soon/);assert.doesNotMatch(html,/<a |Buy|measurement|iframe|example\.com\/buy/);
});

test('operator table separates spreadsheet preview, drafts and unavailable fulfillment',()=>{
 const Panel=load('components/commerce/CatalogPanel.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Panel,{offers:[{_id:'fixture',title:'Test course',provider:'hosted_digital_product',status:'draft',description:'Future',artwork:'cover',deliverableRef:'opaque-private-reference'}],providers:[]}));
 for(const text of ['Starter CSV','Excel template','Preview changes','Search','Needs registered PDFs','Test course','/creator/marketplace/preview?id=fixture'])assert.ok(html.includes(text));
 assert.doesNotMatch(html,/opaque-private-reference|Confirm import/);
});
test('service action only invites inquiry and course announcements have no enrollment',()=>{
 const render=offer=>renderToStaticMarkup(React.createElement(Offer,{offer}));
 assert.match(render({provider:'cosmic_service',href:'/services/inquire?offer=artist-world-audit',cta:'Book now'}),/Start an inquiry/);
 const course=render({provider:'hosted_digital_product',productType:'course',status:'coming_soon',artwork:'https://example.org/cover',title:'Course',cta:'Enroll',longDescription:'Full description',productRequirements:'Headphones'});
 assert.match(course,/Headphones/);assert.match(course,/Full description/);assert.doesNotMatch(course,/Enroll|<a /);
});
test('sandbox checkout only appears on an eligible non-preview offer',()=>{
 const offer={sandbox:true,provider:'hosted_digital_product',category:'originals',title:'Example',slug:'example',artwork:'https://example.org/a'};
 const render=(value,preview=false)=>renderToStaticMarkup(React.createElement(Offer,{offer:value,preview}));
 const view=checkoutSession=>renderToStaticMarkup(React.createElement(Offer,{offer,checkoutSession}));
 assert.match(view('authenticated'),/Checking buyer access/);
 assert.match(view('unauthenticated'),/Sign in for test checkout/);
 assert.match(view('unauthenticated'),/callbackUrl=%2Fshop%2Fexample/);
 assert.match(view('loading'),/Checking sign-in/);
 assert.doesNotMatch(render(offer,true)+render({...offer,status:'coming_soon'}),/Checking buyer access|Sign in for test checkout|Checking sign-in/);
 for(const html of [render(offer,true),render({...offer,status:'coming_soon'}),render({...offer,sandbox:false})])assert.doesNotMatch(html,/Open Stripe test checkout/);
});
test('operator starts with private delivery verification pending and no publication action',()=>{
 const Panel=load('components/commerce/StudioFiles.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Panel,{offer:{_id:'fixture',title:'Example'},disabled:false,dirty:false}));
 assert.match(html,/Checking files/);assert.doesNotMatch(html,/Publish for sandbox|product-assets/);
});
