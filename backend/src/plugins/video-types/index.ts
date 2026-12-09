import { COPY } from '../../config/copy';
import { PluginRegistry } from '../../core/registry';
import { VideoTypePlugin } from '../../types/plugins';
import { imageGuessVideoTypePlugin } from './image-guess.plugin';
import { multipleChoiceVideoTypePlugin } from './multiple-choice.plugin';
import { quizVideoTypePlugin } from './quiz.plugin';
import { tieredQuizVideoTypePlugin } from './tiered-quiz.plugin';

export type VideoTypeRegistry = PluginRegistry<VideoTypePlugin<any>>;

export function createDefaultVideoTypeRegistry(
  plugins: VideoTypePlugin<any>[] = [
    quizVideoTypePlugin,
    imageGuessVideoTypePlugin,
    tieredQuizVideoTypePlugin,
    multipleChoiceVideoTypePlugin,
  ]
): VideoTypeRegistry {
  const registry = new PluginRegistry<VideoTypePlugin<any>>(COPY.errors.unknownVideoType);
  for (const plugin of plugins) {
    registry.register(plugin);
  }
  return registry;
}

export {
  quizVideoTypePlugin,
  imageGuessVideoTypePlugin,
  tieredQuizVideoTypePlugin,
  multipleChoiceVideoTypePlugin,
};
