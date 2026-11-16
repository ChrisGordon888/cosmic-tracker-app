/** Pure public-reference validation. Does not grant access, fetch media, or certify rights. */
function publicAudioSource(value) {
  if (typeof value !== 'string' || !value.trim()) return {kind:'missing',url:null};
  const source=value.trim();
  // Only static Realm recordings: no URLs, API routes, encoding, query, fragment or traversal.
  if (/^\/music\/realms\/(?:0|44|55|101|202|303)\/[A-Za-z0-9][A-Za-z0-9 _.-]*\.(?:mp3|wav|m4a|ogg|flac|aac)$/i.test(source) && !source.includes('..')) {
    return {kind:'same-origin',url:source};
  }
  if (source.startsWith('/') || source.includes('\\')) return {kind:'unsupported',url:null};
  try {
    const url=new URL(source);
    if(url.protocol!=='https:' || url.username || url.password) return {kind:'invalid',url:null};
    // Query-bearing sources may carry authorization, expiry or redirects. They require separate review.
    if(/^\/(?:api|admin|creator|auth)(?:\/|$)/i.test(url.pathname) || url.search || url.hash) return {kind:'unsupported',url:null};
    return {kind:'https',url:url.href};
  } catch {return {kind:'invalid',url:null};}
}
module.exports={publicAudioSource};
