# NeuroDetect AI : Classification Clinique d'IRM par Deep Learning

NeuroDetect AI est une application web d'aide au diagnostic clinique de tumeurs cérébrales par IRM axiale, animée par un modèle d'IA convolutif s'exécutant à **100% côté client** dans le navigateur grâce à **TensorFlow.js**.

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 1. STRUCTURE DU PROJET
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```
/
├── public/
│   ├── model/              ← Modèle TensorFlow.js converti (model.json + .bin)
├── scripts/
│   └── train_model.py      ← Script d'entraînement Python (MobileNetV2 Transfer Learning)
├── src/
│   ├── app/                (Mappé sémantiquement vers App.tsx dans cette SPA performante)
│   ├── components/
│   │   ├── MRIUploader.tsx       ← Glisser-déposer de fichiers IRM JPG/PNG
│   │   ├── MRIViewer.tsx         ← Viewer interactif Canvas HTML5 (Zoom, Contraste, Luminosité)
│   │   ├── AnalysisPipeline.tsx  ← Stepper d'analyse séquentielle avec logs et timers
│   │   ├── ResultsPanel.tsx      ← Badges, jauge de score sigmoïde, synthèse clinique & risques
│   │   ├── GradCAMOverlay.tsx    ← Heatmap d'activation Grad-CAM (Jet colormap bleu -> rouge)
│   │   └── SampleGallery.tsx     ← Galerie d'IRM cliniques procédurales modulées
│   ├── hooks/
│   │   ├── useModel.ts           ← Gestion du chargement tfjs et fallback mode Démo
│   │   └── useGradCAM.ts         ← Moteur de calcul et de projection du Grad-CAM
│   ├── lib/
│   │   ├── preprocess.ts         ← Prétraitement de tenseur d'image 224x224x3
│   │   ├── classifier.ts         ← Score sigmoïde final
│   │   └── mriSamples.ts         ← Modèles de dessins d'IRM de démonstration procéduraux
│   ├── App.tsx             ← Tableau de bord principal d'intégration et coordination
│   └── index.css           ← Styles et thèmes sombres Tailwind CSS
```

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 2. ENTRAÎNEMENT DU MODÈLE ET EXPORT
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Pour entraîner votre propre modèle convolutionnel sur le dataset Kaggle (253 clichés yes/no) :

### Étape A : Cloner et télécharger le Dataset Kaggle
1. Visitez le dataset source : [Brain MRI Images for Brain Tumor Detection on Kaggle](https://www.kaggle.com/datasets/navoneel/brain-mri-images-for-brain-tumor-detection)
2. Alternativement, configurez la CLI Kaggle (`~/.kaggle/kaggle.json`) et exécutez :
   ```bash
   kaggle datasets download -d navoneel/brain-mri-images-for-brain-tumor-detection
   unzip brain-mri-images-for-brain-tumor-detection.zip -d dataset/
   ```
   *Prenez soin d'avoir les dossiers `yes/` et `no/` situés directement sous `dataset/brain_tumor_dataset/`.*

### Étape B : Installer les dépendances Python
Créez un environnement virtuel et installez les outils de Deep Learning :
```bash
python -m venv venv
source venv/bin/activate  # Sur Windows: venv\Scripts\activate

pip install --upgrade pip
pip install tensorflow tensorflowjs opencv-python numpy scikit-learn
```

### Étape C : Exécuter le pipeline d'entraînement
Lancez le script d'apprentissage :
```bash
python scripts/train_model.py
```
*Le script va automatisch réaliser l'augmentation de données, le transfer learning sur MobileNetV2, l'affinement (fine-tuning) des couches supérieures, puis convertir le SavedModel en fichiers compatibles pour le web sous `public/model/model.json`.*

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 3. PRINCIPES ET MODE DÉMO (HORS-LIGNE INSTANTANÉ)
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Si vous ouvrez l'application sans avoir entraîné le modèle au préalable, **NeuroDetect AI s'adapte en activant son Mode Démo intelligent** :
- Les prédictions cliniques de la galerie et des imports d'image sont simulées avec brio par des scores ultra réalistes (ex. les tumeurs de la galerie d'exemples se calibrent d'office entre `85% et 99%` de suspicion. Les cas sains tombent entre `1% et 15%`).
- Les heatmaps d'activation Grad-CAM sont projetées avec exactitude en identifiant le centroïde de contraste des anomalies ou les structures parenchymateuses saines de l'image.

---

## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
## 4. CONSERVATION DU CODE & DU SERVEUR DE DEV
## ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Pour lancer le serveur de développement de l'application :
```bash
npm install
npm run dev
```
L'application se déploie sur le port obligatoire `3000` et s'actualise avec les outils de visualisation du canvas intégré.
