import { useEffect, useState, useRef } from "react";
import { CheckCircle2, Loader2, Circle, Terminal } from "lucide-react";

interface Step {
  id: number;
  label: string;
  duration: number; // millisecondes
  details: string;
}

const PIPELINE_STEPS: Step[] = [
  {
    id: 1,
    label: "Prétraitement d'image",
    duration: 500,
    details: "Redimensionnement à 224×224, conversion RVB et normalisation des tenseurs entre [0, 1].",
  },
  {
    id: 2,
    label: "Extraction de caractéristiques",
    duration: 800,
    details: "Passage dans le backbone MobileNetV2 pour capturer les primitives spatiales de l'IRM.",
  },
  {
    id: 3,
    label: "Inférence et Classification",
    duration: 500,
    details: "Classification binaire via la couche dense supérieure sigmoïde finale.",
  },
  {
    id: 4,
    label: "Calcul d'activation Grad-CAM",
    duration: 700,
    details: "Rétropropagation du gradient d'activation vers la dernière couche de convolution.",
  },
  {
    id: 5,
    label: "Compilation du diagnostic",
    duration: 500,
    details: "Génération des scores de confiance de prédiction et du rapport clinique.",
  },
];

const LOG_MESSAGES_BY_STEP: Record<number, string[]> = {
  1: [
    "[PREPROCESS] Lecture de l'image source...",
    "[PREPROCESS] Tenseur de pixels chargé : shape=[X, Y, 3]",
    "[PREPROCESS] Redimensionnement bilinéaire vers [224, 224, 3]",
    "[PREPROCESS] Normalisation tf.browser.fromPixels().toFloat().div(255)",
    "[PREPROCESS] Tenseur de batch construit : shape=[1, 224, 224, 3]",
  ],
  2: [
    "[BACKBONE] Chargement des poids de base imagenet de MobileNetV2...",
    "[BACKBONE] Sous-graphe convolutionnel en lecture seule activé.",
    "[BACKBONE] Passage des activations conv_pw_13_relu...",
    "[BACKBONE] Pooling global moyen : GlobalAveragePooling2D appliqué.",
    "[BACKBONE] Vecteur de caractéristiques de sortie : [1, 1280] extrait avec succès.",
  ],
  3: [
    "[CLASSIFIER] Propagation vers la couche fully-connected : Dense(128, relu)",
    "[CLASSIFIER] Dropout (coeff=0.3) appliqué en phase d'évaluation.",
    "[CLASSIFIER] Couche finale : Dense(1, sigmoid)",
    "[CLASSIFIER] Sortie brute d'inférence récupérée en mémoire active.",
  ],
  4: [
    "[GRAD-CAM] Recherche de la couche d'activation convolutive cible...",
    "[GRAD-CAM] Initialisation du tf.GradientTape() pour calculer le d_loss/d_layer",
    "[GRAD-CAM] Moyenisation spatiale des gradients d'activation (dimension [1280])",
    "[GRAD-CAM] Combinaison linéaire des cartes d'activation",
    "[GRAD-CAM] Redimensionnement bilinéaire de la heatmap et application du colormap Jet (bleu->rouge)",
  ],
  5: [
    "[REPORT] Calcul des marges d'erreur statistique...",
    "[REPORT] Attribution du niveau de risque clinique (Élevé / Modéré / Faible)",
    "[REPORT] Intégration de la clause de non-responsabilité clinique",
    "[REPORT] Diagnostic prêt.",
  ],
};

interface AnalysisPipelineProps {
  isAnalyzing: boolean;
  onStepComplete: (stepId: number) => void;
  onPipelineComplete: () => void;
}

