const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,env,fetch,imports={}){const m={exports:{}};const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;vm.runInNewContext(`(function(require,module,exports){${code}})`,{process:{env},fetch,AbortSignal,URL})(name=>imports[name],m,m.exports);return m.exports;}
test('durable intake requires complete configuration; absent and partial setup fail closed',async()=>{let calls=0;const fetch=async()=>{calls++;return{ok:true}};await assert.rejects(()=>load('src/server/engagementIntake.ts',{},fetch).persistEngagement({}));assert.equal(calls,0);await assert.rejects(()=>load('src/server/engagementIntake.ts',{SERVICES_BACKEND_URL:'https://api.example.test'},fetch).persistEngagement({}));assert.equal(calls,0);});
test('durable intake uses configured backend and reports storage failure',async()=>{const env={SERVICES_BACKEND_URL:'https://api.example.test/',SERVICES_INTAKE_SECRET:'fictional'};const mod=load('src/server/engagementIntake.ts',env,async(url,options)=>{assert.equal(url,'https://api.example.test/services/intake');assert.equal(options.headers['x-services-key'],'fictional');return{ok:false}});await assert.rejects(()=>mod.persistEngagement({inquiryId:'fixture'}));});
test('inquiry persists before email; storage failure prevents send; acknowledgement failure preserves honest email success',async()=>{let events=[],failStore=false,failAck=false;const imports={'@/server/engagementIntake':{persistEngagement:async(_,status)=>{events.push(status||'persist');if(failStore||status&&failAck)throw Error('offline');}},'@/server/servicesInquiry':{validateInquiry:x=>x,sendInquiry:async()=>{events.push('email');return{ok:true,status:200,reference:'COS-fixture',message:'Accepted'}}}};
 const api=load('src/pages/api/services-inquiry.ts',{},null,imports).default;
 async function run(){const res={status(n){this.code=n;return this;},json(b){this.body=b;return this;},setHeader(){}};await api({method:'POST',headers:{host:'example.test'},body:{inquiryId:'fixture'}},res);return res;}
 assert.equal((await run()).code,200);assert.deepEqual(events,['persist','email','accepted']);events=[];failStore=true;assert.equal((await run()).code,503);assert.deepEqual(events,['persist']);events=[];failStore=false;failAck=true;assert.equal((await run()).body.ok,true);assert.deepEqual(events,['persist','email','accepted']);});

test('only a matching persisted backend reference releases the receipt', async()=>{
 const env={SERVICES_BACKEND_URL:'https://api.example.test',SERVICES_INTAKE_SECRET:'fictional'};
 const store=reference=>load('src/server/engagementIntake.ts',env,async()=>({ok:true,json:async()=>({reference})})).persistEngagement({inquiryId:'fixture'});
 await assert.rejects(store('COS-different'));
 assert.equal(await store('COS-fixture'),'COS-fixture');
});
