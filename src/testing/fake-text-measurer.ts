import { TextMeasurer } from '../app/core/prompter/text-measurer';

/** Every character is half an em wide – line breaks become easy to predict. */
export class FakeTextMeasurer extends TextMeasurer {
  width(text: string): number {
    return [...text].length * 0.5;
  }
}
