
import React, { useState, useCallback } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ImageViewer } from './components/ImageViewer';
import { generateArtisticPhoto, refineArtisticPhoto } from './services/geminiService';
import type { ImageData, GenerationParams, ModelAge, AspectRatio } from './types';
import { AGE_OPTIONS, ASPECT_RATIO_OPTIONS } from './constants';

type ActiveTab = 'generate' | 'refine';

const App: React.FC = () => {
  // Common State
  const [activeTab, setActiveTab] = useState<ActiveTab>('generate');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [outputImageUrl, setOutputImageUrl] = useState<string | null>(null);

  // Generation State
  const [garmentImage, setGarmentImage] = useState<ImageData | null>(null);
  const [modelImage, setModelImage] = useState<ImageData | null>(null);
  const [backgroundImage, setBackgroundImage] = useState<ImageData | null>(null);
  const [instructions, setInstructions] = useState<string>('');
  const [background, setBackground] = useState<string>('a clean, minimalist studio background');
  const [modelAge, setModelAge] = useState<ModelAge>('young-adult');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('1:1');
  const [paletteColors, setPaletteColors] = useState<string>('');

  // Refinement State
  const [refineImage, setRefineImage] = useState<ImageData | null>(null);
  const [refinementPrompt, setRefinementPrompt] = useState('');

  const handleGenerationSubmit = async () => {
    if (!garmentImage || !modelImage) {
      setError("Garment Image and Model Image are required.");
      return;
    }
    setError(null);
    setIsLoading(true);
    setOutputImageUrl(null);
    try {
      const params: GenerationParams = {
        garmentImage,
        modelImage,
        backgroundImage: backgroundImage || undefined,
        instructions,
        background,
        modelAge,
        aspectRatio,
        paletteColors: paletteColors.split(',').map(c => c.trim()).filter(Boolean),
      };
      const imageUrl = await generateArtisticPhoto(params);
      setOutputImageUrl(imageUrl);
      
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => {
          const base64data = (reader.result as string).split(',')[1];
          setRefineImage({ base64: base64data, mimeType: blob.type });
      };

    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefinementSubmit = async () => {
    if (!refineImage || !refinementPrompt) {
      setError("An image and a refinement prompt are required.");
      return;
    }
    setError(null);
    setIsLoading(true);
    setOutputImageUrl(null);

    try {
        const imageUrl = await refineArtisticPhoto(refineImage, refinementPrompt);
        setOutputImageUrl(imageUrl);

        const response = await fetch(imageUrl);
        const blob = await response.blob();
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
            const base64data = (reader.result as string).split(',')[1];
            setRefineImage({ base64: base64data, mimeType: blob.type });
        };

    } catch (e: any) {
        setError(e.message);
    } finally {
        setIsLoading(false);
    }
  };

  const switchToRefineWithImage = useCallback(() => {
    if (outputImageUrl && refineImage) {
        setActiveTab('refine');
        // Clear old output to avoid confusion
        setOutputImageUrl(null);
        setError(null);
    }
  }, [outputImageUrl, refineImage]);

  const renderGenerationForm = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ImageUploader id="garment" label="Garment Image" onImageUpload={setGarmentImage} required />
        <ImageUploader id="model" label="Model Image" onImageUpload={setModelImage} required />
      </div>
      <ImageUploader id="backgroundImg" label="Background Image (Optional)" onImageUpload={setBackgroundImage} />
      <div>
        <label htmlFor="instructions" className="block text-sm font-medium text-slate-300">Additional Instructions</label>
        <textarea id="instructions" value={instructions} onChange={e => setInstructions(e.target.value)} rows={3} className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2"></textarea>
      </div>
      <div>
        <label htmlFor="background" className="block text-sm font-medium text-slate-300">Background Description (if no image)</label>
        <input type="text" id="background" value={background} onChange={e => setBackground(e.target.value)} disabled={!!backgroundImage} className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2 disabled:opacity-50" />
      </div>
       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="modelAge" className="block text-sm font-medium text-slate-300">Model Age</label>
          <select id="modelAge" value={modelAge} onChange={e => setModelAge(e.target.value as ModelAge)} className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2">
            {AGE_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="aspectRatio" className="block text-sm font-medium text-slate-300">Aspect Ratio</label>
          <select id="aspectRatio" value={aspectRatio} onChange={e => setAspectRatio(e.target.value as AspectRatio)} className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2">
            {ASPECT_RATIO_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="palette" className="block text-sm font-medium text-slate-300">Color Palette Override (comma-separated)</label>
        <input type="text" id="palette" value={paletteColors} onChange={e => setPaletteColors(e.target.value)} placeholder="e.g., #ff0000, blue, rgb(0,255,0)" className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2" />
      </div>
      <button onClick={handleGenerationSubmit} disabled={isLoading} className="w-full bg-sky-600 hover:bg-sky-700 disabled:bg-slate-500 text-white font-bold py-3 px-4 rounded-md transition-colors">
        {isLoading ? 'Generating...' : 'Generate Image'}
      </button>
      {outputImageUrl && (
         <button onClick={switchToRefineWithImage} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-md transition-colors mt-2">
            Refine This Image
        </button>
      )}
    </div>
  );

  const renderRefinementForm = () => (
      <div className="space-y-6">
          <div className="border-2 border-slate-600 border-dashed rounded-md p-4 bg-slate-800 min-h-[200px] flex items-center justify-center">
              {refineImage ? (
                  <img src={`data:${refineImage.mimeType};base64,${refineImage.base64}`} alt="Image to refine" className="max-h-48 object-contain"/>
              ) : (
                  <p className="text-slate-500">Generate an image first or upload one to refine.</p>
              )}
          </div>
           <div>
              <label htmlFor="refinementPrompt" className="block text-sm font-medium text-slate-300">Refinement Instructions</label>
              <textarea id="refinementPrompt" value={refinementPrompt} onChange={e => setRefinementPrompt(e.target.value)} rows={4} className="mt-1 block w-full bg-slate-800 border-slate-600 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 sm:text-sm text-white p-2" placeholder="e.g., make the background more dramatic, add a subtle glow around the model"></textarea>
          </div>
          <button onClick={handleRefinementSubmit} disabled={isLoading || !refineImage} className="w-full bg-sky-600 hover:bg-sky-700 disabled:bg-slate-500 text-white font-bold py-3 px-4 rounded-md transition-colors">
              {isLoading ? 'Refining...' : 'Refine Image'}
          </button>
      </div>
  );


  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-emerald-500">
            AI Artistic Photo Director
          </h1>
          <p className="mt-2 text-slate-400">Bring your fashion concepts to life with generative AI.</p>
        </header>

        <div className="border-b border-slate-700 mb-6">
            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                <button
                    onClick={() => setActiveTab('generate')}
                    className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'generate' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}
                >
                    Generate
                </button>
                <button
                    onClick={() => setActiveTab('refine')}
                    className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'refine' ? 'border-sky-500 text-sky-400' : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-500'}`}
                >
                    Refine
                </button>
            </nav>
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
            {activeTab === 'generate' ? renderGenerationForm() : renderRefinementForm()}
          </div>
          <div className="lg:row-start-1 lg:col-start-2">
            <ImageViewer imageUrl={outputImageUrl} isLoading={isLoading} error={error} />
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
