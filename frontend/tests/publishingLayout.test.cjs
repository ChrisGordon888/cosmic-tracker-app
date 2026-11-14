const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('Publication controls reserve full width for status and activation rather than shrinking copy',()=>{
 const page=fs.readFileSync('src/app/creator/releases/[slug]/publish/page.tsx','utf8');
 const section=page.slice(page.lastIndexOf('<section',page.indexOf('Publication Controls')),page.indexOf('{publishState.error ||'));
 assert.match(section,/grid min-w-0 gap-5/);assert.match(section,/basis-full/);assert.match(section,/whitespace-normal/);assert.doesNotMatch(section,/shrink-0|lg:flex-row/);
 assert.match(section,/Activate for Artist Universe/);assert.match(section,/!readiness.ready \|\| mutating/);assert.match(section,/handleUnpublish/);assert.match(section,/handleArchive/);
});
