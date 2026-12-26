/** Public navigation only; access gates remain authoritative at each destination. */
export const publicDestinations = [
  { href: '/', label: 'Home', description: 'Start with the music', icon: '○' },
  { href: '/nexus', label: 'Nexus', description: 'Discover music and release worlds', icon: '∿' },
  { href: '/services', label: 'Services', description: 'Sessions, production, digital work and lessons', icon: '◇' },
  { href: '/media', label: 'Media', description: 'Inside the creative process', icon: '▷' },
  { href: '/shop', label: 'Shop', description: 'Music, services and creative tools', icon: '▱' },
  { href: '/creator', label: 'Creator', description: 'Build your own · sign-in and access required', icon: '⌑' },
];
export const primaryDestinations = publicDestinations.filter(item =>
  ['/nexus','/services','/media','/shop'].includes(item.href)
);
export function isRouteActive(path: string | null, href: string) {
  const base = href.split('#')[0];
  return path === base || (base !== '/' && base !== '/creator' && !!path?.startsWith(base+'/'));
}
export function isPublicWorld(path: string | null) {
  return path === '/demo/world' || /^\/releases\/[^/]+\/?$/.test(path ?? '');
}
export function isPublicJourney(path: string | null) {
  return /^\/(artists\/[^/]+|realms\/(0|44|55|101|202|303)|find-your-realm)\/?$/.test(path ?? '') || path === '/' || path === '/nexus' || path === '/services' || path?.startsWith('/services/') || path === '/media' || path === '/shop' || path?.startsWith('/shop/') || isPublicWorld(path);
}
