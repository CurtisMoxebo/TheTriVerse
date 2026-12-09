import { SOCIAL_HASHTAGS } from './defaults';

export type TemplateVars = Record<string, string | number>;

export function formatTemplate(template: string, vars: TemplateVars = {}): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = vars[key];
    return value === undefined ? `{{${key}}}` : String(value);
  });
}

export const COPY = {
  tts: {
    voicePreviewSample:
      'Welcome to your daily trivia challenge! Can you beat the clock before the answer is revealed?',
    quizIntro: '{{title}}. You have {{seconds}} seconds for each question. Let us begin!',
    imageGuessIntro: '{{title}}. {{description}}. You have {{seconds}} seconds for each one!',
    tieredIntro: '{{title}}. Four difficulty levels from easy to expert. How far can you go?',
    multipleChoiceIntro:
      '{{title}}. Pick A, B, or C before the {{seconds}} second timer ends. Let us go!',
    tierAnnounce: 'Level {{tierLabel}}! Get ready.',
    questionPrefix: 'Number {{index}}. {{question}}',
    imagePrompt: 'Number {{index}}. What is this?',
    answerReveal: '{{answer}}',
    multipleChoiceReveal: 'Answer {{letter}}, {{option}}',
    finalCommentPrompt: 'Think you know the last one? Drop your answer in the comments!',
    outro: 'How many did you get right? Follow for more!',
  },
  overlay: {
    commentCtaTitle: 'YOUR TURN!',
    commentCtaSubtitle: 'Drop your answer in the comments!',
    commentSlotLabel: 'Comment your answer!',
    hiddenSlotPlaceholder: '• • •',
    scorePrompt: 'How many did you get?',
    countdownUnit: 's',
    questionCounter: 'Question {{index}} of {{total}}',
    tierCounter: '{{tierLabel}} • {{index}} / {{total}}',
    imageGuessBadge: 'GUESS THE IMAGE',
    quizBadge: 'TRIVIA QUIZ',
    tieredBadge: 'DIFFICULTY CHALLENGE',
    multipleChoiceBadge: 'A • B • C QUIZ',
  },
  social: {
    quizBody:
      '{{title}} — Can you get all {{count}} right before the timer runs out? Leave your answer to #{{count}} in the comments!',
    imageGuessBody:
      '{{title}}: {{description}} — Test your eyes on {{count}} rounds! Drop your guess for #{{count}} in the comments!',
    tieredBody:
      '{{title}} — From Easy to Expert across {{count}} questions! How many did you get, and what is your answer for #{{count}}?',
    multipleChoiceBody:
      '{{title}} — A, B, or C across {{count}} questions! Comment your pick for #{{count}} below!',
    hashtagLine: SOCIAL_HASHTAGS.join(' '),
  },
  errors: {
    unknownVideoType: 'Unknown video type "{{id}}".',
    unknownTtsProvider: 'Unknown TTS provider "{{id}}".',
    unknownRenderer: 'Unknown video renderer "{{id}}".',
    unknownAsset: 'Asset "{{id}}" was not found.',
    jobNotFound: 'Job "{{id}}" was not found.',
    jobNotReady: 'Video for job "{{id}}" is not ready yet (current status: {{status}}).',
    invalidPayload: 'Request validation failed.',
    missingUploadFile: 'No file was uploaded.',
    unsupportedUploadType: 'Unsupported upload kind "{{kind}}". Expected "background" or "audio".',
  },
} as const;
