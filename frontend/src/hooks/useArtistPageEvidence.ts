'use client';
import {gql,useQuery} from '@apollo/client';
import type {ArtistPageEvidence} from '@/lib/artistPageState';
const QUERY=gql`query ArtistPageCurationEvidence($creatorId:ID!){publicCreatorUniverse(creatorId:$creatorId){id tracks{id audioUrl}}}`;
/** Existing read-only anonymous projection: no scheduled World read or publication mutation. */
export function useArtistPageEvidence(ownerId?:string){
 const result=useQuery<{publicCreatorUniverse:{id:string;tracks:{id:string;audioUrl:string|null}[]}|null}>(QUERY,{variables:{creatorId:ownerId},skip:!ownerId,fetchPolicy:'network-only',notifyOnNetworkStatusChange:true});
 const evidence:ArtistPageEvidence={loading:!ownerId||result.loading,failed:!!result.error,available:!!result.data?.publicCreatorUniverse,ids:new Set(result.data?.publicCreatorUniverse?.tracks.filter(t=>t.audioUrl).map(t=>t.id)??[])};
 return {evidence,refresh:result.refetch};
}
