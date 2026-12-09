import React from 'react';
import { AbsoluteFill, Audio, Sequence } from 'remotion';
import { TIER_THEME, VIDEO_DEFAULTS } from '../config/defaults';
import { RenderTimeline } from '../types/video';
import { BackgroundLayer } from './components/BackgroundLayer';
import { CaptionOverlay } from './components/CaptionOverlay';
import { NumberedList } from './components/NumberedList';
import { StageCard } from './components/StageCard';
import { ViralMcqScene } from './components/ViralMcqScene';

export interface TriviaCompositionProps {
  timeline: RenderTimeline;
}

export const TriviaComposition: React.FC<TriviaCompositionProps> = ({ timeline }) => {
  const isViralMcq = timeline.layoutMode === 'viral-mcq';

  return (
    <AbsoluteFill style={{ backgroundColor: '#020617' }}>
      <BackgroundLayer background={timeline.background} totalFrames={timeline.totalFrames} />

      {/* Looping background music */}
      {timeline.backgroundAudio.publicUrl ? (
        <Audio
          src={timeline.backgroundAudio.publicUrl}
          loop
          volume={VIDEO_DEFAULTS.BG_MUSIC_VOLUME}
        />
      ) : null}

      {/* Top Brand / Header Bar (used in list-card layouts) */}
      {!isViralMcq ? (
        <div
          style={{
            position: 'absolute',
            top: 72,
            left: 52,
            right: 52,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(56, 189, 248, 0.22)',
              border: '2px solid rgba(56, 189, 248, 0.65)',
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: 3,
              color: '#7DD3FC',
            }}
          >
            {timeline.badgeText}
          </div>
          <div
            style={{
              fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
              fontSize: 42,
              fontWeight: 900,
              color: '#FFFFFF',
              textAlign: 'center',
              textShadow: '0 6px 24px rgba(0, 0, 0, 0.55)',
            }}
          >
            {timeline.title}
          </div>
        </div>
      ) : null}

      {/* Scene Sequences */}
      {timeline.scenes.map((scene) => {
        const accent = scene.tier ? TIER_THEME[scene.tier].accent : '#38BDF8';
        const showList = !isViralMcq && timeline.items.length > 0;

        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={scene.id}
          >
            {/* Scene TTS Audio */}
            {scene.ttsClip?.publicUrl ? (
              <Audio src={scene.ttsClip.publicUrl} volume={VIDEO_DEFAULTS.TTS_VOLUME} />
            ) : null}

            {/* Countdown Second Ticks */}
            {scene.kind === 'countdown' && scene.countdownSeconds
              ? Array.from({ length: scene.countdownSeconds }, (_, secIdx) => (
                  <Sequence
                    key={`${scene.id}-tick-${secIdx}`}
                    from={secIdx * timeline.fps}
                    durationInFrames={Math.min(timeline.fps, scene.durationFrames - secIdx * timeline.fps)}
                  >
                    <Audio src={timeline.sfx.tickUrl} volume={VIDEO_DEFAULTS.SFX_VOLUME} />
                  </Sequence>
                ))
              : null}

            {/* Reveal Chime */}
            {scene.kind === 'reveal' ? (
              <Audio src={timeline.sfx.revealUrl} volume={VIDEO_DEFAULTS.SFX_VOLUME} />
            ) : null}

            {/* Comment CTA Chime */}
            {scene.kind === 'comment-cta' ? (
              <Audio src={timeline.sfx.ctaUrl} volume={VIDEO_DEFAULTS.SFX_VOLUME} />
            ) : null}

            {isViralMcq ? (
              <ViralMcqScene scene={scene} totalItems={timeline.items.length} />
            ) : (
              <>
                {/* Main Visual Safe Zone */}
                <div
                  style={{
                    position: 'absolute',
                    top: 225,
                    bottom: 335,
                    left: 48,
                    right: 48,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 20,
                    overflow: 'hidden',
                  }}
                >
                  <StageCard scene={scene} totalItems={timeline.items.length} />

                  {showList ? (
                    <NumberedList
                      items={timeline.items}
                      activeIndex={scene.itemIndex}
                      revealedUpToIndex={scene.revealedUpToIndex}
                      commentCtaOnLast={scene.commentCtaOnLast}
                    />
                  ) : null}
                </div>

                {/* Live Synced TTS Captions */}
                <CaptionOverlay clip={scene.ttsClip} accentColor={accent} />
              </>
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
