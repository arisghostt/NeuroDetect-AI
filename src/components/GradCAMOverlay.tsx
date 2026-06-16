import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";

interface GradCAMOverlayProps {
  show: boolean;
  isAnalyzing: boolean;
  isGenerating: boolean;
  heatmapParams: {
    isTumor: boolean;
    centerX?: number;
    centerY?: number;
    radius?: number;
  } | null;
  sourceCanvasOrImage: HTMLCanvasElement | HTMLImageElement | null;
  generateHeatmapFn: (
    source: HTMLCanvasElement | HTMLImageElement,
    dest: HTMLCanvasElement,
    params: any,
    model: any
  ) => Promise<void>;
  model: any;
}

export default function GradCAMOverlay({
  show,
  isAnalyzing,
  isGenerating,
  heatmapParams,
  sourceCanvasOrImage,
  generateHeatmapFn,
  model,
}: GradCAMOverlayProps) {
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!show || isAnalyzing || !sourceCanvasOrImage || !heatmapParams || !overlayCanvasRef.current) {
      return;
    }

    // Récupérer les dimensions de l'élément source pour adapter le canvas de Grad-CAM
    const overlay = overlayCanvasRef.current;
    if (sourceCanvasOrImage instanceof HTMLCanvasElement) {
      overlay.width = sourceCanvasOrImage.width;
      overlay.height = sourceCanvasOrImage.height;
    } else {
      overlay.width = sourceCanvasOrImage.naturalWidth || 400;
      overlay.height = sourceCanvasOrImage.naturalHeight || 400;
    }

    // Générer la heatmap
    generateHeatmapFn(sourceCanvasOrImage, overlay, heatmapParams, model);
  }, [show, isAnalyzing, heatmapParams, sourceCanvasOrImage, generateHeatmapFn, model]);

  if (!show) return null;

  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none rounded-xl overflow-hidden">
      {isGenerating ? (
        <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-400 animate-spin" />
            <span className="text-xxs font-mono text-cyan-400 uppercase tracking-widest">
              Génération du Grad-CAM...
            </span>
          </div>
        </div>
      ) : (
        <canvas
          ref={overlayCanvasRef}
          id="gradcam-overlay-canvas"
          className="w-full h-full object-contain mix-blend-screen opacity-55 animate-fade-in transition-opacity duration-300"
          style={{ mixBlendMode: "screen" }}
        />
      )}
    </div>
  );
}
