const {createHash}=require('node:crypto');
const c=require('./commerceCatalog');
const {defaults,kinds}=require('./catalogFields');
const columns='slug title productType topic shopCollection price currency status description subtitle longDescription pricing featured sortOrder artwork destination deliverableRef included productRequirements tags seoTitle seoDescription merchant recommendation cta id revision'.split(' ');
const hidden=['artwork','destination','deliverableRef'];
const danger=/^[\s\uFEFF]*[=+@\-＝＋－＠]|^[\t\r\n]/u;
function encode(rows){
 const cell=v=>{
  let s=String(v??'');
  if(danger.test(s)||s.startsWith("'")||s==='[CLEAR]')s="'"+s;
  return '"'+s.replaceAll('"','""')+'"';
 };
 return '\ufeff'+[columns,...rows.map(o=>columns.map(k=>o[k]))].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
}
function exportRows(rows){
 return encode(rows.map(o=>{
  const row={...o,id:String(o._id),revision:o.revision??0,productType:o.productType||defaults[o.provider]};
  for(const k of columns)if((o.privateReview&&!['id','revision','slug','status','productType'].includes(k))||hidden.includes(k)||/https?:\/\/|bearer\s|(?:sk|rk)_(?:test|live)_/i.test(String(row[k])))row[k]='';
  return row;
 }));
}
function parse(csv){
 if(typeof csv!=='string'||Buffer.byteLength(csv)>384*1024||/[\0\uFFFD]/.test(csv))c.fail('Use UTF-8 CSV up to 384 KiB.');
 const rows=[];let row=[],value='',quoted=false,closed=false;
 const src=csv.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n';
 for(let i=0;i<src.length;i++){
  const ch=src[i];
  if(quoted){
   if(ch!=='"')value+=ch;
   else if(src[i+1]==='"'){value+='"';i++;}
   else {quoted=false;closed=true;}
  }else if(ch===','||ch==='\n'){
   row.push(value);value='';closed=false;
   if(ch==='\n'){rows.push(row);row=[];}
  }else if(ch==='"'&&!value&&!closed)quoted=true;
  else if(ch==='"'||closed)c.fail('Invalid quoting at row '+(rows.length+1)+', column '+(row.length+1));
  else value+=ch;
 }
 if(quoted)c.fail('Unclosed quote at row '+(rows.length+1)+', column '+(row.length+1));
 const header=rows.shift();
 if(header.length!==columns.length||!columns.every(k=>header.includes(k)))c.fail('Row 1 must contain each template heading exactly once.');
 while(rows.length&&rows.at(-1).every(v=>!v))rows.pop();
 if(!rows.length||rows.length>250)c.fail('Include 1–250 products per batch.');
 return rows.map((r,i)=>({row:i+2,count:r.length,data:Object.fromEntries(header.map((k,j)=>[k,(r[j]||'').trim()]))}));
}
const providerCategories={affiliate_external:'selects',cosmic_service:'services',beatstars:'music',hosted_digital_product:'originals'};
function plan(csv,records,providers){
 const parsed=parse(csv),seen=new Set(),changes=[],results=[];
 const bySlug=new Map(records.map(o=>[o.slug,o]));
 for(const {row,count,data} of parsed){
  if(!Object.values(data).some(Boolean))continue;
  const {slug,id,revision}=data,old=bySlug.get(slug);
  let column='slug';
  const check=(key,ok,msg)=>{column=key;if(!ok)c.fail(msg);};
  try{
   check('row',count===columns.length,'Column count differs from template.');
   check('slug',/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)&&slug.length<=80,'Use a lowercase slug.');
   check('slug',!seen.has(slug),'Duplicate slug.');seen.add(slug);
   check('id',!id||String(old?._id||'')===id,'ID and slug conflict. Export again.');
   check('revision',old?!!id&&revision===String(old.revision??0):!revision,'Existing slug or stale revision. Use a fresh export.');
   const type=data.productType||old?.productType||defaults[old?.provider];
   check('productType',Object.hasOwn(kinds,type)&&(!old||type===(old.productType||defaults[old.provider])),'Choose a supported type. Change existing types in Marketplace.');
   const provider=old?.provider||kinds[type];
   const next=old?{...old}:{provider,category:providerCategories[provider],display:type==='service'?'internal':'external',status:'draft'};
   const fields=[];
   for(const key of columns){
    if(['id','revision'].includes(key)||!data[key])continue;
    const raw=data[key];
    check(key,raw!=='[CLEAR]'||!['productType','topic','status','title'].includes(key),'Required value cannot be cleared.');
    let value=raw==='[CLEAR]'?'':raw.startsWith("'")?raw.slice(1):raw;
    if(['featured','sortOrder'].includes(key)){
     check(key,/^\d{1,3}$/.test(value||'0'),'Use 0–999.');value=Number(value);
    }
    if(key==='price'&&value&&/^\d{1,7}(\.\d{1,2})?$/.test(value))value=Number(value).toFixed(2);
    const prior=key==='productType'?type:old?.[key];
    if(!old||String(prior??'')!==String(value)){next[key]=value;fields.push(key);}
   }
   check('status',next.status===(old?.status||'draft'),'Change visibility only in Marketplace.');
   check('status',!fields.length||(!old?.privateReview&&next.status==='draft'),'Only editable drafts can change. Review live offers individually.');
   check('title',!!next.title,'Title required.');
   check('topic',!!next.topic||!!old,'Choose a category.');
   column='artwork';
   check('artwork',!data.artwork||!next.artwork||!!c.https(next.artwork),'Use a public HTTPS cover.');
   column='destination';
   if(data.destination&&next.destination){
    if(provider==='hosted_digital_product')c.fail('Use a private deliverable reference instead.');
    c.destination(provider,next.destination,providers.find(p=>p.type===provider)?.allowedHosts||[]);
   }
   column='row';
   if(fields.length){
    for(const [key,max] of Object.entries({title:160,subtitle:180,description:4000,longDescription:5000,pricing:300,productRequirements:1500,included:3000,tags:400,seoTitle:100,seoDescription:300,merchant:160,recommendation:1500,cta:80,deliverableRef:100})){
     check(key,!next[key]||next[key].length<=max,'Maximum '+max+' characters.');
    }
    check('topic',!next.topic||['Music & Production','Creative Technology','Daily Practice','Movement','Lifestyle'].includes(next.topic),'Choose a Shop category.');
    check('shopCollection',!next.shopCollection||(['COSMIC Studio','Studio Essentials','Creative Workflow','Creator Infrastructure'].includes(next.shopCollection)&&!(type==='affiliate'&&next.shopCollection==='COSMIC Studio')),'Choose a valid collection.');
    column='shopCollection';
    const input=c.offeringInput(next);
    if((!old&&input.price)||fields.includes('price')||fields.includes('currency')){
     if(!data.pricing||data.pricing===old?.pricing)input.pricing=input.price?'Proposed '+input.currency+' '+input.price:'';
    }
    if(input.productType==='free'&&!data.pricing)input.pricing='Free';
    if(fields.includes('destination')||fields.includes('merchant'))input.affiliateConfirmed=false;
    changes.push({row,id,revision:Number(revision),input});
   }
   results.push({row,slug,action:!old?'create':fields.length?'update':'unchanged',fields});
  }catch(e){
   if(!e.status)throw e;
   if(column==='shopCollection'){
    const key=['currency','price','topic','shopCollection','deliverableRef'].find((_,i)=>[/currency|Pair/i,/price/i,/category/i,/collection/i,/opaque/i][i].test(e.message));
    column=key||column;
   }
   results.push({row,slug,column,action:'conflict',error:e.message});
  }
 }
 const digest=createHash('sha256').update(JSON.stringify([csv,results,changes])).digest('hex');
 return {digest,results,changes,valid:results.length>0&&!results.some(r=>r.error)};
}
module.exports={columns,encode,parse,plan,exportRows};
