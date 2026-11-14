/** A presentation-only write, deliberately separate from publication/editorial mutations. */
async function setArtistPresentation(Model, ownerId, id, included, expectedUpdatedAt) {
 const version=new Date(/^\d+$/.test(expectedUpdatedAt) ? Number(expectedUpdatedAt) : expectedUpdatedAt);
 if(!Number.isFinite(version.getTime()))throw new Error('Reload before changing Artist Universe presentation.');
 const record=await Model.findOneAndUpdate({_id:id,ownerId,updatedAt:version},{$set:{artistUniverseIncluded:included}},{new:true,runValidators:true});
 if(!record)throw new Error('Recording or World unavailable, or changed since loading. Reload before retrying.');
 return record;
}
module.exports={setArtistPresentation};