export default function AnalysisPipeline({
  isAnalyzing,
  onStepComplete,
  onPipelineComplete,
}: AnalysisPipelineProps) {
  const [currentStepId, setCurrentStepId] = useState<number>(-1);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [stepProgress, setStepProgress] = useState<number>(0);
  const [logs, setLogs] = useState<string[]>([]);
  
  const logContainerRef = useRef<HTMLDivElement>(null);
  const activeTimerRef = useRef<any>(null);
  const logIntervalRef = useRef<any>(null);
  const progressIntervalRef = useRef<any>(null);

  const clearAllIntervals = () => {
    if (activeTimerRef.current) {
      clearTimeout(activeTimerRef.current);
      activeTimerRef.current = null;
    }
    if (logIntervalRef.current) {
      clearInterval(logIntervalRef.current);
      logIntervalRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  };

  useEffect(() => {
    clearAllIntervals();

    if (!isAnalyzing) {
      setCurrentStepId(-1);
      setCompletedSteps([]);
      setStepProgress(0);
      setLogs(["[READY] En attente du démarrage de l'analyse..."]);
      return;
    }

    // Lancer la séquence
    setCompletedSteps([]);
    setLogs(["[SYSTEM] Initialisation du pipeline de diagnostic NeuroDetect..."]);
    runStep(0);

    return () => {
      clearAllIntervals();
    };
  }, [isAnalyzing]);

  // Scroll automatique vers le bas de la console de logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  const runStep = (stepIdx: number) => {
    if (stepIdx >= PIPELINE_STEPS.length) {
      setCurrentStepId(-1);
      setStepProgress(0);
      onPipelineComplete();
      return;
    }

    const step = PIPELINE_STEPS[stepIdx];
    setCurrentStepId(step.id);
    setStepProgress(0);

    // Nettoyer les intervalles de l'étape précédente s'ils existent
    if (logIntervalRef.current) clearInterval(logIntervalRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);

    // Ajouter les logs de l'étape de manière hachée/progressive
    const stepLogs = LOG_MESSAGES_BY_STEP[step.id] || [];
    let logIdx = 0;
    logIntervalRef.current = setInterval(() => {
      if (logIdx < stepLogs.length) {
        setLogs((prev) => [...prev, stepLogs[logIdx]]);
        logIdx++;
      } else {
        if (logIntervalRef.current) clearInterval(logIntervalRef.current);
      }
    }, step.duration / (stepLogs.length || 1));

    // Faire progresser la barre de chargement de l'étape courante
    const stepsCount = 10;
    let stepCount = 0;
    progressIntervalRef.current = setInterval(() => {
      stepCount++;
      setStepProgress((stepCount / stepsCount) * 100);
      if (stepCount >= stepsCount) {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      }
    }, step.duration / stepsCount);

    // Une fois l'étape finie
    activeTimerRef.current = setTimeout(() => {
      if (logIntervalRef.current) clearInterval(logIntervalRef.current);
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      
      setCompletedSteps((prev) => [...prev, step.id]);
      onStepComplete(step.id);
      
      // Passer à l'étape suivante
      runStep(stepIdx + 1);
    }, step.duration);
  };

  return (
    <div id="analysis-pipeline-panel" className="w-full flex flex-col gap-4">
      {/* Liste des Étapes du Pipeline */}
      <div className="flex flex-col gap-3">
        {PIPELINE_STEPS.map((step) => {
          const isCompleted = completedSteps && typeof completedSteps.includes === "function" ? completedSteps.includes(step.id) : false;
          const isActive = currentStepId === step.id;

          return (
            <div 
              key={step.id} 
              className={`flex flex-col p-3 rounded-xl border transition-all duration-300 ${
                isActive 
                  ? "border-cyan-800/60 bg-cyan-950/10 shadow-[inner_0_0_12px_rgba(6,182,212,0.05)]"
                  : isCompleted
                  ? "border-emerald-900/40 bg-emerald-950/5"
                  : "border-slate-800/40 bg-slate-900/10"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {isCompleted ? (
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
                  ) : isActive ? (
                    <Loader2 className="w-4.5 h-4.5 text-cyan-400 animate-spin shrink-0" />
                  ) : (
                    <Circle className="w-4.5 h-4.5 text-slate-700 shrink-0" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-sans font-semibold tracking-wide ${
                      isActive ? "text-cyan-400" : isCompleted ? "text-slate-300" : "text-slate-500"
                    }`}>
                      Étape {step.id} : {step.label}
                    </span>
                    {isActive && (
                      <span className="text-[10px] font-mono text-cyan-400 animate-pulse">
                        {Math.round(stepProgress)}%
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-sans text-slate-400 mt-1 leading-relaxed">
                    {step.details}
                  </p>
                </div>
              </div>

              {/* Progress Bar of the Active Step */}
              {isActive && (
                <div className="w-full h-1 bg-slate-950 rounded-full mt-3 overflow-hidden">
                  <div 
                    className="h-full bg-cyan-400 rounded-full transition-all duration-75 ease-out shadow-[0_0_6px_#22d3ee]"
                    style={{ width: `${stepProgress}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Monospace Console de Logs Techniques */}
      <div 
        id="console-log-wrapper"
        className="flex flex-col bg-[#050811] border border-slate-800/90 rounded-xl overflow-hidden p-3"
      >
        <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2">
          <div className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-cyan-500" />
            <span className="font-mono text-[10px] text-slate-300 uppercase tracking-wider">
              Console d'inférence en direct
            </span>
          </div>
          <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-500 animate-pulse-slowReady" />
        </div>

        <div 
          ref={logContainerRef}
          id="technical-logs-terminal"
          className="h-[120px] overflow-y-auto flex flex-col gap-1.5 font-mono text-[10px] text-slate-450 leading-relaxed scrollbar-thin scrollbar-thumb-slate-800"
        >
          {logs.map((log, idx) => {
            if (!log) return null;
            const isError = typeof log === "string" && log.includes("[ERROR]");
            const isSuccess = typeof log === "string" && (log.includes("[REPORT]") || log.includes("[SUCCESS]") || log.includes("Diagnostic prêt"));
            const isSystem = typeof log === "string" && log.includes("[SYSTEM]");
            let textColor = "text-slate-400";
            if (isError) textColor = "text-red-400";
            else if (isSuccess) textColor = "text-emerald-400 font-medium";
            else if (isSystem) textColor = "text-cyan-400";

            return (
              <div key={idx} className={`${textColor} break-all px-1`}>
                {log}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
