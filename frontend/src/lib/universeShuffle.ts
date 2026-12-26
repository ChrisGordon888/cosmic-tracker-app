import type {MusicTrack} from '@/context/MusicPlayerProvider';
import {getMusicAvailability} from '@/lib/musicAvailability';
import {mapReleaseTracksToMusicTracks, type PublicNexusReleaseTrack} from '@/lib/publicMusicCatalog';

export type ShuffleMode = 'Off' | 'Realm' | 'All';
export function nextMode(mode: ShuffleMode): ShuffleMode {
    return mode === 'Off' ? 'Realm' : mode === 'Realm' ? 'All' : 'Off';
}

// Only server-selected public catalog rows enter the shuffle pool. Never
// borrow a creator's local queue, even for an authenticated listener.
export function shuffleCatalog(rows: PublicNexusReleaseTrack[]): MusicTrack[] {
    const unique = new Map<string, MusicTrack>();
    for (const track of mapReleaseTracksToMusicTracks(rows.filter(row =>
        row.id && (row.visibility === 'public' || row.visibility === 'listed' ||
            (row.visibility == null && row.isPublic === true)) &&
        (!row.accessTier || row.accessTier === 'public') &&
        (row.playbackStatus === 'playable' || row.playbackStatus === 'preview')
    ))) {
        const access = getMusicAvailability(track, {isCreatorView:false, isSignedIn:false});
        const url = access.resolvedAudioUrl;
        if (!access.isPlayable || !url || unique.has(track.id)) continue;
        // Creator review must never promote a preview to the original.
        unique.set(track.id, {...track, trackUrl:url, fullAudioUrl:access.state==='preview'?null:url});
    }
    return [...unique.values()];
}

export function shufflePool(catalog: MusicTrack[], mode: ShuffleMode, realm?: number|null) {
    if (mode === 'All') return catalog;
    return mode === 'Realm' && realm != null ? catalog.filter(t=>t.realmId===realm) : [];
}

// Reset only after a full cycle. Even across cycle boundaries avoid
// immediately repeating the current recording.
export function drawTrack(pool: MusicTrack[], current: string|undefined, played: Set<string>, random=Math.random) {
    if (current) played.add(current);
    let remaining = pool.filter(t=>!played.has(t.id));
    if (!remaining.length) {
        played.clear();
        remaining = pool.filter(t=>t.id!==current);
    }
    const next = remaining[Math.floor(random()*remaining.length)];
    if (next) played.add(next.id);
    return next ?? null;
}
