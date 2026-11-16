const {test}=require('node:test'),assert=require('node:assert/strict');
const {publicAudioSource:s}=require('../../shared/publicAudioSource');
const {trackProjection,eligibleTrack}=require('../lib/publicCreatorUniverse');
test('Only canonical static Realm audio paths and stable HTTPS references are accepted',()=>{
 for(const realm of [0,44,55,101,202,303])assert.equal(s(`/music/realms/${realm}/Glory-n-Power.mp3`).kind,'same-origin');
 assert.equal(s('https://example.invalid/song.mp3').kind,'https');
 assert.equal(s('').kind,'missing');
 for(const url of ['/api/upload','https://example.invalid/api/upload','https://example.invalid/creator/private.mp3','/creator/private.mp3','/music/realms/55/../private.mp3','/music/realms/55/%2e%2e.mp3','/music/realms/55/%2fsecret.mp3','//evil.invalid/a.mp3','C:\\private.mp3','file:///tmp/private.mp3','/music/realms/999/a.mp3','/music/realms/55/a.mp3?token=x','https://user:pass@example.invalid/a','https://example.invalid/a?X-Amz-Signature=x','https://example.invalid/a?redirect=https://evil.invalid','http://example.invalid/a','javascript:alert(1)'])assert.equal(s(url).url,null,url);
});
test('Projection preserves relative queue reference without granting publication or access',()=>{
 const t={_id:'fictional',visibility:'listed',status:'demo',playbackStatus:'playable',audioUrl:'/music/realms/55/Glory-n-Power.mp3',realmId:55};
 assert.equal(eligibleTrack(t,new Set()),true);assert.equal(trackProjection(t).audioUrl,t.audioUrl);
 assert.equal(trackProjection({...t,accessTier:'signup'}).audioUrl,null);
 assert.equal(eligibleTrack({...t,visibility:'private'},new Set()),false);
 assert.equal(eligibleTrack({...t,releaseWorldId:'draft'},new Set()),false);
 assert.equal(trackProjection({...t,playbackStatus:'preview'}).audioUrl,null);
 assert.equal(trackProjection({...t,playbackStatus:'preview',previewAudioUrl:'/music/realms/55/preview.mp3'}).audioUrl,'/music/realms/55/preview.mp3');
});
