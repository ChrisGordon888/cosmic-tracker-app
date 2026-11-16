import {playerRealm} from './playerRealm';
import type {MusicTrack} from '@/context/MusicPlayerProvider';
export type ArtistSong={id:string;title:string;worldId:string|null;realmId:number|null;trackNumber:number;isFocusTrack:boolean;publicCanon:boolean;audioUrl:string|null};
export type ArtistWorld={id:string;title:string;href:string;artwork:string|null;summary:string;releaseType:string};
export type ArtistUniverse={id:string;name:string;tagline:string;bio:string;avatarUrl:string|null;heroUrl:string|null;featuredWorldId:string|null;featuredWorldIds?:string[];worlds:ArtistWorld[];tracks:ArtistSong[];media:{id:string;title:string;description:string;url:string;thumbnail:string|null;topic:string}[];offers:{title:string;href:string}[]};
export function artistQueue(artist:ArtistUniverse):MusicTrack[]{return artist.tracks.filter(t=>!!t.audioUrl).map(t=>({id:`release-${t.id}`,trackTitle:t.title,trackUrl:t.audioUrl!,artist:artist.name,...playerRealm(t.realmId),releaseWorldId:t.worldId??undefined}));}
export function atlasSongs(artist:ArtistUniverse,worldId:string|null,search:string){return artist.tracks.filter(t=>(!worldId||t.worldId===worldId)&&t.title.toLowerCase().includes(search.trim().toLowerCase()));}
export function artistSongState(song:ArtistSong,playingId:string|undefined,isPlaying:boolean){
 if(playingId===`release-${song.id}`)return isPlaying?'Playing':'Paused';
 return song.audioUrl?'Ready to listen':'Playback unavailable here';
}
export function artistArtwork(artist:ArtistUniverse,song?:ArtistSong){return artist.worlds.find(w=>w.id===song?.worldId)?.artwork||null;}
export function stageSongs(songs:ArtistSong[],selectedId?:string,playingId?:string){
 const result=songs.slice(0,6);
 for(const id of [playingId?.replace(/^release-/,''),selectedId]){const song=songs.find(t=>t.id===id);if(song&&!result.includes(song)){const index=result.findLastIndex(t=>t.id!==selectedId&&`release-${t.id}`!==playingId);if(index>=0)result[index]=song;}}
 return result;
}

/** Public projection already strips unavailable audio; World playback uses sequence, not Canon rank. */
export function artistWorldQueue(artist:ArtistUniverse,worldId:string){
 return artistQueue({...artist,tracks:artist.tracks.filter(song=>song.worldId===worldId).sort((a,b)=>a.trackNumber-b.trackNumber)});
}
export function artistPlaybackLabel(song:ArtistSong,playingId:string|undefined,isPlaying:boolean){
 if(!song.audioUrl)return 'Playback unavailable';
 return playingId===`release-${song.id}`?(isPlaying?'Pause':'Resume'):'Play';
}
