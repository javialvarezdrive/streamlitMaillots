
import type { ModelAge, AspectRatio } from './types';

export const IMAGE_EDIT_MODEL = 'gemini-2.5-flash-image-preview';

export const AGE_OPTIONS: { value: ModelAge; label: string }[] = [
  { value: 'young-adult', label: 'Young Adult (18-25)' },
  { value: 'teenager', label: 'Teenager (13-16)' },
  { value: 'pre-teen', label: 'Pre-teen (10-12)' },
  { value: 'child', label: 'Child (6-9)' },
];

export const ASPECT_RATIO_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: '1:1', label: 'Square (1:1)' },
  { value: '9:16', label: 'Portrait (9:16)' },
  { value: '16:9', label: 'Landscape (16:9)' },
  { value: '3:4', label: 'Portrait (3:4)' },
  { value: '4:3', label: 'Landscape (4:3)' },
];
