import Link from 'next/link';
import { PUBLIC_REALM_IDS } from '@/lib/publicRealmNavigation';
import { REALM_NAMES, REALM_COLORS } from '@/lib/musicRegistry';
export default function PublicRealmNavigation({realmId}:{realmId?:number}) {
  return <nav aria-label="Explore all Realms" className="realm-index">
    {PUBLIC_REALM_IDS.map(id=><Link key={id} href={`/realms/${id}`} aria-current={id===realmId?'page':undefined} className="rounded-full border border-white/25 px-3 py-2 text-sm text-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"><i aria-hidden="true" style={{color:REALM_COLORS[id]}}/>{REALM_NAMES[id]}</Link>)}
  </nav>;
}
