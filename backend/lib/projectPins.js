const {z}=require('zod');
const ids=z.array(z.string().regex(/^[a-f\d]{24}$/i).transform(value=>value.toLowerCase())).max(100).refine(values=>new Set(values).size===values.length,'Duplicate project');
async function list(User,ownerId){const user=await User.findById(ownerId).select('projectPins').lean();return (user?.projectPins||[]).map(String);}
async function save(User,World,ownerId,input,expected){
 const next=ids.parse(input),before=ids.parse(expected);
 const count=await World.countDocuments({_id:{$in:next},ownerId});if(count!==next.length)throw Error('Owned projects required.');
 const record=await User.findOneAndUpdate({_id:ownerId,...(before.length?{projectPins:before}:{$or:[{projectPins:[]},{projectPins:{$exists:false}}]})},{$set:{projectPins:next}},{new:true,runValidators:true});
 if(!record)throw Error('Project pins changed. Refresh and retry.');return record.projectPins.map(String);
}
module.exports={list,save};
