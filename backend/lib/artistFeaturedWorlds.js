const {z}=require('zod');
const ids=z.array(z.string().regex(/^[a-f\d]{24}$/i).transform(value=>value.toLowerCase())).max(50).refine(values=>new Set(values).size===values.length,'Duplicate World');
async function list(User,ownerId){const row=await User.findOne({_id:ownerId}).select('artistFeaturedWorldIds').lean();return (row?.artistFeaturedWorldIds||[]).map(String);}
async function save(User,World,ownerId,input,expected){
 const next=ids.parse(input),before=ids.parse(expected),added=next.filter(id=>!before.includes(id));
 if(await World.countDocuments({_id:{$in:added},ownerId})!==added.length)throw Error('Owned Worlds required.');
 if(await World.countDocuments({_id:{$in:added},ownerId,visibility:'public',status:{$in:['active','released']},artistUniverseIncluded:{$ne:false}})!==added.length)throw Error('Feature only included Public Active/Released Worlds.');
 const row=await User.findOneAndUpdate({_id:ownerId,...(before.length?{artistFeaturedWorldIds:before}:{$or:[{artistFeaturedWorldIds:[]},{artistFeaturedWorldIds:{$exists:false}}]})},{$set:{artistFeaturedWorldIds:next}},{new:true,runValidators:true});
 if(!row)throw Error('Featured selections changed. Refresh and retry.');return row.artistFeaturedWorldIds.map(String);
}
module.exports={list,save};
