import { COPY, formatTemplate } from '../config/copy';
import { DifficultyTier, TIER_THEME, VIDEO_DEFAULTS } from '../config/defaults';
import {
  NormalizedVideoPlan,
  RenderTimeline,
  ResolvedAudio,
  ResolvedBackground,
  SfxPack,
  TimelineScene,
  TtsClip,
} from '../types/video';

export interface ScriptSegment {
  id: string;
  text: string;
}

export function extractScriptSegments(plan: NormalizedVideoPlan): ScriptSegment[] {
  const segments: ScriptSegment[] = [];
  if (!plan.skipIntro) {
    segments.push({ id: 'intro', text: plan.introScript });
  }

  const useNumberPrefix = plan.includeNumberPrefix ?? true;
  let currentTier: DifficultyTier | undefined;
  for (const item of plan.items) {
    if (item.tier && item.tier !== currentTier) {
      currentTier = item.tier;
      segments.push({
        id: `tier-${item.tier}`,
        text: formatTemplate(COPY.tts.tierAnnounce, {
          tierLabel: TIER_THEME[item.tier].label,
        }),
      });
    }

    const questionScript = item.question
      ? useNumberPrefix
        ? formatTemplate(COPY.tts.questionPrefix, { index: item.index, question: item.question })
        : item.question
      : formatTemplate(COPY.tts.imagePrompt, { index: item.index });
    segments.push({ id: `q-${item.index}`, text: questionScript });

    if (item.isLast) {
      segments.push({ id: `cta-${item.index}`, text: COPY.tts.finalCommentPrompt });
    } else {
      segments.push({
        id: `a-${item.index}`,
        text:
          item.revealSpeech ?? formatTemplate(COPY.tts.answerReveal, { answer: item.answer }),
      });
    }
  }

  if (!plan.skipOutro) {
    segments.push({ id: 'outro', text: plan.outroScript });
  }
  return segments;
}

function secondsToFrames(seconds: number, fps: number): number {
  return Math.max(1, Math.round(seconds * fps));
}

