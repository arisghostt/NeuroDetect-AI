import React, { useState, useRef } from "react";
import { Upload, FileWarning, Eye } from "lucide-react";

interface MRIUploaderProps {
  onImageSelected: (file: File, objectUrl: string) => void;
  onUseSampleClick: () => void;
}

export default function MRIUploader({ onImageSelected, onUseSampleClick }: MRIUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setError(null);
    // Validation du format
    if (!file.type.startsWith("image/")) {
      setError("Format invalide. Veuillez sélectionner une image (JPEG ou PNG).");
      return;
    }

    // Validation de la taille (10 Mo)
    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setError("Fichier trop volumineux. La taille maximale est de 10 Mo.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    onImageSelected(file, objectUrl);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        id="mri-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`group relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 min-h-[220px] ${
          isDragActive
            ? "border-cyan-500 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.15)]"
            : "border-slate-800 bg-slate-900/40 hover:border-slate-700 hover:bg-slate-900/60"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          id="mri-file-input"
          className="hidden"
          accept="image/jpeg,image/png,image/jpg"
          onChange={handleChange}
        />

        <div className="p-4 rounded-full bg-slate-950 border border-slate-800 text-cyan-400 group-hover:text-cyan-300 transition-colors duration-200 mb-4 shadow-inner">
          <Upload className="w-8 h-8 animate-pulse" />
        </div>

        <h3 className="font-sans font-medium text-slate-100 text-base mb-1">
          Glissez-déposez votre IRM cérébrale ici
        </h3>
        <p className="font-sans text-xs text-slate-400 max-w-sm mb-4 leading-relaxed">
          Prend en charge les formats <span className="text-cyan-400">JPEG, JPG et PNG</span> jusqu'à 10 Mo.
        </p>

        <div className="flex gap-3 justify-center items-center">
          <button
            type="button"
            id="browse-files-button"
            className="px-4 py-2 text-xs font-sans font-medium rounded-lg text-slate-200 bg-slate-950 border border-slate-800 hover:bg-slate-900 hover:border-slate-700 transition-all active:scale-95 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onButtonClick();
            }}
          >
            Parcourir les fichiers
          </button>
          
          <button
            type="button"
            id="select-sample-btn"
            className="px-4 py-2 text-xs font-sans font-medium rounded-lg text-cyan-400 bg-cyan-950/30 border border-cyan-800/40 hover:bg-cyan-950/50 hover:border-cyan-700/50 transition-all active:scale-95 flex items-center gap-1 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onUseSampleClick();
            }}
          >
            <Eye className="w-3.5 h-3.5" />
            Essayer un exemple
          </button>
        </div>
      </div>

      {error && (
        <div 
          id="uploader-error-banner"
          className="mt-3 p-3 bg-red-950/20 border border-red-900/40 rounded-xl flex items-center gap-2 text-red-400 text-xs font-sans"
        >
          <FileWarning className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
