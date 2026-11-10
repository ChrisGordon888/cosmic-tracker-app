import {playerRealm} from './playerRealm';
import type {MusicTrack} from '@/context/MusicPlayerProvider';
export type ArtistSong={id:string;title:string;worldId:string|null;realmId:number|null;trackNumber:number;isFocusTrack:boolean;publicCanon:boolean;audioUrl:string|null};
export type ArtistWorld={id:string;title:string;href:string;artwork:string|null;summary:string;releaseType:string};
export type ArtistUniverse={id:string;name:string;tagline:string;bio:string;avatarUrl:string|null;heroUrl:string|null;featuredWorldId:string|null;worlds:ArtistWorld[];tracks:ArtistSong[];media:{id:string;title:string;description:string;url:string;thumbnail:string|null;topic:string}[];offers:{title:string;href:string}[]};
export function artistQueue(artist:ArtistUniverse):MusicTrack[]{return artist.tracks.filter(t=>!!t.audioUrl).map(t=>({id:`release-${t.id}`,trackTitle:t.title,trackUrl:t.audioUrl!,artist:artist.name,...playerRealm(t.realmId),releaseWorldId:t.worldId??undefined}));}
export function atlasSongs(artist:ArtistUniverse,worldId:string|null,search:string){return artist.tracks.filter(t=>(!worldId||t.worldId===worldId)&&t.title.toLowerCase().includes(search.trim().toLowerCase()));}
