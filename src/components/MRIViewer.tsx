import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, User2, Calendar, Clipboard, Compass, Info, RotateCcw, Layers, Activity } from "lucide-react";
import GradCAMOverlay from "./GradCAMOverlay";
import { drawProceduralCoronal, drawProceduralSagittal } from "../lib/mriViews";
import { MRI_SAMPLES, MRISample } from "../lib/mriSamples";

export interface PatientMetadata {
  id: string;
  name: string;
  age: number;
  gender: string;
  date: string;
  modality: string;
}

interface MRIViewerProps {
  imageSrc: string | null;
  isAnalyzing: boolean;
  showGradCAM: boolean;
  isDemoMode: boolean;
  isGeneratingHeatmap: boolean;
  heatmapParams: {
    isTumor: boolean;
    centerX?: number;
    centerY?: number;
    radius?: number;
  } | null;
  generateHeatmapFn: (
    source: HTMLCanvasElement | HTMLImageElement,
    dest: HTMLCanvasElement,
    params: any,
    model: any
  ) => Promise<void>;
  model: any;
  patientData: PatientMetadata | null;
  activeSample?: MRISample | null;
}

export default function MRIViewer({
  imageSrc,
  isAnalyzing,
  showGradCAM,
  isDemoMode,
  isGeneratingHeatmap,
  heatmapParams,
  generateHeatmapFn,
  model,
  patientData,
  activeSample,
}: MRIViewerProps) {
  const [zoom, setZoom] = useState(1.0);
  const [brightness, setBrightness] = useState(100); // Percentage
  const [contrast, setContrast] = useState(110); // Percentage
  const [viewMode, setViewMode] = useState<"axial" | "coronal" | "sagittal">("axial");
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Redessiner le canvas en fonction du plan d'imagerie actif (axial, coronal, sagittal)
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isSubscribed = true;

    if (viewMode === "axial") {
      if (!imageSrc) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = imageSrc;
      img.onload = () => {
        if (!isSubscribed) return;
        canvas.width = img.naturalWidth || 512;
        canvas.height = img.naturalHeight || 512;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
    } else if (viewMode === "coronal") {
      canvas.width = 512;
      canvas.height = 512;
      const currentSpec = activeSample || MRI_SAMPLES.find(s => s.id === patientData?.id) || MRI_SAMPLES[1];
      drawProceduralCoronal(ctx, 512, 512, currentSpec);
    } else if (viewMode === "sagittal") {
      canvas.width = 512;
      canvas.height = 512;
      const currentSpec = activeSample || MRI_SAMPLES.find(s => s.id === patientData?.id) || MRI_SAMPLES[1];
      drawProceduralSagittal(ctx, 512, 512, currentSpec);
    }

    return () => {
      isSubscribed = false;
    };
  }, [viewMode, imageSrc, activeSample, patientData]);

  const handleReset = () => {
    setZoom(1.0);
    setBrightness(100);
    setContrast(110);
  };

  const getActiveViewLabel = () => {
    switch (viewMode) {
      case "axial": return "AXIAL T1wc";
      case "coronal": return "RECONSTRUCTION CORONALE MPR";
      case "sagittal": return "RECONSTRUCTION SAGITTALE MPR";
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Segmented Selector for Orientation Planes / MPR (Multi-Planar Reconstruction) */}
      {imageSrc && (
        <div className="w-full flex flex-col gap-1.5 select-none select-none">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">
            Plan d'acquisition & Reconstruction MPR
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 border border-slate-900 rounded-xl">
            {[
              { id: "axial" as const, label: "Axiale", icon: Layers, desc: "Séquence d'acquisition d'origine" },
              { id: "coronal" as const, label: "Coronale", icon: Compass, desc: "Reconstruction frontale coronale" },
              { id: "sagittal" as const, label: "Sagittale", icon: Activity, desc: "Reconstruction sagittale de profil" }
            ].map((m) => {
              const isActive = viewMode === m.id;
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => setViewMode(m.id)}
                  className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2 px-1 sm:px-3 rounded-lg border text-center transition-all cursor-pointer ${
                    isActive
                      ? "bg-cyan-950/40 border-cyan-500/50 text-cyan-400 shadow-[inset_0_0_10px_rgba(6,182,212,0.1)]"
                      : "bg-[#0b0e1a]/40 border-transparent text-slate-400 hover:text-slate-200 hover:bg-[#12172a]/30"
                  }`}
                  title={m.desc}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-cyan-400" : "text-slate-500"}`} />
                  <span className="text-[11px] font-sans font-extrabold tracking-wide uppercase sm:block">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Container Principal d'Affichage de l'IRM */}
      <div 
        ref={containerRef}
        id="mri-viewer-container"
        className="relative w-full aspect-square bg-[#030712] border border-slate-800 rounded-2xl overflow-hidden flex items-center justify-center group animate-fade-in"
      >
        {imageSrc ? (
          <div 
            id="mri-zoom-wrapper"
            className="relative w-full h-full flex items-center justify-center overflow-hidden transition-transform duration-100 ease-out"
            style={{
              transform: `scale(${zoom})`,
              filter: `brightness(${brightness}%) contrast(${contrast}%)`,
            }}
          >
            <canvas
              ref={canvasRef}
              id="mri-canvas"
              className="max-w-full max-h-full object-contain select-none"
            />

            {/* Grad-CAM Overlaid Heatmap (Exclusively shown in Axial plane matching input tensor) */}
            <GradCAMOverlay
              show={showGradCAM && viewMode === "axial"}
              isAnalyzing={isAnalyzing}
              isGenerating={isGeneratingHeatmap}
              heatmapParams={heatmapParams}
              sourceCanvasOrImage={canvasRef.current}
              generateHeatmapFn={generateHeatmapFn}
              model={model}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center text-slate-500">
            <Compass className="w-12 h-12 stroke-[1.25] text-slate-700 mb-2 animate-spin-slow" />
            <span className="font-sans text-xs tracking-wide">AUCUNE INFRASTRUCTURE CHARGÉE</span>
            <p className="font-sans text-xxs text-slate-600 mt-1 max-w-xs">
              Veuillez importer un fichier IRM ou utiliser une image de la galerie d'exemples ci-dessous.
            </p>
          </div>
        )}

        {/* Laser Scanning Bar Overlay during analysis */}
        {isAnalyzing && (
          <div 
            id="laser-scanner"
            className="absolute left-0 right-0 h-[3px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_12px_#22d3ee] pointer-events-none animate-scan z-10"
          />
        )}

        {/* Indicators and Badges */}
        {imageSrc && (
          <div className="absolute top-3 left-3 flex flex-wrap gap-2 pointer-events-none z-10">
            <span className="px-2 py-1 rounded bg-black/80 backdrop-blur-md border border-slate-800/80 font-mono text-[9px] uppercase tracking-wider text-slate-350">
              {getActiveViewLabel()}
            </span>
            {isDemoMode && (
              <span className="px-2 py-1 rounded bg-cyan-950/90 backdrop-blur-md border border-cyan-800/80 font-mono text-[9px] uppercase tracking-wider text-cyan-300 shadow-[0_0_8px_rgba(6,182,212,0.1)]">
                ⚙️ Démo
              </span>
            )}
          </div>
        )}

        {/* Warning Toast: GradCAM deactivated on 3D/Reconstructions */}
        {imageSrc && showGradCAM && viewMode !== "axial" && (
          <div className="absolute bottom-3 left-3 right-3 py-2 px-3 rounded-xl bg-[#090e1b]/95 backdrop-blur-md border border-yellow-800/40 text-[10px] font-sans font-medium text-yellow-500 flex items-center justify-between pointer-events-auto z-10 shadow-lg animate-fade-in-up">
            <span className="flex items-center gap-1.5">
              <span>⚠️ Carte de chaleur Grad-CAM optimisée pour la coupe axiale d'acquisition d'origine</span>
            </span>
            <button 
              onClick={() => setViewMode("axial")}
              className="px-2 py-1 rounded bg-cyan-500 text-slate-950 font-sans font-bold hover:scale-105 active:scale-95 transition text-[9px] cursor-pointer"
            >
              Basculer Axiale
            </button>
          </div>
        )}
      </div>

      {/* Patient Meta-Data & Calibration details */}
      {imageSrc && patientData && (
        <div 
          id="patient-info-meta"
          className="grid grid-cols-2 lg:grid-cols-3 gap-3 p-4 bg-slate-900/50 border border-slate-800/60 rounded-xl"
        >
          <div className="flex items-start gap-2">
            <User2 className="w-3.5 h-3.5 text-slate-500 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Patient</span>
              <span className="text-xs font-sans font-medium text-slate-200">{patientData.name}</span>
            </div>
          </div>
          
          <div className="flex items-start gap-2">
            <Clipboard className="w-3.5 h-3.5 text-slate-500 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Patient ID / Sexe</span>
              <span className="text-xs font-mono text-slate-350">
                {patientData.id} ({patientData.gender})
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 col-span-2 lg:col-span-1">
            <Calendar className="w-3.5 h-3.5 text-slate-500 mt-0.5" />
            <div className="flex flex-col">
              <span className="text-[10px] font-mono text-slate-500 uppercase">Modalité & Date</span>
              <span className="text-xs font-sans text-slate-300">{patientData.modality}</span>
            </div>
          </div>
        </div>
      )}

      {/* Calibration Sliders */}
      {imageSrc && (
        <div 
          id="mri-calibration-controls"
          className="p-4 bg-slate-900/30 border border-slate-800/40 rounded-xl flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-1.5 font-sans font-medium text-slate-300 text-xs">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
              Réglages et Étalonnage d'Affichage
            </h4>
            <button
              onClick={handleReset}
              className="px-2 py-1 rounded text-[10px] font-sans text-slate-400 hover:text-slate-100 bg-slate-950 border border-slate-800 flex items-center gap-1 transition active:scale-95 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              Réinitialiser
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Brightness slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-450">Luminosité</span>
                <span className="text-cyan-400">{brightness}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="180"
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Contrast slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-450">Contraste</span>
                <span className="text-cyan-400">{contrast}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="180"
                value={contrast}
                onChange={(e) => setContrast(parseInt(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>

            {/* Zoom slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-slate-450">Zoom Optique</span>
                <span className="text-cyan-400">{zoom.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="2.5"
                step="0.05"
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
