import { z } from 'zod';
import { COPY, formatTemplate } from '../../config/copy';
import { CHOICE_KEYS, QUIZ_LIMITS, VIDEO_DEFAULTS } from '../../config/defaults';
import { NormalizedTriviaItem, VideoSettings } from '../../types/video';

export const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(QUIZ_LIMITS.MAX_TITLE_LENGTH);

export const descriptionSchema = z
  .string()
  .trim()
  .min(1, 'Description is required')
  .max(QUIZ_LIMITS.MAX_DESCRIPTION_LENGTH);

export const qaItemSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Question is required')
    .max(QUIZ_LIMITS.MAX_QUESTION_LENGTH),
  answer: z
    .string()
    .trim()
    .min(1, 'Answer is required')
    .max(QUIZ_LIMITS.MAX_ANSWER_LENGTH),
});

export const imageGuessItemSchema = z.object({
  imageUrl: z.string().trim().url('Image URL must be a valid URL'),
  answer: z
    .string()
    .trim()
    .min(1, 'Answer is required')
    .max(QUIZ_LIMITS.MAX_ANSWER_LENGTH),
});

const optionTextSchema = z
  .string()
  .trim()
  .min(1, 'Option text is required')
  .max(QUIZ_LIMITS.MAX_OPTION_LENGTH);

export const multipleChoiceItemSchema = z.object({
  question: z
    .string()
    .trim()
    .min(1, 'Question is required')
    .max(QUIZ_LIMITS.MAX_QUESTION_LENGTH),
  options: z.object({
    a: optionTextSchema,
    b: optionTextSchema,
    c: optionTextSchema,
  }),
  correctOption: z.enum(CHOICE_KEYS),
});

export const videoSettingsSchema: z.ZodType<VideoSettings, z.ZodTypeDef, Partial<VideoSettings>> = z.object({
  backgroundId: z.string().trim().min(1).default(VIDEO_DEFAULTS.DEFAULT_BACKGROUND_ID),
  audioId: z.string().trim().min(1).default(VIDEO_DEFAULTS.DEFAULT_AUDIO_ID),
  ttsProviderId: z.string().trim().min(1).default(VIDEO_DEFAULTS.DEFAULT_TTS_PROVIDER_ID),
  ttsVoiceId: z.string().trim().min(1).default(VIDEO_DEFAULTS.DEFAULT_TTS_VOICE_ID),
  countdownSeconds: z
    .number()
    .int()
    .min(VIDEO_DEFAULTS.MIN_COUNTDOWN_SECONDS)
    .max(VIDEO_DEFAULTS.MAX_COUNTDOWN_SECONDS)
    .default(VIDEO_DEFAULTS.COUNTDOWN_SECONDS),
  rendererId: z.string().trim().min(1).optional(),
});

export function markSequentialItems<T extends Omit<NormalizedTriviaItem, 'index' | 'isLast'>>(
  items: T[]
): NormalizedTriviaItem[] {
  return items.map((item, idx) => ({
    ...item,
    index: idx + 1,
    isLast: idx === items.length - 1,
  }));
}

export function buildSocialCaption(bodyTemplate: string, vars: Record<string, string | number>): string {
  const body = formatTemplate(bodyTemplate, vars);
  return `${body}\n\n${COPY.social.hashtagLine}`;
}
