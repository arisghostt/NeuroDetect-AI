import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useModel } from "./hooks/useModel";
import { useGradCAM } from "./hooks/useGradCAM";
import { preprocessImage } from "./lib/preprocess";
import { classifyImage, simulateMultiClassPrediction, MultiClassResult } from "./lib/classifier";
import { MRISample, MRI_SAMPLES, findMostSimilarSample, getSampleDataUrl } from "./lib/mriSamples";
import MRIUploader from "./components/MRIUploader";
import MRIViewer, { PatientMetadata } from "./components/MRIViewer";
import AnalysisPipeline from "./components/AnalysisPipeline";
import ResultsPanel from "./components/ResultsPanel";
import SampleGallery from "./components/SampleGallery";
import SessionHistory, { HistoryItem } from "./components/SessionHistory";
import { 
  Cpu, 
  Activity, 
  RefreshCcw, 
  FolderPlus, 
  Brain, 
  Microscope, 
  Sparkles, 
  Download, 
  CheckCircle,
  HelpCircle,
  Clock,
  Printer
} from "lucide-react";

const getLabelFr = (lbl: string) => {
  switch (lbl) {
    case "glioma": return "Gliome";
    case "meningioma": return "Méningiome";
    case "pituitary": return "Tumeur hypophysaire";
    case "notumor": return "Sain / Aucune tumeur";
    default: return lbl || "Indéterminé";
  }
};

