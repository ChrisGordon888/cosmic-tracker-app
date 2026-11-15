import {REALM_ORDER,type RealmId} from './musicRegistry';
export function orderArtistCatalog<T extends {title:string;realmId:number|null}>(songs:T[],realm:string,sort:string):T[]{
 return songs.filter(t=>realm==='all'||String(t.realmId??'unassigned')===realm).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='realm'?((REALM_ORDER.indexOf(a.realmId as RealmId)+1||99)-(REALM_ORDER.indexOf(b.realmId as RealmId)+1||99)||a.title.localeCompare(b.title)):0);
}
