import { useEffect, useState } from "react";
import { MRISample, MRI_SAMPLES, getSampleDataUrl } from "../lib/mriSamples";
import { Bone, Check, Activity, ShieldCheck, Skull } from "lucide-react";

interface SampleGalleryProps {
  onSelectSample: (sample: MRISample, dataUrl: string) => void;
  selectedSampleId: string | null;
  predictionMatches: Record<string, { label: "glioma" | "meningioma" | "notumor" | "pituitary"; confidence: number }> | null;
}

const getLabelFr = (lbl: string) => {
  switch (lbl) {
    case "glioma": return "Gliome";
    case "meningioma": return "Méningiome";
    case "pituitary": return "Hypophyse";
    case "notumor": return "Sain";
    default: return lbl;
  }
};

export default function SampleGallery({
  onSelectSample,
  selectedSampleId,
  predictionMatches,
}: SampleGalleryProps) {
  const [dataUrls, setDataUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    // Générer les URLs de données procédurales pour toutes les vignettes une seule fois
    const urls: Record<string, string> = {};
    MRI_SAMPLES.forEach((sample) => {
      urls[sample.id] = getSampleDataUrl(sample);
    });
    setDataUrls(urls);
  }, []);

  return (
    <div className="w-full flex flex-col gap-3">
      <div className="flex items-center gap-2 mb-1">
        <Activity className="w-4 h-4 text-cyan-400" />
        <h4 className="font-sans font-semibold text-slate-200 text-xs">
          Sélectionner une IRM clinique de référence
        </h4>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {MRI_SAMPLES.map((sample) => {
          const isSelected = selectedSampleId === sample.id;
          const imgUrl = dataUrls[sample.id];
          const hasTumor = sample.label !== "notumor";
          
          // Vérifier si une prédiction existe pour ce sample
          const analysisStatus = predictionMatches?.[sample.id];

          return (
            <button
              key={sample.id}
              onClick={() => imgUrl && onSelectSample(sample, imgUrl)}
              className={`group flex flex-col rounded-xl border text-left overflow-hidden transition-all duration-350 bg-[#0c111e]/60 hover:bg-[#10172a] cursor-pointer ${
                isSelected
                  ? "border-cyan-500 ring-2 ring-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]"
                  : "border-slate-850 hover:border-slate-700"
              }`}
            >
              {/* Vignette Image */}
              <div className="relative aspect-square w-full bg-slate-950 flex items-center justify-center overflow-hidden border-b border-slate-900">
                {imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={sample.name}
                    id={`gallery-thumb-${sample.id}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-[#050811] flex items-center justify-center animate-pulse" />
                )}

                {/* Badge Vérité Terrain */}
                <div className="absolute top-2 left-2 flex gap-1 pointer-events-none">
                  {hasTumor ? (
                    <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-950/90 text-red-400 border border-red-800/40 text-[9px] font-mono uppercase tracking-wide font-semibold shadow-md">
                      <Skull className="w-2.5 h-2.5" /> {getLabelFr(sample.label)}
                    </span>
                  ) : (
                    <span className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-950/90 text-emerald-400 border border-emerald-800/40 text-[9px] font-mono uppercase tracking-wide font-semibold shadow-md">
                      <ShieldCheck className="w-2.5 h-2.5" /> Sain
                    </span>
                  )}
                </div>

                {/* Sexe, Âge */}
                <span className="absolute bottom-1 right-2 pointer-events-none text-[9px] font-mono text-slate-400">
                  {sample.gender}, {sample.age} ans
                </span>
                
                {/* Checkmark overlay if selected */}
                {isSelected && (
                  <div className="absolute inset-0 bg-cyan-950/30 backdrop-blur-xxs flex items-center justify-center pointer-events-none">
                    <div className="p-1.5 rounded-full bg-cyan-500 text-slate-950 shadow-md">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Texte descriptif */}
              <div className="p-2.5 flex flex-col gap-0.5">
                <span className="text-[10px] font-mono text-slate-400 leading-tight block truncate">
                  {sample.id} • {sample.name}
                </span>

                {analysisStatus ? (
                  <div className="flex items-center justify-between mt-1 text-[9px] font-mono">
                    <span className="text-slate-550 uppercase">Prédiction :</span>
                    <span className={analysisStatus.label !== "notumor" ? "text-red-400 font-bold" : "text-emerald-400 font-bold"}>
                      {getLabelFr(analysisStatus.label)} ({(analysisStatus.confidence * 100).toFixed(0)}%)
                    </span>
                  </div>
                ) : (
                  <span className="text-[9.5px] font-sans text-slate-550 italic mt-1 block">
                    Analyse non exécutée
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