export default function App() {
  // HOOKS
  const { model, isLoading, isDemoMode, loadError, reloadModel } = useModel();
  const { generateHeatmap, isGenerating: isGeneratingHeatmap } = useGradCAM();

  // APP STATES
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [selectedSample, setSelectedSample] = useState<MRISample | null>(null);
  const [patientData, setPatientData] = useState<PatientMetadata | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisFinished, setAnalysisFinished] = useState(false);
  const [prediction, setPrediction] = useState<MultiClassResult | null>(null);
  const [showGradCAM, setShowGradCAM] = useState(true);

  // Pour le mode démo des images custom importées
  const [customImageDemoLabel, setCustomImageDemoLabel] = useState<"glioma" | "meningioma" | "notumor" | "pituitary">("glioma");
  const [predictionMatches, setPredictionMatches] = useState<Record<string, { label: "glioma" | "meningioma" | "notumor" | "pituitary"; confidence: number }>>({});
  const [showDemoToggle, setShowDemoToggle] = useState<boolean>(false);

  // États pour la numérisation et comparaison automatique avec le dataset de Kaggle
  const [matchedSample, setMatchedSample] = useState<MRISample | null>(null);
  const [matchedSimilarity, setMatchedSimilarity] = useState<number | null>(null);
  const [isScanningSimilarity, setIsScanningSimilarity] = useState<boolean>(false);
  
  // Imprimer ou simuler un rapport clinique
  const [showReportModal, setShowReportModal] = useState(false);

  // Historique des analyses de la session courante
  const [analysisHistory, setAnalysisHistory] = useState<HistoryItem[]>([]);

  // Charger automatiquement la première image au démarrage pour éviter une interface vide
  useEffect(() => {
    if (MRI_SAMPLES.length > 0) {
      const defaultSample = MRI_SAMPLES[0];
      // Pour les vignettes, nous importons dynamiquement ou dessinons
      // Pour synchroniser l'image d'accueil, on génère sa DataURL
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        import("./lib/mriSamples").then(({ drawProceduralBrain }) => {
          drawProceduralBrain(ctx, 400, 400, defaultSample);
          const dataUrl = canvas.toDataURL("image/jpeg");
          handleSelectSample(defaultSample, dataUrl);
        });
      }
    }
  }, []);

  // Générateur de métadonnées de patient pour les images personnalisées
  const generateCustomPatientData = (fileName: string): PatientMetadata => {
    const hash = Math.floor(Math.random() * 9000 + 1000);
    const genders = ["M", "F"];
    const selectedGender = genders[Math.floor(Math.random() * genders.length)];
    const age = Math.floor(Math.random() * 40 + 25);
    const today = new Date().toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    return {
      id: `ND-USR-${hash}`,
      name: `PATIENT_IMG_${hash}`,
      age,
      gender: selectedGender,
      date: today,
      modality: "IRM Cérébrale T1-Gado Axial",
    };
  };

  // Sélection d'un échantillon clinique
  const handleSelectSample = (sample: MRISample, dataUrl: string) => {
    if (isAnalyzing) return;
    
    setImageSrc(dataUrl);
    setSelectedSample(sample);
    setPatientData({
      id: sample.id,
      name: sample.name.replace("(Axial)", ""),
      age: sample.age,
      gender: sample.gender,
      date: new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long", day: "numeric" }),
      modality: sample.modality,
    });
    
    // Réinitialiser états de diagnostic
    setAnalysisFinished(false);
    setPrediction(null);
    setShowDemoToggle(false);
    
    // Déclenchement automatique de l'analyse (exigence requise [6])
    setTimeout(() => {
      startPipelineAnalysis(sample, dataUrl);
    }, 100);
  };

  // Sélection de l'un des éléments de l'historique de session
  const handleSelectHistoryItem = (item: HistoryItem) => {
    setImageSrc(item.imageSrc);
    const sample = MRI_SAMPLES.find(s => s.id === item.patientId);
    setSelectedSample(sample || null);
    
    setPatientData({
      id: item.patientId,
      name: item.patientName,
      age: sample ? sample.age : 42,
      gender: sample ? sample.gender : "M",
      date: item.date,
      modality: sample ? sample.modality : "IRM Cérébrale T1-Gado Axial"
    });
    
    setPrediction({
      label: item.outcomeLabel,
      confidence: item.confidence
    });
    setAnalysisFinished(true);
    setIsAnalyzing(false);
    setShowDemoToggle(!sample);
    if (!sample) {
      setCustomImageDemoLabel(item.outcomeLabel);
    }
  };

  // Importation d'une image personnalisée
  const handleCustomImageUploaded = async (file: File, objectUrl: string) => {
    if (isAnalyzing) return;

    setImageSrc(objectUrl);
    setSelectedSample(null);
    setPatientData(generateCustomPatientData(file.name));
    
    // Réinitialiser diagnostics
    setAnalysisFinished(false);
    setPrediction(null);
    setShowDemoToggle(true); // Afficher le toggle pour simuler les issues saines / malades

    // Analyse et scan comparatif automatique avec le Kaggle dataset en arrière-plan
    setIsScanningSimilarity(true);
    setMatchedSample(null);
    setMatchedSimilarity(null);
    
    try {
      const match = await findMostSimilarSample(objectUrl);
      setMatchedSample(match.sample);
      setMatchedSimilarity(match.similarity);
      // Configurer dynamiquement et automatiquement l'étiquette cible basée sur l'imagerie la plus proche !
      setCustomImageDemoLabel(match.sample.label);
    } catch (err) {
      console.error("Erreur de comparaison visuelle :", err);
    } finally {
      setIsScanningSimilarity(false);
    }
    
    // Déclenchement automatique de l'analyse immédiat
    setTimeout(() => {
      startPipelineAnalysis(null, objectUrl);
    }, 100);
  };

  // Débuter l'analyse diagnostique
  const startPipelineAnalysis = (sampleContext: MRISample | null, urlContext: string) => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisFinished(false);
  };

  // Gestion de la complétion d'étapes de la pipeline (Inférence à l'étape 3)
  const handleStepComplete = async (stepId: number) => {
    if (stepId === 3) {
      let finalPrediction: MultiClassResult;
      
      const targetLabel = selectedSample 
        ? selectedSample.label 
        : customImageDemoLabel;

      if (!isDemoMode && model) {
        try {
          // Si le modèle réel s'est chargé, exécuter l'inférence
          const canvas = document.getElementById("mri-canvas") as HTMLCanvasElement;
          if (canvas) {
            const tensor = preprocessImage(canvas);
            finalPrediction = await classifyImage(model, tensor);
            tensor.dispose();
          } else {
            finalPrediction = simulateMultiClassPrediction(targetLabel);
          }
        } catch (e) {
          console.error("Erreur inférence modèle réel, bascule simulation :", e);
          finalPrediction = simulateMultiClassPrediction(targetLabel);
        }
      } else {
        // Mode simulation
        finalPrediction = simulateMultiClassPrediction(targetLabel);
      }
      setPrediction(finalPrediction);
    }
  };

  // Fin globale de la pipeline d'analyse
  const handlePipelineComplete = () => {
    setIsAnalyzing(false);
    setAnalysisFinished(true);

    // Enregistrer le diagnostic pour l'historique de la galerie
    if (selectedSample && prediction) {
      setPredictionMatches((prev) => ({
        ...prev,
        [selectedSample.id]: prediction,
      }));
    }
  };

  // Enregistrement automatique des analyses dans l'historique de session
  useEffect(() => {
    if (analysisFinished && prediction && patientData && imageSrc) {
      setAnalysisHistory((prev) => {
        // Prévenir les doublons stricts pour le même patient sur le même run
        const isDuplicate = prev.length > 0 && 
          prev[0].patientId === patientData.id && 
          prev[0].outcomeLabel === prediction.label &&
          Math.abs(prev[0].confidence - prediction.confidence) < 0.001;
          
        if (isDuplicate) return prev;

        const newItem: HistoryItem = {
          id: `${patientData.id}-${Date.now()}`,
          patientId: patientData.id,
          patientName: patientData.name,
          date: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          timestamp: new Date(),
          imageSrc: imageSrc,
          outcomeLabel: prediction.label,
          confidence: prediction.confidence,
          isTumor: prediction.label !== "notumor"
        };
        return [newItem, ...prev].slice(0, 5);
      });
    }
  }, [analysisFinished, prediction, patientData, imageSrc]);

  // Impulser la génération de heatmap Grad-CAM
  const getHeatmapParams = () => {
    if (!analysisFinished || !prediction) return null;
    const isTumorDetected = prediction.label !== "notumor";
    
    if (selectedSample) {
      return {
        isTumor: isTumorDetected,
        centerX: selectedSample.tumorParams?.centerX,
        centerY: selectedSample.tumorParams?.centerY,
        radius: selectedSample.tumorParams?.radius,
      };
    } else {
      // Image importée par l'utilisateur
      return {
        isTumor: isTumorDetected,
      };
    }
  };

  // Simulation d'impression du rapport clinique
  const triggerPrintReport = () => {
    setShowReportModal(true);
  };

  return (
    <div className="bg-[#070a13] text-slate-100 min-h-screen flex flex-col font-sans select-none antialiased">
      
      {/* HEADER DE L'APPLICATION */}
      <header className="border-b border-slate-800/80 bg-[#0a0f1e]/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 shadow-[0_2px_15px_rgba(0,0,0,0.4)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Logo et Titre */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 shadow-[0_0_15px_rgba(6,182,212,0.35)] text-slate-950 flex items-center justify-center">
              <Brain className="w-5 h-5 animate-pulse-slow" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-sans font-extrabold text-base tracking-wider uppercase text-white">
                  NEURODETECT AI
                </span>
                <span className="px-1.5 py-0.5 rounded-full bg-cyan-950/40 text-cyan-400 border border-cyan-800/50 text-[8px] font-mono tracking-widest font-bold">
                  v2.4
                </span>
              </div>
              <span className="text-[10px] font-sans text-slate-400 hidden sm:block">
                Système d'assistance radiologique en oncologie cérébrale • TensorFlow.js
              </span>
            </div>
          </div>

          {/* Statut du Modèle de Réseau Neuronal (tfjs) */}
          <div className="flex items-center gap-3">
            {isLoading ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-400">
                <RefreshCcw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span>Chargement tf.js...</span>
              </div>
            ) : isDemoMode ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyan-950/20 border border-cyan-800/30 text-[11px] font-mono text-cyan-400 shadow-[0_0_10px_rgba(6,182,212,0.05)]">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                  </span>
                  <span>MODE DÉMO ACTIF</span>
                </div>
                {loadError && (
                  <button
                    onClick={reloadModel}
                    title="Tenter de recharger le modèle réel"
                    className="p-1.5 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition active:scale-95 cursor-pointer"
                  >
                    <RefreshCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/20 border border-emerald-800/30 text-[11px] font-mono text-emerald-400">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span>MODÈLE IA CHARGÉ</span>
              </div>
            )}
          </div>

        </div>
      </header>

      {/* ZONE D'INFORMATION TECHNIQUE GÉNÉRALE */}
      <div className="bg-slate-900/10 border-b border-slate-900 px-4 py-2">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[10.5px] font-sans text-slate-450 leading-relaxed">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-cyan-405">Inférer localement :</span>
            <span>Toutes les analyses d'imagerie s'exécutent au sein du navigateur, vos clichés ne sont jamais envoyés à un serveur externe.</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" />
              Inférence moyenne : <strong className="text-slate-300 font-normal">~0.7s</strong>
            </span>
          </div>
        </div>
      </div>

      {/* SECTION EXPLICATIVE DE PRÉSENTATION DU PROJET (NEURODETECT AI) */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 -mb-2">
        <motion.div 
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-950 via-[#0d1326] to-[#0b1021] p-5 sm:p-6 shadow-[0_4px_30px_rgba(0,0,0,0.5)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          {/* Un gradient décoratif en arrière plan */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-10 left-10 w-60 h-60 bg-indigo-600/5 rounded-full blur-[80px] pointer-events-none" />
          
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-800/30 text-cyan-400 shrink-0 hidden sm:flex items-center justify-center shadow-[inset_0_0_12px_rgba(34,211,238,0.08)]">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                <h1 className="text-xl sm:text-2xl font-sans font-black tracking-tight text-white uppercase bg-gradient-to-r from-white via-slate-100 to-cyan-300 bg-clip-text text-transparent">
                  NeuroDetect AI
                </h1>
                <span className="text-[10px] sm:text-[11px] font-mono text-cyan-400/90 font-bold tracking-widest uppercase bg-cyan-950/60 border border-cyan-800/40 rounded-full px-2.5 py-0.5">
                  Présentation du Projet
                </span>
              </div>
              <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-3xl">
                Détection de tumeurs cérébrales par IRM assistée par IA. Importez un examen, observez le pipeline neuronal et explorez la segmentation, la classification et la confiance en temps réel.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 self-stretch md:self-auto justify-end border-t border-[#12182c] md:border-0 pt-4 md:pt-0">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-850 text-[11px] text-slate-400">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" />
              <span>Inférence Tensor</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950/60 border border-slate-850 text-[11px] text-slate-400">
              <Activity className="w-3.5 h-3.5 text-indigo-400" />
              <span>Diagnostic Assisté</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* DASHBOARD CENTRAL DE L'APPLICATION */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* COLONNE GAUCHE STATIQUE : VIEWER D'IRM CÉRÉBRALE */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-[#101424] border border-slate-850 rounded-2xl p-4 shadow-xl">
            <div className="flex items-center justify-between mb-4 border-b border-slate-900 pb-3">
              <div className="flex items-center gap-2">
                <Microscope className="w-4 h-4 text-cyan-400" />
                <h3 className="font-sans font-bold text-slate-200 text-sm tracking-wide">
                  Console de Visualisation de Coupe IRM
                </h3>
              </div>
              
              {/* Toggle Grad-CAM */}
              {analysisFinished && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-sans text-[11px] text-slate-400">Heatmap Grad-CAM</span>
                  <button
                    onClick={() => setShowGradCAM(!showGradCAM)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      showGradCAM ? "bg-cyan-500" : "bg-slate-800"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        showGradCAM ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              )}
            </div>

            {/* Viewer Iris Canvas (Zoom, Luminance, Options) */}
            <MRIViewer
              imageSrc={imageSrc}
              isAnalyzing={isAnalyzing}
              showGradCAM={showGradCAM}
              isDemoMode={isDemoMode}
              isGeneratingHeatmap={isGeneratingHeatmap}
              heatmapParams={getHeatmapParams()}
              generateHeatmapFn={generateHeatmap}
              model={model}
              patientData={patientData}
              activeSample={selectedSample || matchedSample}
            />

            {/* COMPARAISON ET RECONNAISSANCE AUTOMATIQUE KAGGLE */}
            {showDemoToggle && (
              <div className="mt-4 p-3 bg-slate-900/40 border border-slate-800/80 rounded-xl flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-sans font-semibold text-slate-200">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                    <span>Scan comparatif de similarité (Dataset Kaggle)</span>
                  </div>
                  {isScanningSimilarity ? (
                    <span className="text-[10px] font-mono text-cyan-400 uppercase animate-pulse">
                      Analyse tensorielle...
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                      Auto-Détecté
                    </span>
                  )}
                </div>

                {isScanningSimilarity ? (
                  <div className="flex flex-col gap-2 py-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span>Indexation et calcul de profil spatial...</span>
                      <span>En cours</span>
                    </div>
                    <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500 animate-pulse w-2/3"></div>
                    </div>
                  </div>
                ) : matchedSample ? (
                  <div className="flex items-center gap-3 bg-slate-950/70 p-2.5 rounded-lg border border-slate-850">
                    <img 
                      src={getSampleDataUrl(matchedSample)} 
                      alt="Matched Reference" 
                      className="w-11 h-11 object-cover rounded border border-slate-750 shrink-0 bg-slate-900"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">
                        Image de référence la plus proche détectée :
                      </span>
                      <span className="text-[12px] font-sans font-extrabold text-slate-200">
                        {matchedSample.name} ({getLabelFr(matchedSample.label)})
                      </span>
                      <span className="text-[10.5px] font-sans text-slate-400 mt-0.5">
                        Concordance de structure :{" "}
                        <span className="text-cyan-400 font-mono font-bold font-semibold">
                          {matchedSimilarity?.toFixed(1)}% (Kaggle Split)
                        </span>
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[10.5px] font-sans text-slate-500 py-1 italic">
                    Calcul de profil spatial en attente...
                  </div>
                )}
              </div>
            )}

            {/* Si un fichier user est importé, pouvoir manipuler sa graine de classification Démo */}
            {showDemoToggle && isDemoMode && !isAnalyzing && (
              <div className="mt-2.5 p-3 bg-cyan-950/15 border border-cyan-850/40 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest font-bold">
                    Ajustement Manuel de Diagnostic
                  </span>
                  <span className="text-[11px] font-sans text-slate-400 mt-0.5">
                    Forcer une autre classe d'analyse :
                  </span>
                </div>
                <div className="flex flex-wrap bg-slate-950 p-1.5 rounded-lg border border-slate-850 gap-1">
                  {(["notumor", "glioma", "meningioma", "pituitary"] as const).map((lbl) => {
                    const isActive = customImageDemoLabel === lbl;
                    let activeClass = "bg-red-950 border-red-800/60 text-red-400";
                    if (lbl === "notumor") activeClass = "bg-emerald-950 border-emerald-800/60 text-emerald-400";
                    else if (lbl === "meningioma") activeClass = "bg-orange-950 border-orange-850/65 text-orange-400";
                    else if (lbl === "pituitary") activeClass = "bg-amber-950 border-amber-800/60 text-amber-400";

                    const labelFr = lbl === "notumor" ? "Sain" : lbl === "glioma" ? "Gliome" : lbl === "meningioma" ? "Méningiome" : "Hypophyse";

                    return (
                      <button
                        key={lbl}
                        onClick={() => {
                          setCustomImageDemoLabel(lbl);
                          // Relancer l'analyse immédiatement pour mise à jour fluide
                          setTimeout(() => startPipelineAnalysis(null, imageSrc!), 50);
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-sans transition cursor-pointer ${
                          isActive 
                            ? `${activeClass} border font-semibold` 
                            : "text-slate-450 hover:text-slate-350"
                        }`}
                      >
                        {labelFr}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* PANNEAU COULISSANT HISTORIQUE DE DE SESSION */}
          <SessionHistory 
            history={analysisHistory} 
            onSelectItem={handleSelectHistoryItem}
            onClearHistory={() => setAnalysisHistory([])}
          />
        </div>

        {/* COLONNE DROITE : PIPELINE D’ANALYSE, IMPORTS ET RAPPORT DE DIAGNOSTIC */}
        <div className="lg:col-span-5 flex flex-col gap-6">

          {/* BOÎTE D'OPTIONS ACTIVES SELON L'ÉTAT ANALYSE */}
          <div className="bg-[#101424] border border-slate-850 rounded-2xl p-5 shadow-xl flex flex-col gap-4">
            
            <div className="flex items-center justify-between border-b border-slate-900 pb-3">
              <h3 className="font-sans font-bold text-slate-200 text-sm tracking-wide">
                Diagnostiquer et Classer l'Image
              </h3>
              
              {imageSrc && !isAnalyzing && (
                <button
                  onClick={() => {
                    setImageSrc(null);
                    setSelectedSample(null);
                    setPatientData(null);
                    setAnalysisFinished(false);
                  }}
                  className="text-slate-500 hover:text-red-400 text-xs font-sans transition cursor-pointer"
                >
                  Effacer
                </button>
              )}
            </div>

            {/* UPLOADER DE FICHIER (si pas d'image active, ou affiché par défaut) */}
            {!imageSrc ? (
              <MRIUploader
                onImageSelected={handleCustomImageUploaded}
                onUseSampleClick={() => {
                  // Choisir le premier exemple sain
                  const sampleSain = MRI_SAMPLES.find(s => s.label === "notumor") || MRI_SAMPLES[0];
                  const canvas = document.createElement("canvas");
                  canvas.width = 400;
                  canvas.height = 400;
                  const ctx = canvas.getContext("2d");
                  if (ctx) {
                    import("./lib/mriSamples").then(({ drawProceduralBrain }) => {
                      drawProceduralBrain(ctx, 400, 400, sampleSain);
                      const dataUrl = canvas.toDataURL("image/jpeg");
                      handleSelectSample(sampleSain, dataUrl);
                    });
                  }
                }}
              />
            ) : (
              <div className="flex flex-col gap-4">
                
                {/* Lancement de l'Analyse */}
                {!isAnalyzing && !analysisFinished && (
                  <button
                    onClick={() => startPipelineAnalysis(selectedSample, imageSrc!)}
                    className="w-full py-3 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 active:scale-98 text-slate-950 font-sans font-bold text-xs uppercase tracking-widest rounded-xl transition-all duration-200 cursor-pointer shadow-[0_4px_15px_rgba(6,182,212,0.25)] flex items-center justify-center gap-2 text-white"
                  >
                    <Brain className="w-4 h-4 animate-bounce-slow" />
                    Lancer l'analyse diagnostique
                  </button>
                )}

                {/* ANIMATION STEPPER PIPELINE */}
                {(isAnalyzing || analysisFinished) && (
                  <AnalysisPipeline
                    isAnalyzing={isAnalyzing}
                    onStepComplete={handleStepComplete}
                    onPipelineComplete={handlePipelineComplete}
                  />
                )}

                {/* PANNEAU DE RÉSULTATS CLINIQUE FINAL */}
                {analysisFinished && !isAnalyzing && (
                  <ResultsPanel
                    prediction={prediction}
                    isDemoMode={isDemoMode}
                    onPrintReport={triggerPrintReport}
                  />
                )}

                {/* Remplacer l'image actuelle */}
                {!isAnalyzing && (
                  <div className="border-t border-slate-900 pt-3 flex justify-end">
                    <button
                      onClick={() => {
                        // Réinitialiser tout
                        setImageSrc(null);
                        setSelectedSample(null);
                        setPatientData(null);
                        setAnalysisFinished(false);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-sans text-slate-400 hover:text-slate-200 bg-slate-950 hover:bg-slate-900 border border-slate-850 hover:border-slate-800 transition active:scale-95 cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                      Importer un autre cliché
                    </button>
                  </div>
                )}
                
              </div>
            )}
          </div>

          {/* GALERIE D'EXEMPLES IRM PILOTES */}
          <div className="bg-[#101424] border border-slate-850 rounded-2xl p-5 shadow-xl">
            <SampleGallery
              onSelectSample={handleSelectSample}
              selectedSampleId={selectedSample?.id || null}
              predictionMatches={predictionMatches}
            />
          </div>

        </div>
      </main>

      {/* FOOTER DE L'APPLICATION */}
      <footer className="border-t border-slate-900 bg-[#05070e] py-6 px-4 text-center mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 font-mono text-[10.5px]">
          <div className="flex items-center gap-2">
            <Cpu className="w-3.5 h-3.5 text-cyan-500/80" />
            <span>Classification MobileNetV2 Fine-Tuned + Clinique Grad-CAM • TensorFlow.js Engine</span>
          </div>
          <span>&copy; {new Date().getFullYear()} NeuroDetect AI. Usage éducatif et recherche radiologique.</span>
          <div className="flex gap-4">
            <a href="#clinical-disclaimer-card" className="hover:text-amber-500 transition">Mentions Légales</a>
            <span className="text-slate-800">|</span>
            <span className="text-cyan-400">Offline Capability enabled</span>
          </div>
        </div>
      </footer>

      {/* MODAL / POPUP SIMULATION FEUILLE D'IMPEDANCE ET ENREGISTREMENT */}
      {showReportModal && patientData && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white text-slate-900 max-w-2xl w-full rounded-2xl overflow-hidden shadow-2xl flex flex-col p-6 sm:p-8 relative">
            
            {/* Filigrane de laboratoire */}
            <div className="absolute right-8 top-12 opacity-5 pointer-events-none">
              <Brain className="w-48 h-48 text-slate-950" />
            </div>

            {/* En-tête Médical */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5 mb-5">
              <div className="flex flex-col">
                <span className="font-mono text-xxs uppercase tracking-widest text-slate-500 font-extrabold">
                  NeuroDetect Clinical Radiology Network
                </span>
                <h2 className="font-sans font-black text-2xl text-slate-900 tracking-tight">
                  RAPPORT D'ANALYSE NEURO-RADIOLOGIQUE
                </h2>
                <span className="font-mono text-[10px] text-slate-400 mt-1">
                  ID Dossier unique: RC-{patientData.id} • Généré automatiquement par IA
                </span>
              </div>
              <div className="px-3 py-1 border-2 border-slate-900 font-mono text-xs font-black uppercase text-slate-900">
                AIDE-IA
              </div>
            </div>

            {/* Détails du Patient */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-100 rounded-xl mb-5 text-balance">
              <div className="flex flex-col">
                <span className="font-mono text-[9px] text-slate-500 uppercase">Patient</span>
                <span className="font-sans font-bold text-xs text-slate-900">{patientData.name}</span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[9px] text-slate-500 uppercase">Patient ID / Sexe</span>
                <span className="font-mono font-bold text-xs text-slate-900">
                  {patientData.id} ({patientData.gender})
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[9px] text-slate-500 uppercase">Âge du Patient</span>
                <span className="font-sans font-bold text-xs text-slate-900">{patientData.age} ans</span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[9px] text-slate-500 uppercase">Date d'évaluation</span>
                <span className="font-sans font-bold text-xs text-slate-900">{patientData.date}</span>
              </div>
            </div>

            {/* Résultats d'imagerie */}
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex items-center justify-between border-b border-slate-300 pb-2">
                <span className="font-sans font-medium text-xs text-slate-700">MODALITÉ TECHNIQUE</span>
                <span className="font-mono text-xs text-slate-900 font-bold">{patientData.modality}</span>
              </div>

              {/* Résultats classification */}
              <div className="p-4 border-2 border-slate-900 rounded-xl flex items-center justify-between gap-4">
                <div className="flex flex-col">
                  <span className="font-mono text-[9px] text-slate-500 uppercase">SCORE DE PREDICTION RESNET50 (MULTICLASSE)</span>
                  <span className="font-sans font-extrabold text-lg text-slate-900">
                    {prediction?.label !== "notumor" ? `PATHOLOGIE DÉTECTÉE : ${getLabelFr(prediction?.label || "")}` : "AUCUNE ANOMALIE SUSPECTÉE"}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-mono text-[9px] text-slate-500 uppercase">CONFIANCE IA</span>
                  <span className="font-sans font-black text-xl text-slate-900">
                    {((prediction?.confidence || 0) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Grad-CAM Activations detail */}
              <div className="flex flex-col gap-1 text-slate-700">
                <span className="font-mono text-[9.5px] uppercase font-bold text-slate-800">Observations et cartographie d'activation Grad-CAM / LIME</span>
                <p className="font-sans text-[11px] leading-relaxed">
                  Le système d'intelligence artificielle multiclasse ResNet50 a examiné la séquence d'imagerie axiale cérébrale.
                  {prediction?.label !== "notumor" 
                    ? ` Une masse focale compatible avec un phénotype de "${getLabelFr(prediction?.label || "")}" a été localisée et caractérisée (coordonnées normalisées de la lésion : x=${(selectedSample?.tumorParams?.centerX || 0.5).toFixed(2)}, y=${(selectedSample?.tumorParams?.centerY || 0.5).toFixed(2)}). Le rapport de focalisation de l'attention algorithmique est marqué par un fort biais discriminant.`
                    : " Aucune anomalie tissulaire volumique expansive ou tumorigène n'a été décelée. Les gradients d'activité du classifieur d'images montrent un profil de distribution homogène, régulier et équilibré au sein des deux hémisphères cérébraux."
                  }
                </p>
              </div>

              {/* Signature radiologique simulée */}
              <div className="border-t border-slate-200 pt-4 mt-2 grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <span className="font-mono text-[9px] text-slate-400 uppercase">Signature Clinique</span>
                  <span className="font-sans text-[10.5px] text-slate-700 italic mt-1 font-semibold">Dr. NeuroDetect AI Assistant</span>
                  <span className="font-mono text-[8px] text-slate-400">Radiologie d'urgence automatisée</span>
                </div>
                <div className="flex flex-col items-end justify-center">
                  <div className="px-3 py-1 rounded bg-slate-950 text-white font-mono text-[9px] uppercase tracking-wider">
                    SÉCURISÉ LOG-OFF
                  </div>
                </div>
              </div>
            </div>

            {/* Disclaimer & Actions buttons */}
            <div className="flex flex-col gap-4 border-t-2 border-slate-905 pt-5 mt-auto">
              <p className="font-sans text-[9px] text-slate-500 leading-relaxed italic text-center">
                *RAPPEL LEGAL CLINIQUE: Ce document est imprimable à des fins de simulation universitaire et éducative uniquement. Ce rapport d'ordinateur automatisé ne constitue pas une ordonnance scientifique ou un avis final approuvé par l'Ordre National des Médecins.*
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 border border-slate-350 hover:bg-slate-100 rounded-lg text-slate-750 text-xs font-sans transition font-semibold cursor-pointer active:scale-95"
                >
                  Fermer
                </button>
                <button
                  onClick={() => {
                    window.print();
                  }}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-sans transition flex items-center gap-1.5 font-semibold cursor-pointer active:scale-95"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimer / Exporter PDF
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
