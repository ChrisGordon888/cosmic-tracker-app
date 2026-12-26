'use client';

import { setPlayerMediaSource } from '@/lib/playerMediaSource';
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { drawTrack, nextMode, shuffleCatalog, shufflePool, type ShuffleMode } from '@/lib/universeShuffle';
import type { PublicNexusReleaseTrack } from '@/lib/publicMusicCatalog';
import { GET_PUBLIC_NEXUS_TRACKS } from '@/graphql/realms';
import { useMutation, useQuery } from '@apollo/client';
import { LOG_MUSIC_LISTEN } from '@/graphql/realms';
import { useCreatorView } from '@/context/CreatorViewProvider';
import { usePlatformAccess } from '@/context/PlatformAccessProvider';
import { getMusicAvailability } from '@/lib/musicAvailability';

export interface MusicTrack {
    artworkUrl?: string;
    id: string;
    trackUrl: string;
    trackTitle: string;
    artist?: string;
    realmName: string;
    realmColor?: string;
    realmId: number | null;
    visibility?: string;
    sortOrder?: number;
    audioUrl?: string | null;
    fullAudioUrl?: string | null;
    previewAudioUrl?: string | null;
    playbackStatus?: string | null;
    unlockDate?: string | null;
    dropDate?: string | null;
    isPublic?: boolean | null;
    source?: string | null;
    accessTier?: string | null;
    ownerId?: string | null;
    releaseSlug?: string | null;
    releaseWorldId?: string | null;
}

export type MusicQueueSource =
    | 'track'
    | 'nexus'
    | 'realm'
    | 'collection'
    | 'release'
    | 'vault'
    | 'catalog';

export interface MusicQueueOptions {
    source?: MusicQueueSource;
    label?: string;
}

interface MusicPlayerContextValue {
    /** Read-only analysis tap; playback remains owned by this provider. */
    getAudioElement: () => HTMLAudioElement | null;
    currentTrack: MusicTrack | null;
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    isExpanded: boolean;

    queue: MusicTrack[];
    queueLength: number;
    queueSource: MusicQueueSource;
    queueLabel: string;
    isShuffleEnabled: boolean;
    shuffleMode: ShuffleMode;
    shuffleNotice: string;
    isContinuousEnabled: boolean;
    hasNextTrack: boolean;
    hasPreviousTrack: boolean;

    playTrack: (
        track: MusicTrack,
        queueOverride?: MusicTrack[],
        queueOptions?: MusicQueueOptions
    ) => Promise<void>;
    playOrToggleTrack: (
        track: MusicTrack,
        queueOverride?: MusicTrack[],
        queueOptions?: MusicQueueOptions
    ) => Promise<void>;
    playQueue: (
        tracks: MusicTrack[],
        startTrackId?: string,
        queueOptions?: MusicQueueOptions
    ) => Promise<void>;
    setQueue: (tracks: MusicTrack[], queueOptions?: MusicQueueOptions) => void;
    clearQueue: () => void;
    playNext: () => Promise<void>;
    playPrevious: () => Promise<void>;
    toggleShuffle: () => void;
    toggleContinuous: () => void;

    togglePlayPause: () => Promise<void>;
    pause: () => void;
    seekTo: (time: number) => void;
    setVolume: (volume: number) => void;
    setExpanded: (expanded: boolean) => void;
    toggleExpanded: () => void;
}

const MusicPlayerContext = createContext<MusicPlayerContextValue | null>(null);

function dedupeTracks(tracks: MusicTrack[]) {
    const seen = new Set<string>();

    return tracks.filter((track) => {
        if (!track?.id || !track.trackUrl || seen.has(track.id)) return false;

        seen.add(track.id);
        return true;
    });
}

function getDefaultQueueLabel(source: MusicQueueSource, queueLength: number) {
    if (queueLength <= 1) return 'Track flow';

    if (source === 'realm') return 'Realm flow';
    if (source === 'collection') return 'Collection flow';
    if (source === 'release') return 'Release flow';
    if (source === 'vault') return 'Vault flow';
    if (source === 'nexus') return 'Nexus flow';
    if (source === 'catalog') return 'Catalog flow';

    return 'Track flow';
}

