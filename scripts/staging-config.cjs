const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('../backend/node_modules/dotenv');
const protectedKey = /^(MONGODB_|NEXTAUTH_|NEXT_PUBLIC_|SERVICES_|STRIPE_|BLOB_|LISTENING_|GOOGLE_|GITHUB_|FRONTEND_URL$|PORT$|NODE_OPTIONS$|NODE_PATH$|COSMIC_LOCAL_STAGING$|COSMIC_STAGING_ANONYMOUS$)/;
const permitted = /^(MONGODB_URI|NEXTAUTH_SECRET|NEXTAUTH_URL|NEXT_PUBLIC_GRAPHQL_URL|NEXT_PUBLIC_LISTENING_ENABLED|FRONTEND_URL|PORT|GOOGLE_ID|GOOGLE_SECRET|GITHUB_ID|GITHUB_SECRET|SERVICES_[A-Z_]+|STRIPE_[A-Z_]+|BLOB_[A-Z_]+|RESEND_API_KEY|LISTENING_[A-Z_]+)$/;
function fail(message) { throw new Error(message); }
function databaseName(uri) {
  try { const u = new URL(uri); if (!['mongodb:', 'mongodb+srv:'].includes(u.protocol) || !u.hostname || u.searchParams.has('dbName')) return null; return decodeURIComponent(u.pathname.slice(1)); } catch { return null; }
}
function validateEffective(env, role) {
  if (databaseName(env.MONGODB_URI) !== 'cosmic-v6-staging') fail('Staging database must be cosmic-v6-staging.');
  const expected = { PORT: role === 'backend' ? '4001' : '3001', FRONTEND_URL:'http://localhost:3001', NEXTAUTH_URL:'http://localhost:3001', NEXT_PUBLIC_GRAPHQL_URL:'http://localhost:4001/graphql', SERVICES_BACKEND_URL:'http://localhost:4001', SERVICES_PUBLIC_URL:'http://localhost:3001', LISTENING_COLLECTION_ENABLED:'false', LISTENING_REPORTS_ENABLED:'false', NEXT_PUBLIC_LISTENING_ENABLED:'false', SERVICES_PAYMENT_MODE:'disabled', SERVICES_LIVE_ENABLED:'false' };
  for (const [key,value] of Object.entries(expected)) if (env[key] !== value) fail(`Invalid staging ${key}.`);
  if (!env.NEXTAUTH_SECRET || env.NEXTAUTH_SECRET.length < 32) fail('Dedicated staging NEXTAUTH_SECRET (at least 32 characters) required.');
  for (const [key,value] of Object.entries(env)) if (key.startsWith('STRIPE_') && (/^(sk|pk|rk)_live_/.test(value) || /LIVE/.test(key) && value)) fail('Live Stripe configuration is forbidden.');
}
function configuration({backend, frontend, auth, inherited={}, developmentSecrets=[], anonymous=false}) {
  if (Object.keys(inherited).some(k => protectedKey.test(k) && inherited[k])) fail('Inherited application environment detected. Use a clean shell environment.');
  for (const file of [backend, frontend, auth]) for (const key of Object.keys(file)) if (!permitted.test(key)) fail(`Unsupported staging variable: ${key}.`);
  if (!auth.NEXTAUTH_SECRET || developmentSecrets.includes(auth.NEXTAUTH_SECRET)) fail('Dedicated staging authentication secret is missing or reused from development.');
  for (const file of [backend,frontend]) if (file.NEXTAUTH_SECRET && file.NEXTAUTH_SECRET !== auth.NEXTAUTH_SECRET) fail('Staging authentication secrets disagree.');
  if (!anonymous) for (const key of ['GOOGLE_ID','GOOGLE_SECRET','GITHUB_ID','GITHUB_SECRET']) if (!auth[key]) fail(`Staging authentication requires ${key}.`);
  if (!backend.SERVICES_INTAKE_SECRET || backend.SERVICES_INTAKE_SECRET !== frontend.SERVICES_INTAKE_SECRET) fail('Staging intake secrets must be present and match.');
  for (const file of [backend,frontend,auth]) for (const [key,value] of Object.entries(file)) if (key.startsWith('STRIPE_') && value && /(?:SECRET_KEY|PUBLISHABLE_KEY|^STRIPE_KEY$)/.test(key) && !/^(sk|pk|rk)_test_/.test(value)) fail('Stripe API credentials must have a test prefix.');
  const defaults = {FRONTEND_URL:'http://localhost:3001',NEXTAUTH_URL:'http://localhost:3001',NEXT_PUBLIC_GRAPHQL_URL:'http://localhost:4001/graphql',SERVICES_BACKEND_URL:'http://localhost:4001',SERVICES_PUBLIC_URL:'http://localhost:3001',LISTENING_COLLECTION_ENABLED:'false',LISTENING_REPORTS_ENABLED:'false',NEXT_PUBLIC_LISTENING_ENABLED:'false',SERVICES_PAYMENT_MODE:'disabled',SERVICES_LIVE_ENABLED:'false'};
  // Defaults are explicit staging constants, never development-file values.
  const result = {};
  for (const [role,file] of Object.entries({backend,frontend})) {
    const env={...defaults,PORT:role==='backend'?'4001':'3001',...file,...auth,MONGODB_URI:backend.MONGODB_URI};
    // Auth file must not override application routing or service settings.
    if(Object.keys(auth).some(k=>!['NEXTAUTH_SECRET','GOOGLE_ID','GOOGLE_SECRET','GITHUB_ID','GITHUB_SECRET'].includes(k))) fail('Authentication file may contain only authentication keys.');
    validateEffective(env,role);
    if(anonymous){for(const key of ['GOOGLE_ID','GOOGLE_SECRET','GITHUB_ID','GITHUB_SECRET'])delete env[key];env.COSMIC_STAGING_ANONYMOUS='1';}
    result[role]=env;
  }
  return result;
}
function load(root, inherited=process.env, anonymous=false) {
  const read=(p,optional=false)=>{try{return dotenv.parse(fs.readFileSync(path.join(root,p)));}catch{if(optional)return {};fail(`Required staging file unavailable: ${p}`);}};
  const developmentSecrets=['backend/.env','frontend/.env.local'].map(p=>read(p,true).NEXTAUTH_SECRET).filter(Boolean);
  return configuration({backend:read('backend/.env.staging.local'),frontend:read('frontend/.env.staging.local'),auth:read('frontend/.env.staging.auth.local'),inherited,developmentSecrets,anonymous});
}
module.exports={configuration,validateEffective,load};
