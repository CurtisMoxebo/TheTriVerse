import { z } from 'zod';
import { COPY, formatTemplate } from '../../config/copy';
import { QUIZ_LIMITS } from '../../config/defaults';
import { VideoTypePlugin } from '../../types/plugins';
import { NormalizedVideoPlan, VideoSettings } from '../../types/video';
import {
  buildSocialCaption,
  markSequentialItems,
  multipleChoiceItemSchema,
  titleSchema,
} from './shared';

export const multipleChoicePayloadSchema = z.object({
  title: titleSchema,
  questions: z
    .array(multipleChoiceItemSchema)
    .min(
      QUIZ_LIMITS.MULTIPLE_CHOICE_MIN_ITEMS,
      `Multiple choice quiz requires at least ${QUIZ_LIMITS.MULTIPLE_CHOICE_MIN_ITEMS} questions`
    )
    .max(
      QUIZ_LIMITS.MULTIPLE_CHOICE_MAX_ITEMS,
      `Multiple choice quiz supports at most ${QUIZ_LIMITS.MULTIPLE_CHOICE_MAX_ITEMS} questions`
    ),
});

export type MultipleChoicePayload = z.infer<typeof multipleChoicePayloadSchema>;

export const multipleChoiceVideoTypePlugin: VideoTypePlugin<MultipleChoicePayload> = {
  id: 'multiple-choice',
  metadata: {
    id: 'multiple-choice',
    name: 'Multiple Choice (A / B / C)',
    shortDescription:
      'Ask 5-20 questions with 3 options (A, B, C), run a countdown timer, and reveal the winning choice.',
    badgeText: COPY.overlay.multipleChoiceBadge,
    itemLimits: {
      min: QUIZ_LIMITS.MULTIPLE_CHOICE_MIN_ITEMS,
      max: QUIZ_LIMITS.MULTIPLE_CHOICE_MAX_ITEMS,
    },
    sampleJson: {
      title: 'Pick A, B, or C!',
      questions: [
        {
          question: 'Which planet has the most moons?',
          options: { a: 'Jupiter', b: 'Saturn', c: 'Uranus' },
          correctOption: 'b',
        },
        {
          question: 'Which country is home to the Great Barrier Reef?',
          options: { a: 'Australia', b: 'Brazil', c: 'Indonesia' },
          correctOption: 'a',
        },
        {
          question: 'What is the chemical symbol for Potassium?',
          options: { a: 'P', b: 'Po', c: 'K' },
          correctOption: 'c',
        },
        {
          question: 'Who painted the Starry Night?',
          options: { a: 'Claude Monet', b: 'Vincent van Gogh', c: 'Pablo Picasso' },
          correctOption: 'b',
        },
        {
          question: 'Which metal is liquid at room temperature?',
          options: { a: 'Mercury', b: 'Lead', c: 'Zinc' },
          correctOption: 'a',
        },
      ],
    },
  },
  payloadSchema: multipleChoicePayloadSchema,
  buildPlan(payload: MultipleChoicePayload, settings: VideoSettings): NormalizedVideoPlan {
    const normalized = payload.questions.map((q) => {
      const letter = q.correctOption.toUpperCase();
      const optionText = q.options[q.correctOption];
      return {
        question: q.question,
        options: q.options,
        correctOption: q.correctOption,
        answer: `${letter}. ${optionText}`,
        revealSpeech: formatTemplate(COPY.tts.multipleChoiceReveal, {
          letter,
          option: optionText,
        }),
      };
    });

    return {
      videoType: this.id,
      layoutMode: 'viral-mcq',
      badgeText: COPY.overlay.multipleChoiceBadge,
      title: payload.title,
      introScript: formatTemplate(COPY.tts.multipleChoiceIntro, {
        title: payload.title,
        seconds: settings.countdownSeconds,
      }),
      outroScript: COPY.tts.outro,
      showListLayout: false,
      skipIntro: true,
      skipOutro: true,
      includeNumberPrefix: false,
      items: markSequentialItems(normalized),
    };
  },
  buildSocialDescription(payload: MultipleChoicePayload): string {
    return buildSocialCaption(COPY.social.multipleChoiceBody, {
      title: payload.title,
      count: payload.questions.length,
    });
  },
};