function getSequentialNextTrack(queue: MusicTrack[], currentTrackId?: string | null) {
    if (queue.length <= 1) return null;

    const currentIndex = queue.findIndex((track) => track.id === currentTrackId);

    if (currentIndex === -1) return queue[0];

    return queue[(currentIndex + 1) % queue.length];
}

function getSequentialPreviousTrack(queue: MusicTrack[], currentTrackId?: string | null) {
    if (queue.length <= 1) return null;

    const currentIndex = queue.findIndex((track) => track.id === currentTrackId);

    if (currentIndex === -1) return queue[0];

    return queue[(currentIndex - 1 + queue.length) % queue.length];
}

export function MusicPlayerProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const getAudioElement = useCallback(() => audioRef.current, []);
    const { isCreatorView: selectedCreatorView } = useCreatorView();
    const { isAuthenticated, canAccessCreatorOS, user } = usePlatformAccess();
    const isCreatorView = canAccessCreatorOS && selectedCreatorView;
    const isSignedInForMusic = isAuthenticated;

    const [currentTrack, setCurrentTrack] = useState<MusicTrack | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volumeState, setVolumeState] = useState(0.7);
    const [isExpanded, setIsExpanded] = useState(false);

    const [queue, setQueueState] = useState<MusicTrack[]>([]);
    const [queueSource, setQueueSource] = useState<MusicQueueSource>('track');
    const [queueLabelState, setQueueLabelState] = useState('Track flow');
    const [shuffleMode, setShuffleMode] = useState<ShuffleMode>('Off');
    const isShuffleEnabled = shuffleMode !== 'Off';
    const played = useRef(new Set<string>());
    const options = {skip: !isShuffleEnabled, fetchPolicy:'no-cache' as const};
    type Catalog = {getPublicNexusTracks:PublicNexusReleaseTrack[]};
    const realms = useQuery<Catalog>(GET_PUBLIC_NEXUS_TRACKS, options);
    const signals = useQuery<Catalog>(GET_PUBLIC_NEXUS_TRACKS, {...options, variables:{nexusOnly:true}});
    const loading = realms.loading || signals.loading;
    const failed = !!(realms.error || signals.error);
    const catalog = useMemo(()=>isShuffleEnabled && !loading && !failed
        ? shuffleCatalog([...(realms.data?.getPublicNexusTracks ?? []), ...(signals.data?.getPublicNexusTracks ?? [])])
        : [], [isShuffleEnabled,loading,failed,realms.data,signals.data]);
    const scope = shuffleMode === 'Realm' ? currentTrack?.realmId : null;
    const pool = useMemo(()=>shufflePool(catalog,shuffleMode,scope),[catalog,shuffleMode,scope]);
    useEffect(()=>{played.current.clear();},[shuffleMode,scope]);
    const [isContinuousEnabled, setIsContinuousEnabled] = useState(true);

    const currentTrackRef = useRef<MusicTrack | null>(null);
    const queueRef = useRef<MusicTrack[]>([]);

    const playbackHistoryRef = useRef<MusicTrack[]>([]);
    const queueSourceRef = useRef<MusicQueueSource>('track');
    const queueLabelRef = useRef('Track flow');

    const isContinuousEnabledRef = useRef(true);
    const handleTrackEndedRef = useRef<(() => void) | null>(null);

    const [logMusicListen] = useMutation(LOG_MUSIC_LISTEN);

    // Prevent duplicate listen logs for the same track during a single page session.
    const loggedListenIdsRef = useRef<Set<string>>(new Set());

    const activeQueue = useMemo(() => {
        if (queue.length > 0) return queue;
        return currentTrack ? [currentTrack] : [];
    }, [queue, currentTrack]);

    const playbackQueue = isShuffleEnabled ? pool : activeQueue;
    const queueLength = playbackQueue.length;
    const queueLabel = isShuffleEnabled ? (shuffleMode === 'All' ? 'Universe' : currentTrack?.realmName || 'Realm')
        : queueLabelState || getDefaultQueueLabel(queueSource, queueLength);
    const hasNextTrack = isShuffleEnabled ? pool.some(t=>t.id!==currentTrack?.id) : queueLength > 1;
    const hasPreviousTrack = hasNextTrack;
    const shuffleNotice = !isShuffleEnabled ? '' : loading ? 'Loading public music…' :
        failed ? 'Music unavailable. Cycle shuffle to retry.' :
        !hasNextTrack ? 'No other public tracks in this scope.' : '';

    const syncQueueMeta = useCallback(
        (source: MusicQueueSource, label?: string, nextQueueLength = 0) => {
            const nextLabel = label || getDefaultQueueLabel(source, nextQueueLength);

            setQueueSource(source);
            setQueueLabelState(nextLabel);
            queueSourceRef.current = source;
            queueLabelRef.current = nextLabel;
        },
        []
    );

    const resolvePlayableTrack = useCallback(
        (track: MusicTrack): MusicTrack | null => {
            const availability = getMusicAvailability(track, {
                isCreatorView: isCreatorView && track.ownerId === user?.id,
                isSignedIn: isSignedInForMusic,
            });

            if (!availability.isVisible || !availability.isPlayable || !availability.resolvedAudioUrl) {
                return null;
            }

            return {
                ...track,
                trackUrl: availability.resolvedAudioUrl,
            };
        },
        [isCreatorView, isSignedInForMusic, user?.id]
    );

    const replaceQueue = useCallback(
        (tracks: MusicTrack[], queueOptions?: MusicQueueOptions) => {
            const nextQueue = dedupeTracks(
                tracks
                    .map(resolvePlayableTrack)
                    .filter((track): track is MusicTrack => Boolean(track))
            );
            const nextSource = queueOptions?.source ?? 'track';

            setQueueState(nextQueue);
            queueRef.current = nextQueue;
            syncQueueMeta(nextSource, queueOptions?.label, nextQueue.length);

            return nextQueue;
        },
        [resolvePlayableTrack, syncQueueMeta]
    );

    useEffect(() => {
        currentTrackRef.current = currentTrack;
    }, [currentTrack]);

    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    useEffect(() => {
        queueSourceRef.current = queueSource;
    }, [queueSource]);

    useEffect(() => {
        queueLabelRef.current = queueLabel;
    }, [queueLabel]);

    useEffect(() => {
        isContinuousEnabledRef.current = isContinuousEnabled;
    }, [isContinuousEnabled]);

    const pushCurrentTrackToHistory = useCallback((nextTrackId?: string | null) => {
        const current = currentTrackRef.current;

        if (!current || current.id === nextTrackId) return;

        const nextHistory = [
            current,
            ...playbackHistoryRef.current.filter((track) => track.id !== current.id),
        ].slice(0, 24);

        playbackHistoryRef.current = nextHistory;
    }, []);

    const popPreviousHistoryTrack = useCallback(() => {
        const [previousTrack, ...remainingHistory] = playbackHistoryRef.current;
        playbackHistoryRef.current = remainingHistory;

        return previousTrack ?? null;
    }, []);

    const clearPlaybackHistory = useCallback(() => {
        playbackHistoryRef.current = [];
    }, []);

    const getActiveQueue = useCallback(() => {
        if (queueRef.current.length > 0) return queueRef.current;

        return currentTrackRef.current ? [currentTrackRef.current] : [];
    }, []);

    const ensureTrackQueue = useCallback(
        (track: MusicTrack) => {
            const currentQueue = queueRef.current;

            if (currentQueue.length > 0) {
                const trackIsInQueue = currentQueue.some(
                    (queueTrack) => queueTrack.id === track.id
                );

                if (trackIsInQueue) return currentQueue;
            }

            return replaceQueue([track], {
                source: 'track',
                label: 'Track flow',
            });
        },
        [replaceQueue]
    );

    const startTrack = useCallback(
        async (track: MusicTrack) => {
            const audio = audioRef.current;
            if (!audio) return;

            const playableTrack = resolvePlayableTrack(track);
            if (!playableTrack?.trackUrl) return;
            track = playableTrack;

            const isSameTrack = currentTrackRef.current?.id === track.id;

            try {
                if (!isSameTrack) {
                    if (typeof window !== 'undefined' && !audio.ended) window.dispatchEvent(new Event('cosmic:listening-next'));
                    audio.pause();
                    setPlayerMediaSource(audio, track.trackUrl);
                    audio.currentTime = 0;
                    setCurrentTime(0);
                    setDuration(0);
                    setCurrentTrack(track);
                    currentTrackRef.current = track;
                }


                await audio.play();
                setIsPlaying(true);
            } catch (error) {
                console.error('Failed to play track:', error);
                setIsPlaying(false);
            }
        },
        [resolvePlayableTrack]
    );

    const setQueue = useCallback(
        (tracks: MusicTrack[], queueOptions?: MusicQueueOptions) => {
            replaceQueue(tracks, queueOptions);
        },
        [replaceQueue]
    );

    const clearQueue = useCallback(() => {
        setQueueState([]);
        queueRef.current = [];
        clearPlaybackHistory();

        if (currentTrackRef.current) {
            syncQueueMeta('track', 'Track flow', 1);
            return;
        }

        syncQueueMeta('track', 'No flow', 0);
    }, [clearPlaybackHistory, syncQueueMeta]);

    const playTrack = useCallback(
        async (
            track: MusicTrack,
            queueOverride?: MusicTrack[],
            queueOptions?: MusicQueueOptions
        ) => {
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cosmic:listening-origin'));
            if (queueOverride && queueOverride.length > 0) {
                replaceQueue(queueOverride, queueOptions);
            } else {
                ensureTrackQueue(track);
            }

            pushCurrentTrackToHistory(track.id);
            await startTrack(track);
        },
        [ensureTrackQueue, pushCurrentTrackToHistory, replaceQueue, startTrack]
    );

    const playQueue = useCallback(
        async (
            tracks: MusicTrack[],
            startTrackId?: string,
            queueOptions?: MusicQueueOptions
        ) => {
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cosmic:listening-origin'));
            const nextQueue = replaceQueue(tracks, queueOptions);
            if (nextQueue.length === 0) return;

            const firstTrack =
                nextQueue.find((track) => track.id === startTrackId) ?? nextQueue[0];

            clearPlaybackHistory();
            await startTrack(firstTrack);
        },
        [clearPlaybackHistory, replaceQueue, startTrack]
    );

    const playNext = useCallback(async () => {
        const nextTrack = isShuffleEnabled
            ? drawTrack(pool, currentTrackRef.current?.id, played.current)
            : getSequentialNextTrack(getActiveQueue().map(resolvePlayableTrack)
                .filter((track): track is MusicTrack => Boolean(track)), currentTrackRef.current?.id);

        if (!nextTrack) return;

        pushCurrentTrackToHistory(nextTrack.id);
        await startTrack(nextTrack);
    }, [isShuffleEnabled, pool, getActiveQueue, pushCurrentTrackToHistory, startTrack, resolvePlayableTrack]);

    const playPrevious = useCallback(async () => {
        const audio = audioRef.current;

        if (audio && audio.currentTime > 3) {
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cosmic:listening-restart'));
            audio.currentTime = 0;
            setCurrentTime(0);
            return;
        }

        if (isShuffleEnabled) {
            const previous = playbackHistoryRef.current.find(t=>pool.some(item=>item.id===t.id));
            const target = pool.find(t=>t.id===previous?.id) ?? drawTrack(pool,currentTrackRef.current?.id,played.current);
            if (target) {
                playbackHistoryRef.current = playbackHistoryRef.current.filter(t=>t.id!==target.id);
                await startTrack(target);
            }
            return;
        }
        const previousHistoryTrack = popPreviousHistoryTrack();

        if (previousHistoryTrack) {
            await startTrack(previousHistoryTrack);
            return;
        }

        const nextQueue = getActiveQueue().map(resolvePlayableTrack).filter((track): track is MusicTrack => Boolean(track));
        if (nextQueue.length <= 1) return;

        const previousTrack = getSequentialPreviousTrack(
            nextQueue,
            currentTrackRef.current?.id
        );

        if (!previousTrack) return;

        await startTrack(previousTrack);
    }, [isShuffleEnabled, pool, getActiveQueue, popPreviousHistoryTrack, startTrack, resolvePlayableTrack]);

    const playOrToggleTrack = useCallback(
        async (
            track: MusicTrack,
            queueOverride?: MusicTrack[],
            queueOptions?: MusicQueueOptions
        ) => {
            const audio = audioRef.current;
            if (!audio) return;

            if (typeof window !== 'undefined') window.dispatchEvent(new Event('cosmic:listening-origin'));
            if (queueOverride && queueOverride.length > 0) {
                replaceQueue(queueOverride, queueOptions);
            } else {
                ensureTrackQueue(track);
            }

            const isSameTrack = currentTrackRef.current?.id === track.id;

            try {
                if (isSameTrack) {
                    if (audio.paused) {
                        await audio.play();
                        setIsPlaying(true);
                    } else {
                        audio.pause();
                        setIsPlaying(false);
                    }
                    return;
                }

                pushCurrentTrackToHistory(track.id);
                await startTrack(track);
            } catch (error) {
                console.error('Failed to play or toggle track:', error);
                setIsPlaying(false);
            }
        },
        [ensureTrackQueue, pushCurrentTrackToHistory, replaceQueue, startTrack]
    );

    const togglePlayPause = useCallback(async () => {
        const audio = audioRef.current;
        if (!audio || !currentTrackRef.current) return;

        try {
            if (audio.paused) {
                await audio.play();
                setIsPlaying(true);
            } else {
                audio.pause();
                setIsPlaying(false);
            }
        } catch (error) {
            console.error('Failed to toggle playback:', error);
        }
    }, []);

    const pause = useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;

        audio.pause();
        setIsPlaying(false);
    }, []);

    const seekTo = useCallback(
        (time: number) => {
            const audio = audioRef.current;
            if (!audio) return;

            audio.currentTime = Math.max(0, Math.min(time, duration || 0));
            setCurrentTime(audio.currentTime);
        },
        [duration]
    );

    const setVolume = useCallback((nextVolume: number) => {
        const safe = Math.max(0, Math.min(nextVolume, 1));
        setVolumeState(safe);
    }, []);

    const toggleShuffle = useCallback(() => {
        // If shuffle carried us out of the original flow, resume in public
        // catalog order instead of jumping back to an unrelated single.
        if (shuffleMode === 'All' && currentTrack &&
            !queue.some(t=>t.id===currentTrack.id) && pool.some(t=>t.id===currentTrack.id)) {
            replaceQueue(pool, {source:'realm', label:'Universe'});
        }
        setShuffleMode(nextMode);
        clearPlaybackHistory();
    }, [shuffleMode, currentTrack, queue, pool, replaceQueue, clearPlaybackHistory]);

    const toggleContinuous = useCallback(() => {
        setIsContinuousEnabled((prev) => !prev);
    }, []);

    const toggleExpanded = useCallback(() => {
        setIsExpanded((prev) => !prev);
    }, []);

    useEffect(() => {
        handleTrackEndedRef.current = () => {
            if (isContinuousEnabledRef.current && hasNextTrack) {
                void playNext();
                return;
            }

            const audio = audioRef.current;
            setIsPlaying(false);
            setCurrentTime(0);

            if (audio) {
                audio.currentTime = 0;
            }
        };
    }, [hasNextTrack, playNext]);

    useEffect(() => {
        const audio = new Audio();
        audio.preload = 'metadata';
        audio.volume = volumeState;
        audioRef.current = audio;

        const handleTimeUpdate = () => setCurrentTime(audio.currentTime);

        const handleLoadedMetadata = () =>
            setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);

        const handleEnded = () => {
            handleTrackEndedRef.current?.();
        };

        const handlePause = () => setIsPlaying(false);
        const handlePlay = () => setIsPlaying(true);

        audio.addEventListener('timeupdate', handleTimeUpdate);
        audio.addEventListener('loadedmetadata', handleLoadedMetadata);
        audio.addEventListener('ended', handleEnded);
        audio.addEventListener('pause', handlePause);
        audio.addEventListener('play', handlePlay);

        return () => {
            audio.pause();
            audio.removeEventListener('timeupdate', handleTimeUpdate);
            audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
            audio.removeEventListener('ended', handleEnded);
            audio.removeEventListener('pause', handlePause);
            audio.removeEventListener('play', handlePlay);
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (audioRef.current) {
            audioRef.current.volume = volumeState;
        }
    }, [volumeState]);

    useEffect(() => {
        // Listen history requires an account; fictional demo audio never writes it.
        if (!isAuthenticated || !currentTrack || currentTrack.realmId == null || currentTrack.source === 'demo' || !isPlaying || currentTime < 1) return;

        const listenProgress = duration > 0 ? currentTime / duration : 0;
        const hasMetListenThreshold = currentTime >= 30 || listenProgress >= 0.8;
        const listenKey = `${currentTrack.id}:${currentTrack.realmId}`;

        if (!hasMetListenThreshold || loggedListenIdsRef.current.has(listenKey)) {
            return;
        }

        loggedListenIdsRef.current.add(listenKey);

        logMusicListen({
            variables: {
                realmId: currentTrack.realmId,
                trackTitle: currentTrack.trackTitle,
                duration: Math.round(duration || currentTime),
            },
        })
            .then((result) => {
                window.dispatchEvent(
                    new CustomEvent('cosmic:music-listen-logged', {
                        detail: {
                            realmId: currentTrack.realmId,
                            trackTitle: currentTrack.trackTitle,
                            message: result.data?.logMusicListen?.message,
                        },
                    })
                );
            })
            .catch((error) => {
                loggedListenIdsRef.current.delete(listenKey);
                console.error('Failed to log music listen:', error);
            });
    }, [currentTrack, isPlaying, currentTime, duration, logMusicListen, isAuthenticated]);

    useEffect(() => {
        const current = currentTrackRef.current;
        const resolvedCurrent = current ? resolvePlayableTrack(current) : null;

        if (current && !resolvedCurrent) {
            audioRef.current?.pause();
            setCurrentTrack(null);
            currentTrackRef.current = null;
            setIsPlaying(false);
            setCurrentTime(0);
            setDuration(0);
        } else if (current && resolvedCurrent && resolvedCurrent.trackUrl !== current.trackUrl) {
            audioRef.current?.pause();
            setCurrentTrack(resolvedCurrent);
            currentTrackRef.current = resolvedCurrent;
            if (audioRef.current) {
                setPlayerMediaSource(audioRef.current, resolvedCurrent.trackUrl);
                audioRef.current.currentTime = 0;
            }
            setIsPlaying(false);
            setCurrentTime(0);
            setDuration(0);
        }

        const nextQueue = dedupeTracks(
            queueRef.current
                .map(resolvePlayableTrack)
                .filter((track): track is MusicTrack => Boolean(track))
        );

        setQueueState(nextQueue);
        queueRef.current = nextQueue;
    }, [resolvePlayableTrack]);

    const value = useMemo(
        () => ({
            getAudioElement,
            currentTrack,
            isPlaying,
            currentTime,
            duration,
            volume: volumeState,
            isExpanded,

            queue: playbackQueue,
            queueLength,
            queueSource: isShuffleEnabled ? 'realm' as const : queueSource,
            queueLabel,
            isShuffleEnabled,
            shuffleMode,
            shuffleNotice,
            isContinuousEnabled,
            hasNextTrack,
            hasPreviousTrack,

            playTrack,
            playOrToggleTrack,
            playQueue,
            setQueue,
            clearQueue,
            playNext,
            playPrevious,
            toggleShuffle,
            toggleContinuous,

            togglePlayPause,
            pause,
            seekTo,
            setVolume,
            setExpanded: setIsExpanded,
            toggleExpanded,
        }),
        [
            getAudioElement,
            currentTrack,
            isPlaying,
            currentTime,
            duration,
            volumeState,
            isExpanded,
            playbackQueue,
            queueLength,
            queueSource,
            queueLabel,
            isShuffleEnabled,
            shuffleMode,
            shuffleNotice,
            isContinuousEnabled,
            hasNextTrack,
            hasPreviousTrack,
            playTrack,
            playOrToggleTrack,
            playQueue,
            setQueue,
            clearQueue,
            playNext,
            playPrevious,
            toggleShuffle,
            toggleContinuous,
            togglePlayPause,
            pause,
            seekTo,
            setVolume,
            toggleExpanded,
        ]
    );

    return (
        <MusicPlayerContext.Provider value={value}>
            {children}
        </MusicPlayerContext.Provider>
    );
}

export function useMusicPlayerContext() {
    const context = useContext(MusicPlayerContext);

    if (!context) {
        throw new Error('useMusicPlayerContext must be used within MusicPlayerProvider');
    }

    return context;
}
