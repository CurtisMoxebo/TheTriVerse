import { z } from 'zod';
import { COPY, formatTemplate } from '../../config/copy';
import { QUIZ_LIMITS } from '../../config/defaults';
import { VideoTypePlugin } from '../../types/plugins';
import { NormalizedVideoPlan, VideoSettings } from '../../types/video';
import { buildSocialCaption, markSequentialItems, qaItemSchema, titleSchema } from './shared';

export const quizPayloadSchema = z.object({
  title: titleSchema,
  questions: z
    .array(qaItemSchema)
    .min(
      QUIZ_LIMITS.STANDARD_MIN_ITEMS,
      `Quiz requires at least ${QUIZ_LIMITS.STANDARD_MIN_ITEMS} questions`
    )
    .max(
      QUIZ_LIMITS.STANDARD_MAX_ITEMS,
      `Quiz supports at most ${QUIZ_LIMITS.STANDARD_MAX_ITEMS} questions`
    ),
});

export type QuizPayload = z.infer<typeof quizPayloadSchema>;

export const quizVideoTypePlugin: VideoTypePlugin<QuizPayload> = {
  id: 'quiz',
  metadata: {
    id: 'quiz',
    name: 'Classic Trivia Quiz',
    shortDescription:
      'Ask 5-20 trivia questions with a numbered list, countdown timer, and punchy answer reveals.',
    badgeText: COPY.overlay.quizBadge,
    itemLimits: {
      min: QUIZ_LIMITS.STANDARD_MIN_ITEMS,
      max: QUIZ_LIMITS.STANDARD_MAX_ITEMS,
    },
    sampleJson: {
      title: 'General Knowledge Blitz',
      questions: [
        { question: 'What is the largest planet in our solar system?', answer: 'Jupiter' },
        { question: 'Which country invented paper?', answer: 'China' },
        { question: 'What is the chemical symbol for Gold?', answer: 'Au' },
        { question: 'How many continents are on Earth?', answer: '7' },
        { question: 'Which ocean is the deepest on Earth?', answer: 'Pacific Ocean' },
      ],
    },
  },
  payloadSchema: quizPayloadSchema,
  buildPlan(payload: QuizPayload, settings: VideoSettings): NormalizedVideoPlan {
    return {
      videoType: this.id,
      badgeText: COPY.overlay.quizBadge,
      title: payload.title,
      introScript: formatTemplate(COPY.tts.quizIntro, {
        title: payload.title,
        seconds: settings.countdownSeconds,
      }),
      outroScript: COPY.tts.outro,
      showListLayout: true,
      items: markSequentialItems(payload.questions),
    };
  },
  buildSocialDescription(payload: QuizPayload): string {
    return buildSocialCaption(COPY.social.quizBody, {
      title: payload.title,
      count: payload.questions.length,
    });
  },
};
