import { z } from 'zod';
import { COPY, formatTemplate } from '../../config/copy';
import { QUIZ_LIMITS } from '../../config/defaults';
import { VideoTypePlugin } from '../../types/plugins';
import { NormalizedVideoPlan, VideoSettings } from '../../types/video';
import {
  buildSocialCaption,
  descriptionSchema,
  imageGuessItemSchema,
  markSequentialItems,
  titleSchema,
} from './shared';

export const imageGuessPayloadSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  items: z
    .array(imageGuessItemSchema)
    .min(
      QUIZ_LIMITS.IMAGE_GUESS_MIN_ITEMS,
      `Image guess requires at least ${QUIZ_LIMITS.IMAGE_GUESS_MIN_ITEMS} images`
    )
    .max(
      QUIZ_LIMITS.IMAGE_GUESS_MAX_ITEMS,
      `Image guess supports at most ${QUIZ_LIMITS.IMAGE_GUESS_MAX_ITEMS} images`
    ),
});

export type ImageGuessPayload = z.infer<typeof imageGuessPayloadSchema>;

export const imageGuessVideoTypePlugin: VideoTypePlugin<ImageGuessPayload> = {
  id: 'image-guess',
  metadata: {
    id: 'image-guess',
    name: 'Guess the Image',
    shortDescription:
      'Show 5-20 images one at a time alongside a numbered list, countdown timer, and answer reveal.',
    badgeText: COPY.overlay.imageGuessBadge,
    itemLimits: {
      min: QUIZ_LIMITS.IMAGE_GUESS_MIN_ITEMS,
      max: QUIZ_LIMITS.IMAGE_GUESS_MAX_ITEMS,
    },
    sampleJson: {
      title: 'Flag Master Challenge',
      description: 'Guess the country flag before the timer runs out',
      items: [
        { imageUrl: 'https://flagcdn.com/w640/jp.png', answer: 'Japan' },
        { imageUrl: 'https://flagcdn.com/w640/br.png', answer: 'Brazil' },
        { imageUrl: 'https://flagcdn.com/w640/ca.png', answer: 'Canada' },
        { imageUrl: 'https://flagcdn.com/w640/ke.png', answer: 'Kenya' },
        { imageUrl: 'https://flagcdn.com/w640/fr.png', answer: 'France' },
      ],
    },
  },
  payloadSchema: imageGuessPayloadSchema,
  buildPlan(payload: ImageGuessPayload, settings: VideoSettings): NormalizedVideoPlan {
    return {
      videoType: this.id,
      badgeText: COPY.overlay.imageGuessBadge,
      title: payload.title,
      description: payload.description,
      introScript: formatTemplate(COPY.tts.imageGuessIntro, {
        title: payload.title,
        description: payload.description,
        seconds: settings.countdownSeconds,
      }),
      outroScript: COPY.tts.outro,
      showListLayout: true,
      items: markSequentialItems(payload.items),
    };
  },
  buildSocialDescription(payload: ImageGuessPayload): string {
    return buildSocialCaption(COPY.social.imageGuessBody, {
      title: payload.title,
      description: payload.description,
      count: payload.items.length,
    });
  },
};
