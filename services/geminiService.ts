
// Fix: Import the 'Part' type from the SDK to correctly type the content array.
import { GoogleGenAI, Modality, Part } from "@google/genai";
import type { GenerationParams, ImageData } from '../types';
import { IMAGE_EDIT_MODEL } from '../constants';

const getAgeInstruction = (modelAge: string): string => {
  const ageInstructionMap: Record<string, string> = {
    'child': 'a child, approximately 6-9 years old',
    'pre-teen': 'a pre-teen, approximately 10-12 years old',
    'teenager': 'a teenager, approximately 13-16 years old',
    'young-adult': 'a young adult, approximately 18-25 years old'
  };
  const ageText = ageInstructionMap[modelAge];
  return ageText ? `- **Age Adjustment:** Crucially, interpret the model with the appearance of ${ageText}.` : "";
};

const getGarmentApplicationInstruction = (paletteColors?: string[]): string => {
  const intro = "Meticulously replicate the garment's design from Image 1: its cut, shape, patterns, and any embellishments like sequins.";
  const fit = "The garment must fit the model's body naturally and realistically.";
  let colorInstruction = "Crucially, the garment's original colors from Image 1 MUST be preserved accurately.";

  if (paletteColors && paletteColors.length > 0) {
    colorInstruction = `Crucially, the garment's colors MUST be changed to use only this palette: ${paletteColors.join(', ')}.`;
  }
  
  return `- **Garment Application:** ${intro} ${colorInstruction} ${fit}`;
};

const getBackgroundInstruction = (background: string, hasBackgroundImage: boolean): string => {
  return hasBackgroundImage
    ? "Use the background from Image 3. Integrate the model naturally."
    : `The background must be strictly: '${background}'.`;
};


const buildPrompt = (params: GenerationParams): string => {
  const { instructions, background, aspectRatio, paletteColors, backgroundImage, modelAge } = params;

  const promptSections = [
    "You are a professional AI photography director. Your task is to generate a photorealistic image based on several input images and instructions. The final image must be of professional quality, suitable for a design portfolio.",
    "",
    "**Input Assets:**",
    "- Image 1: A 'garment design' to be applied to the model.",
    "- Image 2: A 'model reference' of the person to be featured.",
    backgroundImage ? "- Image 3: A 'background reference' to be used as the scene." : null,
    "",
    "**Core Task:**",
    "Create a single, photorealistic image of the person from Image 2, making them wear the garment design from Image 1, and placing them in the specified background.",
    "",
    "**Key Directives:**",
    "- **Model Fidelity:** The person in the final image MUST be based on Image 2. If Image 2 is a photo, replicate the person accurately. If Image 2 is a drawing or sketch, transform it into a photorealistic person, but faithfully keeping the facial features, body type, and hair from the drawing.",
    getAgeInstruction(modelAge),
    getGarmentApplicationInstruction(paletteColors),
    "- **Pose:** The model's pose must be calm and relaxed, with arms down, looking confidently at the camera with a gentle smile.",
    getBackgroundInstruction(background, !!backgroundImage),
    `- **Aspect Ratio:** The final image MUST be generated in a ${aspectRatio} aspect ratio.`,
    instructions ? `- **Additional Instructions:** ${instructions}` : null,
  ];

  return promptSections.filter(Boolean).join("\n");
};

const processApiResponse = (response: any): string => {
  if (!response.candidates || response.candidates.length === 0) {
    // This can happen for safety blocks at the prompt level
    if (response.promptFeedback && response.promptFeedback.blockReason) {
       throw new Error(`Request was blocked for safety reasons: ${response.promptFeedback.blockReason}. Please adjust your prompt.`);
    }
    throw new Error("API response is invalid. No candidates found.");
  }
  
  const candidate = response.candidates[0];

  if (candidate.finishReason !== 'STOP') {
      throw new Error(`Image generation stopped for reason: ${candidate.finishReason}. Check your inputs and prompt for potential policy violations.`);
  }

  const imagePart = candidate.content.parts.find((part: Part) => part.inlineData);

  if (imagePart && imagePart.inlineData) {
    const { data, mimeType } = imagePart.inlineData;
    return `data:${mimeType};base64,${data}`;
  }

  throw new Error("The AI did not return an image. Please try adjusting your prompt or images.");
};

export const generateArtisticPhoto = async (params: GenerationParams): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = buildPrompt(params);

  // Fix: Explicitly type the 'parts' array. This allows the array to hold both
  // image objects ({inlineData: ...}) and text objects ({text: ...}), resolving a
  // TypeScript error on a subsequent .push() operation.
  const parts: Part[] = [
    { inlineData: { mimeType: params.garmentImage.mimeType, data: params.garmentImage.base64 } },
    { inlineData: { mimeType: params.modelImage.mimeType, data: params.modelImage.base64 } },
  ];

  if (params.backgroundImage) {
    parts.push({ inlineData: { mimeType: params.backgroundImage.mimeType, data: params.backgroundImage.base64 } });
  }

  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: IMAGE_EDIT_MODEL,
      contents: { parts: parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
    return processApiResponse(response);
  } catch (e: any) {
    console.error("Error generating artistic photo:", e);
    throw new Error(`An error occurred during image generation: ${e.message}`);
  }
};

export const refineArtisticPhoto = async (baseImage: ImageData, refinementPrompt: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const professionalRefinementPrompt = `You are a professional AI photo editor. Your task is to artistically refine the provided image based on the user's instruction.
Context: This image is for a professional sportswear design portfolio. All modifications must maintain a photorealistic and high-quality standard.
Instruction: "${refinementPrompt}"`;

  // Fix: Explicitly type the 'parts' array for type safety and consistency.
  const parts: Part[] = [
    { inlineData: { mimeType: baseImage.mimeType, data: baseImage.base64 } },
    { text: professionalRefinementPrompt },
  ];
  
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_EDIT_MODEL,
      contents: { parts: parts },
      config: {
        responseModalities: [Modality.IMAGE, Modality.TEXT],
      },
    });
    return processApiResponse(response);
  } catch (e: any) {
    console.error("Error refining artistic photo:", e);
    throw new Error(`An error occurred during image refinement: ${e.message}`);
  }
};
