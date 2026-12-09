import { describe, expect, it } from 'vitest';
import { VIDEO_DEFAULTS } from '../config/defaults';
import {
  imageGuessVideoTypePlugin,
  multipleChoiceVideoTypePlugin,
  quizVideoTypePlugin,
  tieredQuizVideoTypePlugin,
} from '../plugins/video-types';
import { TtsClip } from '../types/video';
import { buildWordTimings } from './captions';
import { buildRenderTimeline, extractScriptSegments } from './timeline';

const baseSettings = {
  backgroundId: VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID,
  audioId: VIDEO_DEFAULTS.DEFAULT_AUDIO_ID,
  ttsProviderId: 'mock',
  ttsVoiceId: 'mock_default',
  countdownSeconds: 5,
};

const fakeBg = {
  id: 'bg-midnight-pulse',
  name: 'Midnight Pulse',
  mediaType: 'gradient' as const,
  gradientColors: ['#0F172A', '#1E1B4B', '#312E81'] as [string, string, string],
  isDefault: true,
};

const fakeAudio = {
  id: 'audio-lofi-pulse',
  name: 'Lo-Fi',
  filePath: '/tmp/a.wav',
  publicUrl: 'http://localhost:4000/media/a.wav',
  isDefault: true,
};

const fakeSfx = {
  tickUrl: 'http://localhost:4000/media/tick.wav',
  revealUrl: 'http://localhost:4000/media/reveal.wav',
  ctaUrl: 'http://localhost:4000/media/cta.wav',
};

function makeFakeClips(segments: Array<{ id: string; text: string }>): Map<string, TtsClip> {
  const map = new Map<string, TtsClip>();
  for (const seg of segments) {
    map.set(seg.id, {
      id: seg.id,
      text: seg.text,
      filePath: `/tmp/${seg.id}.wav`,
      publicUrl: `http://localhost:4000/media/${seg.id}.wav`,
      durationSec: 1.5,
      words: buildWordTimings(seg.text, 1.5),
    });
  }
  return map;
}

describe('timeline builder', () => {
  it('never reveals the final question answer and inserts a comment-cta scene instead', () => {
    const payload = quizVideoTypePlugin.payloadSchema.parse(quizVideoTypePlugin.metadata.sampleJson);
    const plan = quizVideoTypePlugin.buildPlan(payload, baseSettings);
    const segments = extractScriptSegments(plan);
    const timeline = buildRenderTimeline({
      plan,
      ttsClips: makeFakeClips(segments),
      background: fakeBg,
      backgroundAudio: fakeAudio,
      sfx: fakeSfx,
      countdownSeconds: 5,
    });

    const reveals = timeline.scenes.filter((s) => s.kind === 'reveal');
    const ctas = timeline.scenes.filter((s) => s.kind === 'comment-cta');

    expect(reveals).toHaveLength(4); // 5 items -> 4 reveals
    expect(ctas).toHaveLength(1); // last item -> comment CTA
    expect(ctas[0].itemIndex).toBe(5);
    expect(ctas[0].answerText).toBeUndefined();
    expect(ctas[0].revealedUpToIndex).toBe(4);
    expect(timeline.width).toBe(1080);
    expect(timeline.height).toBe(1920);

    // Check contiguous frames
    let expectedFrame = 0;
    for (const scene of timeline.scenes) {
      expect(scene.startFrame).toBe(expectedFrame);
      expectedFrame += scene.durationFrames;
    }
    expect(timeline.totalFrames).toBe(expectedFrame);
  });

  it('inserts tier-banner scenes for each difficulty tier in tiered-quiz', () => {
    const payload = tieredQuizVideoTypePlugin.payloadSchema.parse(
      tieredQuizVideoTypePlugin.metadata.sampleJson
    );
    const plan = tieredQuizVideoTypePlugin.buildPlan(payload, baseSettings);
    const segments = extractScriptSegments(plan);
    const timeline = buildRenderTimeline({
      plan,
      ttsClips: makeFakeClips(segments),
      background: fakeBg,
      backgroundAudio: fakeAudio,
      sfx: fakeSfx,
      countdownSeconds: 5,
    });

    const banners = timeline.scenes.filter((s) => s.kind === 'tier-banner');
    expect(banners.map((b) => b.tier)).toEqual(['easy', 'medium', 'hard', 'expert']);
  });

  it('attaches imageUrl to image-guess scenes and respects custom countdown duration', () => {
    const payload = imageGuessVideoTypePlugin.payloadSchema.parse(
      imageGuessVideoTypePlugin.metadata.sampleJson
    );
    const plan = imageGuessVideoTypePlugin.buildPlan(payload, {
      ...baseSettings,
      countdownSeconds: 7,
    });
    const segments = extractScriptSegments(plan);
    const timeline = buildRenderTimeline({
      plan,
      ttsClips: makeFakeClips(segments),
      background: fakeBg,
      backgroundAudio: fakeAudio,
      sfx: fakeSfx,
      countdownSeconds: 7,
    });

    const countdownScenes = timeline.scenes.filter((s) => s.kind === 'countdown');
    expect(countdownScenes).toHaveLength(5);
    expect(countdownScenes[0].durationFrames).toBe(7 * VIDEO_DEFAULTS.FPS);
    expect(countdownScenes[0].imageUrl).toBe('https://flagcdn.com/w640/jp.png');
  });

  it('shows A/B/C options without leaking revealedOption until reveal, and keeps last question unrevealed', () => {
    const payload = multipleChoiceVideoTypePlugin.payloadSchema.parse(
      multipleChoiceVideoTypePlugin.metadata.sampleJson
    );
    const plan = multipleChoiceVideoTypePlugin.buildPlan(payload, baseSettings);
    const segments = extractScriptSegments(plan);
    const timeline = buildRenderTimeline({
      plan,
      ttsClips: makeFakeClips(segments),
      background: fakeBg,
      backgroundAudio: fakeAudio,
      sfx: fakeSfx,
      countdownSeconds: 5,
    });

    const firstQ = timeline.scenes.find((s) => s.id === 'scene-q-1');
    const firstCountdown = timeline.scenes.find((s) => s.id === 'scene-countdown-1');
    const firstReveal = timeline.scenes.find((s) => s.id === 'scene-reveal-1');
    const lastCta = timeline.scenes.find((s) => s.kind === 'comment-cta');

    expect(timeline.layoutMode).toBe('viral-mcq');
    expect(timeline.scenes[0].kind).toBe('question');
    expect(timeline.scenes.some((s) => s.kind === 'intro')).toBe(false);
    expect(timeline.scenes.some((s) => s.kind === 'outro')).toBe(false);
    expect(segments.find((s) => s.id === 'q-1')?.text).toBe('Which planet has the most moons?');
    expect(segments.find((s) => s.id === 'a-1')?.text).toBe('Answer B, Saturn');

    expect(firstQ?.options).toEqual({ a: 'Jupiter', b: 'Saturn', c: 'Uranus' });
    expect(firstQ?.revealedOption).toBeUndefined();
    expect(firstCountdown?.options).toEqual({ a: 'Jupiter', b: 'Saturn', c: 'Uranus' });
    expect(firstCountdown?.revealedOption).toBeUndefined();
    expect(firstReveal?.revealedOption).toBe('b');
    expect(lastCta?.options).toBeDefined();
    expect(lastCta?.revealedOption).toBeUndefined();
  });
});
