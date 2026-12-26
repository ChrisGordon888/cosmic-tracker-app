const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function compile(file,resolve,env){const m={exports:{}};const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;vm.runInNewContext(`(function(require,module,exports){${js}})`,{process:{env}})(resolve,m,m.exports);return m.exports;}
const policy=compile('src/server/anonymousStaging.ts',require,{});
const env=()=>({COSMIC_LOCAL_STAGING:'1',COSMIC_STAGING_ANONYMOUS:'1',NODE_ENV:'development',PORT:'3001',NEXTAUTH_URL:'http://localhost:3001',NEXT_PUBLIC_GRAPHQL_URL:'http://localhost:4001/graphql',NEXTAUTH_SECRET:'fictional-staging-secret-at-least-32'});
test('anonymous mode cannot activate in production, another port, or without dedicated secret',()=>{assert.equal(policy.anonymousStaging({}),false);assert.equal(policy.anonymousStaging(env()),true);for(const [key,value]of Object.entries({NODE_ENV:'production',COSMIC_LOCAL_STAGING:undefined,PORT:'3000',NEXTAUTH_SECRET:undefined,NEXT_PUBLIC_GRAPHQL_URL:'http://localhost:4000/graphql'}))assert.throws(()=>policy.anonymousStaging({...env(),[key]:value}),/validated local launcher/);});
test('actual NextAuth route disables provider initialization and preserves signed session callbacks',()=>{
 let factories=0,options;
 function resolve(name){if(name==='next-auth')return input=>{options=input;return input;};if(name.startsWith('next-auth/providers/'))return ()=>{factories++;return {id:'fixture'};};if(name==='@/server/anonymousStaging')return policy;if(name==='@/server/backendAccessToken')return {backendAccessToken:()=> 'fixture-signed-token'};throw Error(name);}
 compile('src/pages/api/auth/[...nextauth].ts',resolve,env());assert.equal(factories,0);assert.equal(options.providers.length,0);assert.equal(options.secret,env().NEXTAUTH_SECRET);assert.equal(options.session.strategy,'jwt');assert.equal(typeof options.callbacks.jwt,'function');
 compile('src/pages/api/auth/[...nextauth].ts',resolve,{...env(),COSMIC_STAGING_ANONYMOUS:undefined});assert.equal(factories,2);assert.equal(options.providers.length,2);
});
test('delivery NextAuth initializes Google alone and rejects an empty provider configuration',()=>{
 const initialized=[];
 function resolve(name){
  if(name==='next-auth')return options=>options;
  if(name.startsWith('next-auth/providers/'))return options=>{
   initialized.push(name);
   return options;
  };
  if(name==='@/server/anonymousStaging')return policy;
  if(name==='@/server/backendAccessToken')return {};
  throw Error(name);
 }
 const route='src/pages/api/auth/[...nextauth].ts';
 const google={NEXTAUTH_SECRET:env().NEXTAUTH_SECRET,NEXT_PUBLIC_DELIVERY_OAUTH:'google',GOOGLE_ID:'fixture',GOOGLE_SECRET:'fixture'};
 const options=compile(route,resolve,google).default;
 assert.deepEqual(initialized,['next-auth/providers/google']);
 assert.equal(options.providers.length,1);
 assert.equal(options.session.strategy,'jwt');
 assert.throws(()=>compile(route,resolve,{...google,GOOGLE_SECRET:''}),/configured OAuth/);
});