export function buildRenderTimeline(params: {
  plan: NormalizedVideoPlan;
  ttsClips: Map<string, TtsClip>;
  background: ResolvedBackground;
  backgroundAudio: ResolvedAudio;
  sfx: SfxPack;
  countdownSeconds: number;
  fps?: number;
  width?: number;
  height?: number;
}): RenderTimeline {
  const fps = params.fps ?? VIDEO_DEFAULTS.FPS;
  const width = params.width ?? VIDEO_DEFAULTS.WIDTH;
  const height = params.height ?? VIDEO_DEFAULTS.HEIGHT;
  const { plan, ttsClips, countdownSeconds } = params;

  const scenes: TimelineScene[] = [];
  let cursorFrame = 0;
  let revealedUpToIndex = 0;

  const pushScene = (scene: Omit<TimelineScene, 'startFrame'>) => {
    scenes.push({ ...scene, startFrame: cursorFrame });
    cursorFrame += scene.durationFrames;
  };

  // 1. Intro (optional per plan)
  if (!plan.skipIntro) {
    const introClip = ttsClips.get('intro');
    const introSec = Math.max(
      VIDEO_DEFAULTS.INTRO_MIN_DURATION_SEC,
      (introClip?.durationSec ?? 2) + VIDEO_DEFAULTS.INTRO_PADDING_SEC
    );
    pushScene({
      id: 'scene-intro',
      kind: 'intro',
      durationFrames: secondsToFrames(introSec, fps),
      title: plan.title,
      subtitle: plan.description,
      ttsClip: introClip,
      revealedUpToIndex: 0,
    });
  }

  // 2. Per-item loop
  let activeTier: DifficultyTier | undefined;
  for (const item of plan.items) {
    if (item.tier && item.tier !== activeTier) {
      activeTier = item.tier;
      const tierClip = ttsClips.get(`tier-${item.tier}`);
      const tierSec = Math.max(
        VIDEO_DEFAULTS.TIER_INTRO_DURATION_SEC,
        (tierClip?.durationSec ?? 1.4) + 0.35
      );
      pushScene({
        id: `scene-tier-${item.tier}`,
        kind: 'tier-banner',
        durationFrames: secondsToFrames(tierSec, fps),
        tier: item.tier,
        title: TIER_THEME[item.tier].label,
        ttsClip: tierClip,
        revealedUpToIndex,
      });
    }

    // Question presentation scene
    const qClip = ttsClips.get(`q-${item.index}`);
    const qSec = Math.max(1.2, (qClip?.durationSec ?? 1.5) + VIDEO_DEFAULTS.QUESTION_PADDING_SEC);
    pushScene({
      id: `scene-q-${item.index}`,
      kind: 'question',
      durationFrames: secondsToFrames(qSec, fps),
      itemIndex: item.index,
      tier: item.tier,
      questionText: item.question,
      imageUrl: item.imageUrl,
      options: item.options,
      ttsClip: qClip,
      revealedUpToIndex,
    });

    // Countdown timer scene
    pushScene({
      id: `scene-countdown-${item.index}`,
      kind: 'countdown',
      durationFrames: secondsToFrames(countdownSeconds, fps),
      itemIndex: item.index,
      tier: item.tier,
      questionText: item.question,
      imageUrl: item.imageUrl,
      options: item.options,
      countdownSeconds,
      revealedUpToIndex,
    });

    // Reveal OR Comment CTA on final item
    if (item.isLast) {
      const ctaClip = ttsClips.get(`cta-${item.index}`);
      const ctaSec = Math.max(
        VIDEO_DEFAULTS.COMMENT_CTA_MIN_DURATION_SEC,
        (ctaClip?.durationSec ?? 2.4) + VIDEO_DEFAULTS.COMMENT_CTA_PADDING_SEC
      );
      pushScene({
        id: `scene-comment-cta-${item.index}`,
        kind: 'comment-cta',
        durationFrames: secondsToFrames(ctaSec, fps),
        itemIndex: item.index,
        tier: item.tier,
        questionText: item.question,
        imageUrl: item.imageUrl,
        options: item.options,
        title: COPY.overlay.commentCtaTitle,
        subtitle: COPY.overlay.commentCtaSubtitle,
        ttsClip: ctaClip,
        revealedUpToIndex,
        commentCtaOnLast: true,
      });
    } else {
      revealedUpToIndex = item.index;
      const aClip = ttsClips.get(`a-${item.index}`);
      const revealSec = Math.max(
        VIDEO_DEFAULTS.REVEAL_MIN_DURATION_SEC,
        (aClip?.durationSec ?? 1.5) + VIDEO_DEFAULTS.REVEAL_PADDING_SEC
      );
      pushScene({
        id: `scene-reveal-${item.index}`,
        kind: 'reveal',
        durationFrames: secondsToFrames(revealSec, fps),
        itemIndex: item.index,
        tier: item.tier,
        questionText: item.question,
        answerText: item.answer,
        imageUrl: item.imageUrl,
        options: item.options,
        revealedOption: item.correctOption,
        ttsClip: aClip,
        revealedUpToIndex,
      });
    }
  }

  // 3. Outro (optional per plan)
  if (!plan.skipOutro) {
    const outroClip = ttsClips.get('outro');
    const outroSec = Math.max(
      VIDEO_DEFAULTS.OUTRO_DURATION_SEC,
      (outroClip?.durationSec ?? 1.2) + 0.3
    );
    pushScene({
      id: 'scene-outro',
      kind: 'outro',
      durationFrames: secondsToFrames(outroSec, fps),
      title: COPY.overlay.scorePrompt,
      subtitle: plan.title,
      ttsClip: outroClip,
      revealedUpToIndex,
      commentCtaOnLast: true,
    });
  }

  return {
    fps,
    width,
    height,
    totalFrames: cursorFrame,
    videoType: plan.videoType,
    layoutMode: plan.layoutMode ?? 'list-card',
    badgeText: plan.badgeText,
    title: plan.title,
    description: plan.description,
    items: plan.items,
    scenes,
    background: params.background,
    backgroundAudio: params.backgroundAudio,
    sfx: params.sfx,
    countdownSeconds,
  };
}
