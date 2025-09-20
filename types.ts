
export interface ImageData {
  base64: string;
  mimeType: string;
}

export type ModelAge = 'child' | 'pre-teen' | 'teenager' | 'young-adult' | '';
export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface GenerationParams {
  garmentImage: ImageData;
  modelImage: ImageData;
  instructions: string;
  background: string;
  modelAge: ModelAge;
  aspectRatio: AspectRatio;
  paletteColors: string[];
  backgroundImage?: ImageData;
}
