
import React from 'react';

interface ImageViewerProps {
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
}

const Spinner: React.FC = () => (
  <div className="flex flex-col items-center justify-center space-y-4">
    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-sky-500"></div>
    <p className="text-slate-400">Generating your masterpiece... this can take a moment.</p>
  </div>
);

export const ImageViewer: React.FC<ImageViewerProps> = ({ imageUrl, isLoading, error }) => {
  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-800 rounded-lg p-4 border border-slate-700 min-h-[500px]">
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <div className="text-center text-red-400">
          <h3 className="font-bold text-lg mb-2">Generation Failed</h3>
          <p className="text-sm">{error}</p>
        </div>
      ) : imageUrl ? (
        <img src={imageUrl} alt="Generated result" className="max-w-full max-h-full object-contain rounded-md" />
      ) : (
        <div className="text-center text-slate-500">
          <h3 className="font-semibold text-lg">Your Artwork Will Appear Here</h3>
          <p className="text-sm mt-2">Fill out the details on the left and click "Generate" to start.</p>
        </div>
      )}
    </div>
  );
};
