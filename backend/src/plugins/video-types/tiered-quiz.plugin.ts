import { z } from 'zod';
import { COPY, formatTemplate } from '../../config/copy';
import { DIFFICULTY_TIERS, DifficultyTier, QUIZ_LIMITS } from '../../config/defaults';
import { VideoTypePlugin } from '../../types/plugins';
import { NormalizedVideoPlan, VideoSettings } from '../../types/video';
import { buildSocialCaption, markSequentialItems, qaItemSchema, titleSchema } from './shared';

const tierQuestionsSchema = z
  .array(qaItemSchema)
  .min(
    QUIZ_LIMITS.TIER_MIN_ITEMS,
    `Each difficulty tier requires at least ${QUIZ_LIMITS.TIER_MIN_ITEMS} questions`
  )
  .max(
    QUIZ_LIMITS.TIER_MAX_ITEMS,
    `Each difficulty tier supports at most ${QUIZ_LIMITS.TIER_MAX_ITEMS} questions`
  );

export const tieredQuizPayloadSchema = z.object({
  title: titleSchema,
  tiers: z.object({
    easy: tierQuestionsSchema,
    medium: tierQuestionsSchema,
    hard: tierQuestionsSchema,
    expert: tierQuestionsSchema,
  }),
});

export type TieredQuizPayload = z.infer<typeof tieredQuizPayloadSchema>;

function flattenTiers(tiers: TieredQuizPayload['tiers']) {
  const flattened: Array<{ question: string; answer: string; tier: DifficultyTier }> = [];
  for (const tier of DIFFICULTY_TIERS) {
    for (const item of tiers[tier]) {
      flattened.push({ ...item, tier });
    }
  }
  return flattened;
}

export const tieredQuizVideoTypePlugin: VideoTypePlugin<TieredQuizPayload> = {
  id: 'tiered-quiz',
  metadata: {
    id: 'tiered-quiz',
    name: 'Difficulty Tier Quiz',
    shortDescription:
      'Escalating quiz across Easy, Medium, Hard, and Expert tiers (2-5 questions per tier).',
    badgeText: COPY.overlay.tieredBadge,
    itemLimits: {
      min: QUIZ_LIMITS.TIER_MIN_ITEMS * DIFFICULTY_TIERS.length,
      max: QUIZ_LIMITS.TIER_MAX_ITEMS * DIFFICULTY_TIERS.length,
      perTierMin: QUIZ_LIMITS.TIER_MIN_ITEMS,
      perTierMax: QUIZ_LIMITS.TIER_MAX_ITEMS,
    },
    sampleJson: {
      title: 'Science IQ Ladder',
      tiers: {
        easy: [
          { question: 'What gas do plants absorb from the air?', answer: 'Carbon Dioxide' },
          { question: 'How many legs does a spider have?', answer: '8' },
        ],
        medium: [
          { question: 'Which planet is known as the Morning Star?', answer: 'Venus' },
          { question: 'What is the hardest natural substance on Earth?', answer: 'Diamond' },
        ],
        hard: [
          { question: 'What is the powerhouse organelle of a cell?', answer: 'Mitochondria' },
          { question: 'Which element has the atomic number 79?', answer: 'Gold' },
        ],
        expert: [
          { question: 'What is the Schwarzschild radius associated with?', answer: 'Black Holes' },
          { question: 'Which enzyme synthesizes RNA from a DNA template?', answer: 'RNA Polymerase' },
        ],
      },
    },
  },
  payloadSchema: tieredQuizPayloadSchema,
  buildPlan(payload: TieredQuizPayload, _settings: VideoSettings): NormalizedVideoPlan {
    const flattened = flattenTiers(payload.tiers);
    return {
      videoType: this.id,
      badgeText: COPY.overlay.tieredBadge,
      title: payload.title,
      introScript: formatTemplate(COPY.tts.tieredIntro, { title: payload.title }),
      outroScript: COPY.tts.outro,
      showListLayout: true,
      items: markSequentialItems(flattened),
    };
  },
  buildSocialDescription(payload: TieredQuizPayload): string {
    const total = flattenTiers(payload.tiers).length;
    return buildSocialCaption(COPY.social.tieredBody, {
      title: payload.title,
      count: total,
    });
  },
};
