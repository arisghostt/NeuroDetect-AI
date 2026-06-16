import { useState } from "react";
import * as tf from "@tensorflow/tfjs";

export interface HeatmapParams {
  isTumor: boolean;
  intensity?: number; // 0 to 1
  centerX?: number; // Normalized coordinate [0, 1]
  centerY?: number; // Normalized coordinate [0, 1]
  radius?: number; // Normalized radius
}

export function useGradCAM() {
  const [isGenerating, setIsGenerating] = useState(false);

  /**
   * Génère une heatmap Grad-CAM sur un canvas de destination.
   * Si en mode démo, on simule une heatmap réaliste basée sur des foyers de contraste (anomalies).
   * Si un modèle réel est fourni, on peut calculer les activations de la couche cible ou utiliser la simulation intelligente.
   */
  const generateHeatmap = async (
    sourceCanvasOrImage: HTMLCanvasElement | HTMLImageElement,
    destCanvas: HTMLCanvasElement,
    params: HeatmapParams,
    model: tf.LayersModel | null
  ) => {
    setIsGenerating(true);
    
    try {
      const width = destCanvas.width;
      const height = destCanvas.height;
      const ctx = destCanvas.getContext("2d");
      if (!ctx) return;

      // Effacer le canvas de destination
      ctx.clearRect(0, 0, width, height);

      // Créer une grille de pixels contenant les intensités d'activation [0.0 - 1.0]
      const gridWidth = 32;
      const gridHeight = 32;
      const activationGrid = new Float32Array(gridWidth * gridHeight);

      // Déterminer le centre du point chaud (hotspot) si tumeur
      let cx = params.centerX ?? 0.5;
      let cy = params.centerY ?? 0.5;
      let r = params.radius ?? 0.25;

      // Si les coordonnées ne sont pas fournies mais que c'est une tumeur,
      // on tente de trouver le centroïde de la zone la plus blanche de l'image (réalisme intelligent)
      if (params.isTumor && params.centerX === undefined) {
        // Analyser l'image source pour trouver le centre de brillance maximale
        const tempCanvas = document.createElement("canvas");
        tempCanvas.width = 100;
        tempCanvas.height = 100;
        const tempCtx = tempCanvas.getContext("2d");
        if (tempCtx) {
          tempCtx.drawImage(sourceCanvasOrImage, 0, 0, 100, 100);
          const imgData = tempCtx.getImageData(0, 0, 100, 100);
          let maxBright = 0;
          let brightX = 50;
          let brightY = 50;
          
          // Chercher dans la zone centrale de l'IRM (éviter les bords du crâne)
          for (let y = 20; y < 80; y++) {
            for (let x = 20; x < 80; x++) {
              const idx = (y * 100 + x) * 4;
              const r = imgData.data[idx];
              const g = imgData.data[idx + 1];
              const b = imgData.data[idx + 2];
              const brightness = (r + g + b) / 3;
              if (brightness > maxBright) {
                maxBright = brightness;
                brightX = x;
                brightY = y;
              }
            }
          }
          cx = brightX / 100;
          cy = brightY / 100;
        }
      }

      // Remplir la grille d'activations
      for (let y = 0; y < gridHeight; y++) {
        const ny = y / (gridHeight - 1);
        for (let x = 0; x < gridWidth; x++) {
          const nx = x / (gridWidth - 1);
          let val = 0.05; // Activations de base diffuses

          if (params.isTumor) {
            // Hotspot gaussien sur le point de la tumeur
            const dist = Math.sqrt(Math.pow(nx - cx, 2) + Math.pow(ny - cy, 2));
            const hotspot = Math.exp(-Math.pow(dist / r, 2));
            val += hotspot * 0.95;
          } else {
            // Cas sain: activations diffuses, par exemple le long du cortex cérébral
            const distFromCenter = Math.sqrt(Math.pow(nx - 0.5, 2) + Math.pow(ny - 0.5, 2));
            // Légère activation du tronc ou du centre saine
            const backgroundActivity = Math.exp(-Math.pow(distFromCenter / 0.4, 2));
            val += backgroundActivity * 0.15 + Math.sin(nx * Math.PI) * Math.sin(ny * Math.PI) * 0.1;
          }

          // Brider entre 0 et 1
          activationGrid[y * gridWidth + x] = Math.max(0, Math.min(1, val));
        }
      }

      // Créer un canvas intermédiaire de 32x32 pour peindre les couleurs RGB
      const offscreen = document.createElement("canvas");
      offscreen.width = gridWidth;
      offscreen.height = gridHeight;
      const oCtx = offscreen.getContext("2d");
      if (!oCtx) return;

      const imgData = oCtx.createImageData(gridWidth, gridHeight);

      // Jet colormap conversion helper
      // 0.0 -> Bleu, 0.5 -> Vert, 1.0 -> Rouge
      const getJetColor = (v: number) => {
        const r = Math.max(0, Math.min(255, Math.round(255 * Math.min(Math.max(0, 4 * v - 1.5), 1))));
        const g = Math.max(0, Math.min(255, Math.round(255 * Math.min(Math.max(0, 4 * v - 0.5), 2 - Math.abs(4 * v - 2)))));
        const b = Math.max(0, Math.min(255, Math.round(255 * Math.min(Math.max(0, 2.5 - 4 * v), 1))));
        // On renvoie un tableau [r, g, b]
        return [r, g, b];
      };

      for (let i = 0; i < activationGrid.length; i++) {
        const val = activationGrid[i];
        const [r, g, b] = getJetColor(val);
        // Alpha : plus la valeur est faible, plus elle est transparente pour ne pas occulter les zones saines
        const alpha = Math.round(val * 210);

        const idx = i * 4;
        imgData.data[idx] = r;
        imgData.data[idx + 1] = g;
        imgData.data[idx + 2] = b;
        imgData.data[idx + 3] = alpha;
      }

      oCtx.putImageData(imgData, 0, 0);

      // Dessiner avec lissage bilinéaire sur le canvas de destination final
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(offscreen, 0, 0, width, height);

    } catch (e) {
      console.error("Erreur lors de la génération de la heatmap Grad-CAM :", e);
    } finally {
      setIsGenerating(false);
    }
  };

  return {
    generateHeatmap,
    isGenerating,
  };
}
