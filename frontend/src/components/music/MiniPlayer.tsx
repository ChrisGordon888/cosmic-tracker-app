'use client';

import Link from 'next/link';
import { publicWorldHref } from '@/lib/releaseSharing';
import { useEffect, useState } from 'react';
import { useCreatorTour } from '@/components/creator/CreatorTourProvider';
import { adaptPlayer, choosePlayer, readPlayerDock, playerDock, PLAYER_DOCK_KEY, type PlayerDock, type PlayerPresentation, type PlayerMode } from '@/lib/playerPresentation';
import '@/styles/playerDock.css';
import { usePathname } from 'next/navigation';
import { isPublicWorld } from '@/lib/publicJourney';
import { useMusicPlayer } from '@/hooks/useMusicPlayer';
import { getRealmTheme } from '@/lib/realmTheme';

function formatTime(time: number) {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function formatQueueCount(queueLength: number) {
    return `${queueLength} ${queueLength === 1 ? 'track' : 'tracks'}`;
}

export default function MiniPlayer() {
    const publicWorld = isPublicWorld(usePathname());
    const {
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isExpanded: initiallyExpanded,
        isShuffleEnabled,
        shuffleMode = 'Off',
        shuffleNotice,
        isContinuousEnabled,
        queueLength,
        queueLabel,
        hasNextTrack,
        hasPreviousTrack,
        togglePlayPause,
        playNext,
        playPrevious,
        toggleShuffle,
        toggleContinuous,
        seekTo,
        setVolume,
    } = useMusicPlayer();

    const tourVisible = Boolean(useCreatorTour()?.guidanceVisible);
    const [saved, setPresentation] = useState<PlayerPresentation>({ mode: initiallyExpanded ? 'expanded' : 'compact', previous: 'compact', tour: false, manual: false });
    const presentation = adaptPlayer(saved, tourVisible);
    if (presentation !== saved) setPresentation(presentation);
    const isExpanded = presentation.mode === 'expanded';
    const choose = (mode: PlayerMode) => setPresentation(choosePlayer(presentation, mode));

    const [preferredDock, setPreferredDock] = useState<PlayerDock>('right');
    useEffect(() => {
        try { setPreferredDock(readPlayerDock(localStorage.getItem(PLAYER_DOCK_KEY))); } catch { /* Keep the in-memory default if storage is unavailable. */ }
    }, []);
    const dock = playerDock(preferredDock, tourVisible);
    function changeDock() {
        const next = preferredDock === 'right' ? 'left' : 'right';
        setPreferredDock(next);
        try { localStorage.setItem(PLAYER_DOCK_KEY, next); } catch { /* Navigation still retains the preference in memory. */ }
    }

    if (!currentTrack) return null;
    const playbackLabel = `${isPlaying ? 'Pause' : 'Play'} ${currentTrack.trackTitle}`;
    if (presentation.mode === 'minimized') return <div className={`cosmic-mini-player adaptive-player is-minimized dock-${dock} ${isPlaying ? 'is-playing' : 'is-paused'} ${tourVisible ? 'with-guidance' : ''}`}>
        <button type="button" aria-label={`Open player — ${currentTrack.trackTitle}`} onClick={() => choose('compact')} title={currentTrack.trackTitle}>♪</button>
        <button type="button" aria-label={playbackLabel} onClick={togglePlayPause} title={playbackLabel}>{isPlaying ? '⏸' : '▶'}</button>
    </div>;

    const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
    const realmTheme = getRealmTheme(currentTrack.realmId);
    const realmColor = realmTheme.accent;
    const realmSoft = realmTheme.soft;
    const realmBorder = realmTheme.border;
    const realmGlow = realmTheme.glow;
    const flowLabel = queueLabel || 'Track flow';
    const queueCopy = formatQueueCount(queueLength);

    return (
        <div
            className={`cosmic-mini-player ${publicWorld ? 'is-world-player' : ''} adaptive-player dock-${dock} ${isExpanded ? 'is-expanded' : 'is-compact'} ${tourVisible ? 'with-guidance' : ''} fixed z-[9999] rounded-2xl border backdrop-blur-xl shadow-2xl right-4 w-[340px] max-w-[calc(100vw-2rem)] max-[640px]:w-auto max-[640px]:rounded-2xl`}
            style={{
                background: `radial-gradient(circle at top left, ${realmSoft}, transparent 42%), rgba(8, 10, 20, 0.9)`,
                borderColor: realmBorder,
                boxShadow: `0 12px 40px ${realmGlow}, inset 0 1px 0 rgba(255,255,255,0.06)`,
            }}
        >
            <div className="cosmic-mini-player-inner p-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={togglePlayPause}
                        className="mini-player-play-button w-12 h-12 rounded-full text-xl flex items-center justify-center shrink-0"
                        style={{
                            background: `linear-gradient(135deg, ${realmColor}, ${realmSoft})`,
                            border: `1px solid ${realmBorder}`,
                            boxShadow: `0 0 18px ${realmGlow}`,
                        }}
                        aria-label={playbackLabel}
                    >
                        {isPlaying ? '⏸' : '▶️'}
                    </button>

                    <div className="mini-player-copy flex-1 min-w-0">
                        <p
                            className="text-sm font-semibold truncate"
                            style={{
                                color: realmColor,
                                textShadow: realmTheme.textShadow,
                            }}
                        >
                            {currentTrack.trackTitle}
                        </p>

                        <p className="text-xs text-white/70 truncate">
                            {currentTrack.artist || 'Independent creator'}{currentTrack.realmId != null && currentTrack.realmName ? ` • ${currentTrack.realmName}` : ''}
                        </p>
                        {isExpanded && currentTrack.releaseSlug && <Link href={publicWorldHref(currentTrack.releaseSlug, currentTrack.releaseWorldId ?? undefined)} className="text-xs text-white/70 hover:text-white">Enter World →</Link>}
                    </div>

                    <button
                        onClick={() => choose(isExpanded ? 'compact' : 'expanded')}
                        className="mini-player-toggle text-sm text-white/70 hover:text-white transition-colors"
                        aria-label={isExpanded ? 'Compact player' : 'Expand player'}
                    >
                        {isExpanded ? '▾' : '▴'}
                    </button>
                    <button type="button" className="mini-player-toggle" aria-label="Minimize player" onClick={() => choose('minimized')}>−</button>
                </div>

                <div className="mini-player-transport">
                    {!isExpanded && <button type="button" onClick={playPrevious} disabled={!hasPreviousTrack} aria-label="Play previous track">‹‹</button>}
                    <div className="mini-player-progress">
                        <input type="range" min="0" max={duration > 0 ? duration : 0} step="0.1"
                            value={Math.min(currentTime, duration || 0)} disabled={!(duration > 0)}
                            aria-label={`Seek ${currentTrack.trackTitle}`}
                            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
                            onChange={event => seekTo(Number(event.target.value))}
                            style={{ accentColor: realmColor, background: `linear-gradient(to right, ${realmColor} ${progress}%, rgba(255,255,255,.15) ${progress}%)` }} />
                        {isExpanded && <div className="mt-2 flex justify-between text-[11px] text-white/60">
                            <span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span>
                        </div>}
                    </div>
                    {!isExpanded && <button type="button" onClick={playNext} disabled={!hasNextTrack} aria-label="Play next track">››</button>}
                </div>

                {isExpanded && shuffleNotice && <p role="status" className="mt-2 text-xs">{shuffleNotice}</p>}
                {isExpanded && <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                        onClick={playPrevious}
                        disabled={!hasPreviousTrack}
                        className="rounded-full border border-white/10 bg-white/[0.045] px-3 py-2 text-xs text-white/75 transition-all hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed"
                        aria-label="Play previous track"
                        title={hasPreviousTrack ? 'Previous track' : 'No previous track in this flow yet'}
                    >
                        ‹‹
                    </button>

                    <button
                        onClick={toggleShuffle}
                        type="button"
                        className="rounded-full border px-3 py-2 text-xs transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                        style={{
                            borderColor: isShuffleEnabled ? realmBorder : 'rgba(255,255,255,0.10)',
                            background: isShuffleEnabled ? realmSoft : 'rgba(255,255,255,0.045)',
                            color: isShuffleEnabled ? realmColor : 'rgba(255,255,255,0.72)',
                            boxShadow: isShuffleEnabled ? `0 0 12px ${realmGlow}` : 'none',
                        }}
                        aria-label={`Shuffle: ${shuffleMode}. Switch to ${shuffleMode==='Off'?'Realm':shuffleMode==='Realm'?'All':'Off'}`}
                        title="Cycle shuffle: Off → Realm → All"
                    >
                        <span aria-hidden="true">⇄ </span>{shuffleMode}
                    </button>

                    <button
                        onClick={toggleContinuous}
                        disabled={!hasNextTrack}
                        className="rounded-full border px-3 py-2 text-xs transition-all disabled:opacity-35 disabled:cursor-not-allowed"
                        style={{
                            borderColor: isContinuousEnabled ? realmBorder : 'rgba(255,255,255,0.10)',
                            background: isContinuousEnabled ? realmSoft : 'rgba(255,255,255,0.045)',
                            color: isContinuousEnabled ? realmColor : 'rgba(255,255,255,0.72)',
                            boxShadow: isContinuousEnabled ? `0 0 12px ${realmGlow}` : 'none',
                        }}
                        aria-pressed={isContinuousEnabled}
                        aria-label={isContinuousEnabled ? 'Turn continuous play off' : 'Turn continuous play on'}
                        title={queueLength > 1 ? 'Continuous play for this flow' : 'Flow needs multiple tracks'}
                    >
                        Flow
                    </button>

                    <button
                        onClick={playNext}
                        disabled={!hasNextTrack}
                        className="rounded-full border border-white/10 bg-white/[0.045] px-3 py-2 text-xs text-white/75 transition-all hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed"
                        aria-label="Play next track"
                        title={hasNextTrack ? 'Next track' : 'No next track in this flow yet'}
                    >
                        ››
                    </button>
                </div>}

                {isExpanded && (
                    <div className="mini-player-expanded mt-4 border-t border-white/10 pt-4">
                        <div className="mb-3">
                            <button type="button" className="mini-player-dock" onClick={changeDock}
                                aria-label={`Dock player ${preferredDock === 'right' ? 'left' : 'right'}`}
                                title={`Preferred dock: bottom ${preferredDock}${tourVisible ? ' · temporarily left for tour' : ''}`}>
                                {preferredDock === 'right' ? '⇤' : '⇥'}
                            </button>
                            <p className="text-xs uppercase tracking-wide text-white/50 mb-1">
                                Now Playing
                            </p>

                            {currentTrack.realmId != null && currentTrack.realmName && <p className="text-sm text-white/90">
                                Realm {currentTrack.realmId} • {currentTrack.realmName}
                            </p>}

                            <p className="text-xs text-white/45 mt-1">
                                {flowLabel} • {queueCopy} • Shuffle {shuffleMode} • Flow {isContinuousEnabled ? 'on' : 'off'}
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <span className="text-sm">🔊</span>

                            <input
                                aria-label="Volume"
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={volume}
                                onChange={(e) => setVolume(parseFloat(e.target.value))}
                                className="flex-1"
                            />

                            <span className="text-xs text-white/60 w-10 text-right">
                                {Math.round(volume * 100)}%
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
