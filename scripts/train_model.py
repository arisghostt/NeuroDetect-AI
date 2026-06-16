#!/usr/bin/env python3
# -*- coding: utf-8 =*-
"""
Script d'entraînement - Transfer Learning MobileNetV2 pour la détection de tumeurs cérébrales.
Dataset source Kaggle : Brain MRI Images for Brain Tumor Detection (Navoneel Chakrabarty)
Exportation finale en format TensorFlow.js (model.json + shards binaires).

Instructions préliminaires :
1. Configurer vos identifiants Kaggle (~/.kaggle/kaggle.json) ou télécharger manuellement depuis :
   https://www.kaggle.com/datasets/navoneel/brain-mri-images-for-brain-tumor-detection
2. Utiliser la CLI pour extraire le dataset :
   kaggle datasets download -d navoneel/brain-mri-images-for-brain-tumor-detection
   unzip brain-mri-images-for-brain-tumor-detection.zip -d dataset/
3. Installer les dépendances Python requises :
   pip install tensorflow tensorflowjs opencv-python numpy scikit-learn
4. Lancer ce script :
   python scripts/train_model.py
"""

import os
import shutil
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models
from tensorflow.keras.applications import MobileNetV2
import tensorflowjs as tfjs

# Configuration des hyperparamètres
IMG_SIZE = 224
BATCH_SIZE = 16
EPOCHS_STAGE1 = 10  # Entraînement de la tête dense
EPOCHS_STAGE2 = 10  # Fine-tuning des couches supérieures
DATASET_PATH = "dataset/brain_tumor_dataset"  # Contient yes/ et no/
OUTPUT_JS_PATH = "public/model"

def load_and_preprocess_data():
    print("--- [1] CHARGEMENT ET PRÉPARATION DU DATASET ---")
    if not os.path.exists(DATASET_PATH):
        raise FileNotFoundError(
            f"Le dossier du dataset '{DATASET_PATH}' est introuvable. "
            "Veuillez vous référer au README pour télécharger et extraire le dataset Kaggle."
        )

    # Chargement avec division train/validation (80% Train, 20% Val)
    train_ds = tf.keras.utils.image_dataset_from_directory(
        DATASET_PATH,
        validation_split=0.2,
        subset="training",
        seed=123,
        image_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        label_mode="binary"  # yes/no -> 1.0 / 0.0
    )

    val_ds = tf.keras.utils.image_dataset_from_directory(
        DATASET_PATH,
        validation_split=0.2,
        subset="validation",
        seed=123,
        image_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        label_mode="binary"
    )

    # Normalisation [0, 1] intégrée sémantiquement
    normalization_layer = layers.Rescaling(1./255)
    train_ds = train_ds.map(lambda x, y: (normalization_layer(x), y))
    val_ds = val_ds.map(lambda x, y: (normalization_layer(x), y))

    # Optimisation de la lecture disque
    AUTOTUNE = tf.data.AUTOTUNE
    train_ds = train_ds.cache().shuffle(1000).prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.cache().prefetch(buffer_size=AUTOTUNE)

    return train_ds, val_ds

def build_model():
    print("--- [2] ARCHITECTURE : MOBILENETV2 TRANSFER LEARNING ---")
    
    # 1. Pipeline de Data Augmentation
    data_augmentation = models.Sequential([
        layers.RandomRotation(0.04), # +-15 degrés max (0.04 * 2 * pi rad)
        layers.RandomFlip("horizontal"),
        layers.RandomZoom(0.10) # Zoom de +-10%
    ], name="data_augmentation")

    # 2. Base de MobileNetV2 pré-entraînée sur ImageNet
    base_model = MobileNetV2(
        input_shape=(IMG_SIZE, IMG_SIZE, 3),
        include_top=False,
        weights="imagenet"
    )
    base_model.trainable = False  # Geler les couches de base au départ

    # 3. Assemblage du modèle global
    inputs = layers.Input(shape=(IMG_SIZE, IMG_SIZE, 3))
    x = data_augmentation(inputs)
    x = base_model(x, training=False)
    x = layers.GlobalAveragePooling2D()(x)
    x = layers.Dense(128, activation="relu")(x)
    x = layers.Dropout(0.3)(x)
    outputs = layers.Dense(1, activation="sigmoid", name="output_sigmoid")(x)
    
    model = models.Model(inputs, outputs)
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-4),
        loss="binary_crossentropy",
        metrics=["accuracy"]
    )
    
    model.summary()
    return model, base_model

def train_and_fine_tune(model, base_model, train_ds, val_ds):
    print("--- [3] ENTRAÎNEMENT PHASE 1 : CLASSIFICATEUR SUPERIEUR ---")
    history_phase1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=EPOCHS_STAGE1
    )

    print("--- [4] ENTRAÎNEMENT PHASE 2 : FINE-TUNING DES COUCHES PROFONDES ---")
    # Dégeler les couches supérieures de MobileNetV2 pour affinement
    base_model.trainable = True
    # Geler les 100 premières couches pour conserver les filtres de formes génériques
    for layer in base_model.layers[:100]:
        layer.trainable = False

    # Recompiler avec un learning rate très faible pour éviter d'écraser les filtres utiles
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-5),
        loss="binary_crossentropy",
        metrics=["accuracy"]
    )
    
    history_phase2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=EPOCHS_STAGE2
    )
    
    return model

def export_to_tfjs(model):
    print("--- [5] EXPORT ET CONVERSION VERS TENSORFLOW.JS ---")
    temp_dir = "temp_saved_model"
    model.save(temp_dir)
    
    # Nettoyer l'ancien dossier public/model s'il existe
    if os.path.exists(OUTPUT_JS_PATH):
        shutil.rmtree(OUTPUT_JS_PATH)
    os.makedirs(OUTPUT_JS_PATH, exist_ok=True)
    
    print(f"Conversion du SavedModel vers le format web tfjs sous : {OUTPUT_JS_PATH}/")
    tfjs.converters.convert_tf_saved_model(temp_dir, OUTPUT_JS_PATH)
    
    # Nettoyage
    shutil.rmtree(temp_dir)
    print("--- MODÈLE EXPORTÉ AVEC SUCCÈS ! PRÊT POUR L'INFERENCE FRONTEND ---")

if __name__ == "__main__":
    try:
        train_ds, val_ds = load_and_preprocess_data()
        model, base_model = build_model()
        model = train_and_fine_tune(model, base_model, train_ds, val_ds)
        export_to_tfjs(model)
    except Exception as e:
        print(f"\n[ALERT] Une erreur est survenue lors du script d'entraînement : {e}")
        print("Prenez soin de récupérer le dataset clinique yes/no depuis Kaggle pour alimenter le script.")
