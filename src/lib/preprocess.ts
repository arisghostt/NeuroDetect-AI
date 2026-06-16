import * as tf from "@tensorflow/tfjs";

/**
 * Prétraite une image HTML (ou canvas) pour la passer au modèle MobileNetV2.
 * Redimensionne en 224x224x3 et normalise les pixels dans [0, 1].
 */
export function preprocessImage(
  imageElement: HTMLImageElement | HTMLCanvasElement
): tf.Tensor4D {
  return tf.tidy(() => {
    // 1. Convertir l'image en tenseur de pixels (H, W, 3)
    const pixels = tf.browser.fromPixels(imageElement, 3);
    
    // 2. Redimensionner à 224x224
    const resized = tf.image.resizeBilinear(pixels, [224, 224]);
    
    // 3. Normaliser les pixels entre [0, 1] ( division par 255 )
    const normalized = resized.toFloat().div(255.0);
    
    // 4. Ajouter la dimension du batch [1, 224, 224, 3]
    const batched = normalized.expandDims(0) as tf.Tensor4D;
    
    return batched;
  });
}
