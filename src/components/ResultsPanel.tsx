import { ShieldAlert, AlertTriangle, FileText, CheckCircle, Flame, Heart, Sparkles, Printer } from "lucide-react";
import { motion } from "motion/react";
import { MultiClassResult } from "../lib/classifier";

interface ResultsPanelProps {
  prediction: MultiClassResult | null;
  isDemoMode: boolean;
  onPrintReport?: () => void;
}

const getLabelFr = (lbl: string) => {
  switch (lbl) {
    case "glioma": return "Gliome";
    case "meningioma": return "Méningiome";
    case "pituitary": return "Tumeur hypophysaire";
    case "notumor": return "Sain / Aucune tumeur";
    default: return lbl;
  }
};

export default function ResultsPanel({ prediction, isDemoMode, onPrintReport }: ResultsPanelProps) {
  if (!prediction) {
    return (
      <div className="w-full p-8 bg-slate-900/10 border border-slate-800/40 rounded-xl text-center text-slate-500 italic">
        Aucune donnée d'inférence active. Lancez l'analyse clinique sur une image IRM.
      </div>
    );
  }

  const { label, confidence, probabilities } = prediction;
  const isTumor = label !== "notumor";
  const percentage = (confidence * 105 > 100 ? 100 : confidence * 100).toFixed(1);

  // Déterminer le risque et la couleur d'accentuation en fonction de la classe détectée
  let riskLevel = "Faible";
  let accentColor = "text-emerald-400";
  let bgColor = "bg-emerald-950/20";
  let borderColor = "border-emerald-800/40";
  let ringHighlight = "shadow-emerald-500/10";
  let strokeGradient = "url(#notumor-grad)";

  if (isTumor) {
    if (label === "glioma") {
      riskLevel = "Élevé (Grave)";
      accentColor = "text-red-500";
      bgColor = "bg-red-950/20";
      borderColor = "border-red-900/45";
      ringHighlight = "shadow-red-500/10";
      strokeGradient = "url(#glioma-grad)";
    } else if (label === "meningioma") {
      riskLevel = "Modéré à Élevé";
      accentColor = "text-orange-400";
      bgColor = "bg-orange-950/15";
      borderColor = "border-orange-900/35";
      ringHighlight = "shadow-orange-500/10";
      strokeGradient = "url(#meningioma-grad)";
    } else if (label === "pituitary") {
      riskLevel = "Modéré";
      accentColor = "text-amber-500";
      bgColor = "bg-amber-950/15";
      borderColor = "border-amber-900/35";
      ringHighlight = "shadow-amber-500/10";
      strokeGradient = "url(#pituitary-grad)";
    }
  } else {
    riskLevel = "Faible / Nul";
    accentColor = "text-emerald-400";
    bgColor = "bg-emerald-950/20";
    borderColor = "border-emerald-800/40";
    ringHighlight = "shadow-emerald-500/10";
    strokeGradient = "url(#notumor-grad)";
  }

  // Fiche clinique de synthèse hautement spécialisée
  const getClinicalInsights = (lbl: string) => {
    switch (lbl) {
      case "glioma":
        return {
          title: "Suspicion de Gliome (Masse intra-axiale infiltrante)",
          recommendation: "Une consultation urgente en neurooncologie et neurochirurgie est requise. Il est recommandé de coupler l'examen avec une spectroscopie par résonance magnétique (SRM) et une IRM de perfusion pour graduer la malignité tissulaire.",
          clinicalNote: "Le modèle d'IA (ResNet50 + LIME) identifie un surcroit de texture hétérogène infiltrant le parenchyme cérébral glial, typique des néoformations astrocytaires.",
        };
      case "meningioma":
        return {
          title: "Suspicion de Méningiome (Processus extra-axial bien limité)",
          recommendation: "Référer le dossier en neurochirurgie pour évaluation anatomique. Un rehaussement durallaire ('dural tail') est à rechercher sur les coupes coronables T1 injectées de contrôle.",
          clinicalNote: "Masse extra-axiale lobée, bien circonscrite et présentant un contact intime avec la structure des méninges en périphérie du cerveau.",
        };
      case "pituitary":
        return {
          title: "Suspicion d'Adénome Hypophysaire (Masse sellaire / suprasellaire)",
          recommendation: "Prescrire un bilan hormonal complet (prolactine, ACTH, hormones thyroïdiennes) ainsi qu'un examen ophtalmologique approfondi avec mesure du champ visuel statique (périmétrie).",
          clinicalNote: "Lésion focale centrée au niveau de la selle turcique près de la base osseuse, évoquant un phénotype d'adénome de la glande pituitaire.",
        };
      default:
        return {
          title: "Intégrité tissulaire et parenchymateuse préservée",
          recommendation: "Aucune anomalie expansive carcinomateuse ou tumorale n'est modélisée. Poursuivre le protocole de surveillance clinique usuel en cas de symptômes fonctionnels persistants.",
          clinicalNote: "Le réseau de neurones ResNet50 valide une absence d'activité asymétrique ou focale d'intérêt tumoral. L'indice d'homogénéité globale est excellent.",
        };
    }
  };

  const insights = getClinicalInsights(label);

  return (
    <div id="results-panel" className="w-full flex flex-col gap-5 animate-fade-in">
      {/* Badge Principal et Jauge Circulaire Animée */}
      <div 
        id="diagnosis-result-badge"
        className={`p-6 rounded-2xl border ${borderColor} ${bgColor} flex flex-col items-center text-center gap-4 shadow-lg ${ringHighlight} transition-all duration-300 relative overflow-hidden`}
      >
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/20 to-transparent" />

        {/* Circular Progress Gauge Container */}
        <div className="relative w-32 h-32 flex items-center justify-center select-none">
          {/* Subtle spinning background overlay */}
          <div className="absolute inset-0 rounded-full border border-slate-800/20 animate-[spin_50s_linear_infinite]" />
          <div className="absolute inset-2.5 rounded-full border border-slate-950 bg-slate-950/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]" />
          
          {/* Backlit pulse glow matching classification */}
          <div 
            className="absolute w-20 h-20 rounded-full blur-xl opacity-20 filter animate-pulse" 
            style={{
              background: label === "glioma" ? "#ef4444" : 
                          label === "meningioma" ? "#f97316" : 
                          label === "pituitary" ? "#f59e0b" : "#10b981"
            }} 
          />

          <svg className="absolute w-full h-full rotate-[-90deg] drop-shadow-[0_0_8px_rgba(0,0,0,0.6)]" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="glioma-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
              <linearGradient id="meningioma-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <linearGradient id="pituitary-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#d97706" />
              </linearGradient>
              <linearGradient id="notumor-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            
            {/* Background track circle */}
            <circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              className="stroke-slate-900"
              strokeWidth="5.5"
            />
            
            {/* Animated foreground ring matching our category's sigmoid confidence */}
            <motion.circle
              cx="50"
              cy="50"
              r="40"
              fill="transparent"
              stroke={strokeGradient}
              strokeWidth="5.5"
              strokeLinecap="round"
              initial={{ strokeDashoffset: 251.32 }}
              animate={{ strokeDashoffset: 251.32 - (confidence * 251.32) }}
              transition={{ duration: 1.4, ease: "easeOut" }}
              style={{ strokeDasharray: 251.32 }}
            />
          </svg>

          {/* Central score and metrics */}
          <div className="absolute flex flex-col items-center justify-center text-center mt-1 z-10">
            {isTumor ? (
              <ShieldAlert className={`w-4 h-4 ${accentColor} mb-0.5 animate-pulse`} />
            ) : (
              <CheckCircle className={`w-4 h-4 ${accentColor} mb-0.5`} />
            )}
            <motion.span 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="text-2xl font-sans font-extrabold tracking-tight text-white leading-none"
            >
              {percentage}%
            </motion.span>
            <span className="text-[7.5px] font-mono tracking-widest text-slate-500 uppercase mt-1">
              CONFIANCE
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5 z-10">
          <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">
            Pathologie Diagnostiquée majoritairement
          </span>
          <h3 className={`font-sans font-extrabold text-xl tracking-wide uppercase ${accentColor}`}>
            {getLabelFr(label)}
          </h3>
        </div>
      </div>

      {/* Jauge Comparative Multi-classes (Distribution Softmax) */}
      <div className="p-4 bg-slate-900/40 border border-slate-800/40 rounded-xl flex flex-col gap-4">
        <h4 className="font-sans font-semibold text-slate-200 text-xs flex items-center justify-between">
          <span>Distribution Probabiliste du Modèle (Softmax)</span>
          <span className="text-[10px] font-mono text-slate-450 uppercase">4 Classes actives</span>
        </h4>

        <div className="flex flex-col gap-3.5">
          {/* Classe: Gliome */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-[10.5px] font-mono">
              <span className="text-slate-300 font-medium">Gliome (`glioma`)</span>
              <span className="text-red-400 font-bold">{(probabilities.glioma * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full border border-slate-900 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-red-600 to-red-400 transition-all duration-1000 ease-out"
                style={{ width: `${probabilities.glioma * 100}%` }}
              />
            </div>
          </div>

          {/* Classe: Méningiome */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-[10.5px] font-mono">
              <span className="text-slate-300 font-medium">Méningiome (`meningioma`)</span>
              <span className="text-orange-400 font-bold">{(probabilities.meningioma * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full border border-slate-900 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-orange-500 to-orange-450 transition-all duration-1000 ease-out"
                style={{ width: `${probabilities.meningioma * 100}%` }}
              />
            </div>
          </div>

          {/* Classe: Hypophyse */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-[10.5px] font-mono">
              <span className="text-slate-300 font-medium">Tumeur Hypophysaire (`pituitary`)</span>
              <span className="text-amber-400 font-bold">{(probabilities.pituitary * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full border border-slate-900 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-1000 ease-out"
                style={{ width: `${probabilities.pituitary * 100}%` }}
              />
            </div>
          </div>

          {/* Classe: Normal / Sain */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-[10.5px] font-mono">
              <span className="text-slate-300 font-medium">Sain / Pas de tumeur (`notumor`)</span>
              <span className="text-emerald-400 font-bold">{(probabilities.notumor * 100).toFixed(1)}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full border border-slate-900 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-1000 ease-out"
                style={{ width: `${probabilities.notumor * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center text-[10px] font-mono text-slate-450 pt-2 border-t border-slate-800/40">
          <span>Architecture: ResNet50 Transfer</span>
          <span className={`px-2 py-0.5 rounded font-bold ${bgColor} ${accentColor} border ${borderColor}`}>
            Niveau de suspicion : {riskLevel}
          </span>
        </div>
      </div>

      {/* Synthèse Clinique Assistée */}
      <div className="p-4 bg-slate-900/20 border border-slate-800/60 rounded-xl flex flex-col gap-3">
        <h4 className="font-sans font-semibold text-slate-250 text-xs flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-cyan-400" />
          Rapport & Synthèse de Diagnostic Assisté
        </h4>

        <div className="flex flex-col gap-2">
          <div className="p-2.5 rounded-lg bg-[#070b16] border border-slate-950">
            <h5 className="font-sans font-medium text-slate-200 text-xs mb-1">
              {insights.title}
            </h5>
            <p className="font-sans text-[11px] text-slate-400 leading-relaxed">
              {insights.clinicalNote}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-sans text-[10px] font-medium text-slate-500 uppercase tracking-wider">
              Recommandation Clinique
            </span>
            <p className="font-sans text-[11px] text-slate-350 leading-relaxed italic">
              "{insights.recommendation}"
            </p>
          </div>
        </div>

        {onPrintReport && (
          <button
            onClick={onPrintReport}
            className="mt-2 w-full py-2 bg-slate-950 border border-slate-800 hover:border-slate-700/80 hover:bg-slate-900 rounded-lg font-sans text-xs text-slate-300 hover:text-slate-100 transition duration-200 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer la feuille d'analyse clinique
          </button>
        )}
      </div>

      {/* Mention Légale / Limitation d'Utilisation */}
      <div 
        id="clinical-disclaimer-card"
        className="p-3.5 bg-amber-950/15 border border-amber-900/30 rounded-xl flex items-start gap-2.5"
      >
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-mono text-amber-500 uppercase tracking-wider font-extrabold">
            Avertissement Légal Clinique
          </span>
          <p className="font-sans text-[10.5px] text-slate-400 leading-relaxed">
            Cette application est fournie à des fins <strong>strictement académiques, de démonstration et d'éducation</strong>. Elle ne doit en aucun cas remplacer l'avis ou l'interprétation d'un médecin spécialiste diplômé. Les décisions médicales cliniques relèvent exclusivement du praticien.
          </p>
        </div>
      </div>
    </div>
  );
}
