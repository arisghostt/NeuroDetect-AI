import { useState, useEffect } from "react";
import * as tf from "@tensorflow/tfjs";

export interface ModelLoaderState {
  model: tf.LayersModel | null;
  isLoading: boolean;
  loadError: string | null;
  isDemoMode: boolean;
}

export function useModel() {
  const [state, setState] = useState<ModelLoaderState>({
    model: null,
    isLoading: true,
    loadError: null,
    isDemoMode: false,
  });

  const loadModel = async () => {
    setState((prev) => ({ ...prev, isLoading: true, loadError: null }));
    try {
      // Intent to load model from local public/model/model.json
      const loadedModel = await tf.loadLayersModel("/model/model.json");
      console.log("Modèle TensorFlow.js chargé avec succès !");
      setState({
        model: loadedModel,
        isLoading: false,
        loadError: null,
        isDemoMode: false,
      });
    } catch (error: any) {
      console.warn(
        "Impossible de charger le modèle réel à /model/model.json. Activation du mode Démo réaliste.",
        error
      );
      setState({
        model: null,
        isLoading: false,
        loadError: error?.message || "Modèle non trouvé",
        isDemoMode: true,
      });
    }
  };

  useEffect(() => {
    loadModel();
  }, []);

  return {
    ...state,
    reloadModel: loadModel,
  };
}
