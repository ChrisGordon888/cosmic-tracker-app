// Explicit maintenance operation. Never loads .env or defaults to an application URI.
const mongoose=require('mongoose');
(async()=>{
 const uri=process.env.LISTENING_INDEX_URI,name=process.env.LISTENING_INDEX_DATABASE;
 if(process.env.LISTENING_INDEX_CONFIRM!=='PROVISION_LISTENING_INDEXES'||!uri||!name)throw Error('Explicit URI, database and confirmation required');
 await mongoose.connect(uri,{dbName:name,autoCreate:false,autoIndex:false});
 try{for(const Model of [require('../models/ListeningAttempt'),require('../models/ListeningRate')]){await Model.createCollection();await Model.createIndexes();}console.log('Listening indexes provisioned. No catalog records changed.');}finally{await mongoose.disconnect();}
})().catch(()=>{console.error('Listening index provisioning failed; inspect configuration privately.');process.exitCode=1;});
