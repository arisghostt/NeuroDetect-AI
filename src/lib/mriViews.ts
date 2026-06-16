import { MRISample } from "./mriSamples";

/**
 * Renders a highly detailed coronal brain MRI slice.
 * Coronal plane is looking at the head from the front: left-right symmetry, eyes-level, ears on the sides.
 */
export function drawProceduralCoronal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sample: MRISample
) {
  // Deep black background
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height * 0.44;
  const rx = width * 0.35;
  const ry = height * 0.38;

  // 1. Skull and jawbone outline
  ctx.strokeStyle = "#272a36";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  // Dome of skull
  ctx.arc(cx, cy, rx, Math.PI, 0, false);
  // Cheekbones and jaw tapering downwards
  ctx.quadraticCurveTo(cx + rx, cy + ry * 0.7, cx + rx * 0.7, cy + ry);
  ctx.lineTo(cx - rx * 0.7, cy + ry);
  ctx.quadraticCurveTo(cx - rx, cy + ry * 0.7, cx - rx, cy);
  ctx.stroke();

  // Internal CSF space
  ctx.strokeStyle = "#080b11";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, rx - 3, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + rx - 3, cy + ry * 0.7 - 2, cx + rx * 0.7 - 2, cy + ry - 3);
  ctx.lineTo(cx - rx * 0.7 + 2, cy + ry - 3);
  ctx.quadraticCurveTo(cx - rx + 3, cy + ry * 0.7 - 2, cx - rx + 3, cy);
  ctx.stroke();

  // Internal skull line
  ctx.strokeStyle = "#4e546c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, rx - 4, Math.PI, 0, false);
  ctx.quadraticCurveTo(cx + rx - 4, cy + ry * 0.7 - 3, cx + rx * 0.7 - 3, cy + ry - 4);
  ctx.lineTo(cx - rx * 0.7 + 3, cy + ry - 4);
  ctx.quadraticCurveTo(cx - rx + 4, cy + ry * 0.7 - 3, cx - rx + 4, cy);
  ctx.stroke();

  // 2. Parenchyme Brain Tissue
  ctx.save();
  const clipPath = new Path2D();
  clipPath.arc(cx, cy, rx - 8, Math.PI, 0, false);
  clipPath.quadraticCurveTo(cx + rx - 8, cy + ry * 0.7 - 6, cx + rx * 0.7 - 6, cy + ry - 8);
  clipPath.lineTo(cx - rx * 0.7 + 6, cy + ry - 8);
  clipPath.quadraticCurveTo(cx - rx + 8, cy + ry * 0.7 - 6, cx - rx + 8, cy);
  ctx.closePath();
  ctx.clip(clipPath);

  // Background Brain Matter
  ctx.fillStyle = "#141824";
  ctx.fillRect(0, 0, width, height);

  // Symmetrical Left & Right hemispheres
  const drawCoronalLobe = (lx: number, ly: number, lrx: number, lry: number, brightness: number) => {
    const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, lrx);
    grad.addColorStop(0, `rgba(${brightness + 35}, ${brightness + 35}, ${brightness + 45}, 0.8)`);
    grad.addColorStop(0.5, `rgba(${brightness}, ${brightness}, ${brightness + 10}, 0.6)`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lrx, lry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Grey matter lobes
  // Upper parietal lobes
  drawCoronalLobe(cx - width * 0.12, cy - height * 0.08, width * 0.16, height * 0.18, 38);
  drawCoronalLobe(cx + width * 0.12, cy - height * 0.08, width * 0.16, height * 0.18, 38);
  
  // Temporal/Middle lobes
  drawCoronalLobe(cx - width * 0.15, cy + height * 0.10, width * 0.15, height * 0.15, 42);
  drawCoronalLobe(cx + width * 0.15, cy + height * 0.10, width * 0.15, height * 0.15, 42);

  // Cerebellum (Lower lobes)
  drawCoronalLobe(cx - width * 0.10, cy + height * 0.24, width * 0.11, height * 0.10, 30);
  drawCoronalLobe(cx + width * 0.10, cy + height * 0.24, width * 0.11, height * 0.10, 30);

  // Midline fissure (scissure interhémisphérique sagittale)
  ctx.strokeStyle = "#0d111a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - ry);
  ctx.lineTo(cx, cy + ry);
  ctx.stroke();

  // 3. Central Ventricles (Butterfly horns pointing outwards and downwards)
  ctx.fillStyle = "#030509";
  ctx.strokeStyle = "#252e3e";
  ctx.lineWidth = 1;

  // Left Ventricle Coronal
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy + 5);
  ctx.bezierCurveTo(cx - width * 0.06, cy - height * 0.04, cx - width * 0.08, cy + height * 0.08, cx - 3, cy + height * 0.05);
  ctx.bezierCurveTo(cx - width * 0.02, cy + height * 0.03, cx - 2, cy + 20, cx - 2, cy + 5);
  ctx.fill();
  ctx.stroke();

  // Right Ventricle Coronal
  ctx.beginPath();
  ctx.moveTo(cx + 2, cy + 5);
  ctx.bezierCurveTo(cx + width * 0.06, cy - height * 0.04, cx + width * 0.08, cy + height * 0.08, cx + 3, cy + height * 0.05);
  ctx.bezierCurveTo(cx + width * 0.02, cy + height * 0.03, cx + 2, cy + 20, cx + 2, cy + 5);
  ctx.fill();
  ctx.stroke();

  // Brain Stem (Tronc Cérébral - central bottom structure)
  const stemGrad = ctx.createLinearGradient(cx - 25, cy + 40, cx + 25, cy + 180);
  stemGrad.addColorStop(0, "#191f2e");
  stemGrad.addColorStop(0.5, "#2b344a");
  stemGrad.addColorStop(1, "#070b14");
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 40);
  ctx.quadraticCurveTo(cx - 18, cy + 120, cx - 12, cy + 180);
  ctx.lineTo(cx + 12, cy + 180);
  ctx.quadraticCurveTo(cx + 18, cy + 120, cx + 15, cy + 40);
  ctx.closePath();
  ctx.fill();

  // Fiber tracks inside stem
  ctx.strokeStyle = "rgba(100, 115, 150, 0.15)";
  ctx.beginPath();
  ctx.moveTo(cx - 6, cy + 50); ctx.lineTo(cx - 4, cy + 175);
  ctx.moveTo(cx, cy + 50); ctx.lineTo(cx, cy + 175);
  ctx.moveTo(cx + 6, cy + 50); ctx.lineTo(cx + 4, cy + 175);
  ctx.stroke();

  // 4. Tumor (mapped into Coronal space)
  if (sample.label !== "notumor" && sample.tumorParams) {
    const tParams = sample.tumorParams;
    
    // In coronal view:
    // Left-to-right matches X (centerX)
    // Bottom-to-top matches Y (centerY) but adjusted to coronal anatomy
    const tX = tParams.centerX * width;
    // Pituitary is naturally central bottom
    let tY = tParams.centerY * height - 8;
    if (sample.label === "pituitary") {
      tY = cy + height * 0.12; // place near hypophysis location
    }
    const tR = tParams.radius * width * 0.95; // slightly scaled

    const tumorGrad = ctx.createRadialGradient(tX, tY, 2, tX, tY, tR);
    tumorGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    tumorGrad.addColorStop(0.3, "rgba(240, 240, 248, 0.85)");
    tumorGrad.addColorStop(0.65, "rgba(160, 160, 180, 0.58)");
    tumorGrad.addColorStop(0.85, "rgba(80, 85, 110, 0.22)");
    tumorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = tumorGrad;
    ctx.beginPath();
    ctx.arc(tX, tY, tR, 0, Math.PI * 2);
    ctx.fill();

    // Tumor lobes
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.arc(tX - tR * 0.2, tY - tR * 0.2, tR * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tX + tR * 0.3, tY + tR * 0.1, tR * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders a highly detailed sagittal brain MRI slice.
 * Sagittal plane is looking at the head from the side: profile showing nose, skull back, corpus callosum, stem.
 */
export function drawProceduralSagittal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sample: MRISample
) {
  // Deep black background
  ctx.fillStyle = "#02040a";
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.48;
  const cy = height * 0.43;
  const rx = width * 0.35;
  const ry = height * 0.38;

  // 1. Draw Skull Side-profile with diagnostic nose/jawoutline
  ctx.strokeStyle = "#272a36";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  // Skull cup (rear & top)
  ctx.ellipse(cx, cy, rx, ry, 0, -Math.PI * 0.8, Math.PI * 0.4, false);
  // Nose nasal bone projection (on the right)
  ctx.lineTo(cx + rx * 0.95, cy + ry * 0.65);
  ctx.lineTo(cx + rx * 1.12, cy + ry * 0.9); // Nose tip
  ctx.lineTo(cx + rx * 0.95, cy + ry * 1.05); // Lip cleft
  ctx.lineTo(cx + rx * 1.05, cy + ry * 1.18); // Lips
  ctx.lineTo(cx + rx * 0.82, cy + ry * 1.35); // Chin
  // Bottom / occipital skull connector
  ctx.lineTo(cx - rx * 0.1, cy + ry * 1.3);
  ctx.lineTo(cx - rx * 0.5, cy + ry * 1.15);
  ctx.closePath();
  ctx.stroke();

  // Internal CSF contour
  ctx.strokeStyle = "#080b11";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx - 3, ry - 3, 0, -Math.PI * 0.8, Math.PI * 0.4, false);
  ctx.lineTo(cx + rx * 0.95 - 2, cy + ry * 0.65 + 1);
  ctx.lineTo(cx - rx * 0.1, cy + ry * 1.3 - 2);
  ctx.stroke();

  // 2. Parenchyme Brain Tissue
  ctx.save();
  // Clip inside internal head dome (upper portion only for the main hemispheroid brain)
  const clipPath = new Path2D();
  clipPath.ellipse(cx, cy, rx - 7, ry - 7, 0, 0, Math.PI * 2);
  ctx.clip(clipPath);

  ctx.fillStyle = "#121622";
  ctx.fillRect(0, 0, width, height);

  // Large brain hemisphere shading with convolutions (sagittal sulci)
  const drawSagittalLobe = (lx: number, ly: number, lrx: number, lry: number, brightness: number) => {
    const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, lrx);
    grad.addColorStop(0, `rgba(${brightness + 30}, ${brightness + 30}, ${brightness + 40}, 0.75)`);
    grad.addColorStop(0.6, `rgba(${brightness}, ${brightness}, ${brightness + 8}, 0.55)`);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(lx, ly, lrx, lry, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  // Frontal lobe (Right side of hemisphere)
  drawSagittalLobe(cx + width * 0.12, cy - height * 0.08, width * 0.20, height * 0.20, 42);
  // Parietal lobe (Middle Top)
  drawSagittalLobe(cx - width * 0.02, cy - height * 0.14, width * 0.22, height * 0.18, 40);
  // Occipital lobe (Rear Left)
  drawSagittalLobe(cx - width * 0.16, cy + height * 0.02, width * 0.18, height * 0.18, 36);
  // Temporal lobe (Center bottom)
  drawSagittalLobe(cx, cy + height * 0.10, width * 0.18, height * 0.14, 44);

  // Cerebellum (Lower Rear, beautiful striped pattern)
  const cbX = cx - width * 0.16;
  const cbY = cy + height * 0.24;
  const cbR = width * 0.10;
  
  const cbGrad = ctx.createRadialGradient(cbX, cbY, 0, cbX, cbY, cbR);
  cbGrad.addColorStop(0, "#283045");
  cbGrad.addColorStop(1, "#070b14");
  ctx.fillStyle = cbGrad;
  ctx.beginPath();
  ctx.ellipse(cbX, cbY, cbR, cbR * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cerebellum folds (arbor vitae stripes)
  ctx.strokeStyle = "rgba(120, 140, 180, 0.22)";
  ctx.lineWidth = 1.2;
  for (let s = 1; s < 7; s++) {
    ctx.beginPath();
    ctx.ellipse(cbX, cbY, cbR * (s / 7), (cbR * 0.8) * (s / 7), 0.2, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Corpus Callosum (Central bright C-shape midline bridge)
  ctx.strokeStyle = "#5f6b8a";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx - 5, cy, width * 0.07, Math.PI * 1.1, Math.PI * 1.9, false);
  ctx.stroke();

  // Dark central sinus under corpus callosum (ventricle cavity)
  ctx.fillStyle = "#030408";
  ctx.strokeStyle = "#252e3e";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx - 5, cy + 5, width * 0.065, Math.PI * 1.15, Math.PI * 1.85, false);
  ctx.quadraticCurveTo(cx + width * 0.04, cy + 18, cx - 18, cy + 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hypophyse / Sella turcica (Saddle shape at skull base center-right)
  ctx.fillStyle = "#2c344a";
  ctx.beginPath();
  ctx.arc(cx + width * 0.05, cy + height * 0.18, 8, 0, Math.PI * 2);
  ctx.fill();

  // Brain stem exiting downwards
  const stemGrad = ctx.createLinearGradient(cx - 15, cy + 30, cx + 5, cy + 180);
  stemGrad.addColorStop(0, "#191f2d");
  stemGrad.addColorStop(0.5, "#252e42");
  stemGrad.addColorStop(1, "#060912");
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 20);
  ctx.quadraticCurveTo(cx - 24, cy + 100, cx - 16, cy + 180);
  ctx.lineTo(cx + 10, cy + 180);
  ctx.quadraticCurveTo(cx + 8, cy + 100, cx + 5, cy + 20);
  ctx.closePath();
  ctx.fill();

  // Spinal chord fibers
  ctx.strokeStyle = "rgba(110, 125, 160, 0.2)";
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy + 35); ctx.lineTo(cx - 5, cy + 175);
  ctx.moveTo(cx, cy + 35); ctx.lineTo(cx, cy + 175);
  ctx.stroke();

  // 3. Tumor (Mapped into Sagittal plane)
  if (sample.label !== "notumor" && sample.tumorParams) {
    const tParams = sample.tumorParams;
    
    // Sagittal mapping:
    // Left-to-right can be determined by front-to-back:
    // gliome is hemisphere, meningiome is peripheral.
    // Let's place it according to X and Y coordinates with anatomical consistency:
    let tX = cx + (tParams.centerX - 0.5) * width * 0.8;
    let tY = cy + (tParams.centerY - 0.5) * height * 0.8;

    if (sample.label === "pituitary") {
      tX = cx + width * 0.05; // pituitary is always central bas anterior
      tY = cy + height * 0.18;
    } else if (sample.label === "glioma") {
      // Offset slightly to represent typical distribution
      tX = cx - width * 0.06;
      tY = cy - height * 0.04;
    } else if (sample.label === "meningioma") {
      // Meningioma is peripheral
      tX = cx + width * 0.18;
      tY = cy - height * 0.12;
    }

    const tR = tParams.radius * width * 0.9;

    const tumorGrad = ctx.createRadialGradient(tX, tY, 2, tX, tY, tR);
    tumorGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    tumorGrad.addColorStop(0.3, "rgba(240, 240, 248, 0.85)");
    tumorGrad.addColorStop(0.6, "rgba(160, 160, 180, 0.58)");
    tumorGrad.addColorStop(0.85, "rgba(80, 85, 110, 0.22)");
    tumorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = tumorGrad;
    ctx.beginPath();
    ctx.arc(tX, tY, tR, 0, Math.PI * 2);
    ctx.fill();

    // Tumor lobes
    ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
    ctx.beginPath();
    ctx.arc(tX + tR * 0.2, tY - tR * 0.2, tR * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tX - tR * 0.3, tY + tR * 0.1, tR * 0.48, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders a beautiful 3D Volumetric Multi-planar isometric model container representation.
 * Animates in real-time or shows a spinning vector grid of slices and a pulsing tumor.
 */
export function drawProcedural3D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sample: MRISample,
  timeFactor: number = 0
) {
  // Deep black background
  ctx.fillStyle = "#010307";
  ctx.fillRect(0, 0, width, height);

  const cx = width / 2;
  const cy = height / 2;
  
  // Angle for rotation based on timeFactor (auto-spinning)
  const angle = timeFactor * 0.015;

  // Draw coordinate axis lines (X, Y, Z) in bottom corner
  ctx.strokeStyle = "rgba(71, 85, 105, 0.3)";
  ctx.lineWidth = 1;
  
  // 3D Isometric box points
  const boxR = width * 0.24;
  const getIsoProj = (x: number, y: number, z: number) => {
    // Standard isometric projection: rotated around Z axis by `angle`
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    
    // Rotate x and y
    const rx = x * cosA - y * sinA;
    const ry = x * sinA + y * cosA;
    
    // Project to screen
    const px = cx + (rx - ry) * Math.cos(Math.PI / 6);
    const py = cy + (rx + ry) * Math.sin(Math.PI / 6) - z * 0.8;
    return { x: px, y: py };
  };

  // Draw grid base (floor plane)
  ctx.strokeStyle = "rgba(14, 116, 144, 0.12)";
  ctx.lineWidth = 1;
  const gCount = 8;
  for (let i = -gCount; i <= gCount; i++) {
    const p1 = getIsoProj(i * (boxR / gCount), -boxR, -boxR * 0.8);
    const p2 = getIsoProj(i * (boxR / gCount), boxR, -boxR * 0.8);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    const p3 = getIsoProj(-boxR, i * (boxR / gCount), -boxR * 0.8);
    const p4 = getIsoProj(boxR, i * (boxR / gCount), -boxR * 0.8);
    ctx.beginPath();
    ctx.moveTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.stroke();
  }

  // Draw bounding wireframe cube
  const verts = [
    getIsoProj(-boxR, -boxR, -boxR * 0.8),
    getIsoProj(boxR, -boxR, -boxR * 0.8),
    getIsoProj(boxR, boxR, -boxR * 0.8),
    getIsoProj(-boxR, boxR, -boxR * 0.8),
    getIsoProj(-boxR, -boxR, boxR * 1.2),
    getIsoProj(boxR, -boxR, boxR * 1.2),
    getIsoProj(boxR, boxR, boxR * 1.2),
    getIsoProj(-boxR, boxR, boxR * 1.2)
  ];

  ctx.strokeStyle = "rgba(71, 85, 105, 0.25)";
  ctx.lineWidth = 1;
  // Lower loop
  ctx.beginPath();
  ctx.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i <= 3; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  ctx.stroke();

  // Upper loop
  ctx.strokeStyle = "rgba(34, 211, 238, 0.3)";
  ctx.beginPath();
  ctx.moveTo(verts[4].x, verts[4].y);
  for (let i = 5; i <= 7; i++) ctx.lineTo(verts[i].x, verts[i].y);
  ctx.closePath();
  ctx.stroke();

  // Verticals
  ctx.strokeStyle = "rgba(71, 85, 105, 0.2)";
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(verts[i].x, verts[i].y);
    ctx.lineTo(verts[i+4].x, verts[i+4].y);
    ctx.stroke();
  }

  // DRAW GLOWING MULTI-PLANAR INTERSECTING DISKS (representing MRI Brain slices)
  const drawGlowingPlane = (zHeight: number, text: string, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = "rgba(10, 18, 38, 0.45)";
    
    // Draw an isometric circle (ellipse approximation) on the given Z plane
    ctx.beginPath();
    const steps = 60;
    for (let s = 0; s <= steps; s++) {
      const a = (s * Math.PI * 2) / steps;
      const r = boxR * 0.72;
      const pt = getIsoProj(Math.cos(a) * r, Math.sin(a) * r, zHeight);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Adding concentric tissue rings
    ctx.strokeStyle = "rgba(100, 116, 139, 0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const a = (s * Math.PI * 2) / steps;
      const r = boxR * 0.5;
      const pt = getIsoProj(Math.cos(a) * r, Math.sin(a) * r, zHeight);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.stroke();
  };

  // 1. Draw Sagittal orthogonal slice (Y-Z plane slice)
  // Let's draw an ellipse in the sagittal orientation
  ctx.strokeStyle = "rgba(129, 140, 248, 0.15)";
  ctx.fillStyle = "rgba(129, 140, 248, 0.03)";
  ctx.beginPath();
  for (let s = 0; s <= 40; s++) {
    const a = (s * Math.PI * 2) / 40;
    const pt = getIsoProj(0, Math.cos(a) * boxR * 0.8, Math.sin(a) * boxR * 0.95 + boxR * 0.1);
    if (s === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 2. Draw Coronal orthogonal slice (X-Z plane slice)
  ctx.strokeStyle = "rgba(6, 182, 212, 0.18)";
  ctx.fillStyle = "rgba(6, 182, 212, 0.03)";
  ctx.beginPath();
  for (let s = 0; s <= 40; s++) {
    const a = (s * Math.PI * 2) / 40;
    const pt = getIsoProj(Math.cos(a) * boxR * 0.8, 0, Math.sin(a) * boxR * 0.95 + boxR * 0.1);
    if (s === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3. Draw 3 Horizontal Slices (at different MRI spacing offsets)
  drawGlowingPlane(-boxR * 0.2, "BASE SLICE", "rgba(71, 85, 105, 0.18)");
  drawGlowingPlane(boxR * 0.2, "MID AXIAL SLICE", "rgba(34, 211, 238, 0.35)");  // Principal target
  drawGlowingPlane(boxR * 0.6, "TOP SLICE", "rgba(71, 85, 105, 0.15)");

  // 4. DRAW CENTRAL GLOWING BRAIN OUTLINE GLOBE
  ctx.strokeStyle = "rgba(34, 211, 238, 0.09)";
  ctx.lineWidth = 1;
  const sphereSteps = 10;
  for (let j = 0; j < sphereSteps; j++) {
    // Latitude bands
    const lat = (Math.PI / 2) * (-1 + (2 * j) / sphereSteps);
    const r = boxR * 0.72 * Math.cos(lat);
    const zh = boxR * 0.72 * Math.sin(lat) + boxR * 0.15;
    ctx.beginPath();
    for (let s = 0; s <= 30; s++) {
      const lon = (s * Math.PI * 2) / 30;
      const pt = getIsoProj(Math.cos(lon) * r, Math.sin(lon) * r, zh);
      if (s === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // 5. DRAW THE TUMOR (3D sphere glowing centrally at mapped coordinates)
  if (sample.label !== "notumor" && sample.tumorParams) {
    const tParams = sample.tumorParams;
    
    // Map tumor 2D params center(x, y) into 3D isometric space:
    const t3Dx = (tParams.centerX - 0.5) * boxR * 1.3;
    const t3Dy = (tParams.centerY - 0.5) * boxR * 1.3;
    
    // Height depending on glioma vs pituitary vs meningioma
    let t3Dz = boxR * 0.22; // default
    if (sample.label === "pituitary") {
      t3Dz = -boxR * 0.1; // pituitary is base gland
    } else if (sample.label === "meningioma") {
      t3Dz = boxR * 0.42; // meningioma is higher up cortical margin
    }

    const tPt = getIsoProj(t3Dx, t3Dy, t3Dz);
    
    // Pulsing size
    const tPulse = 1.0 + Math.sin(timeFactor * 0.08) * 0.08;
    const dRad = tParams.radius * width * 0.15 * tPulse;

    // Draw connecting projection line onto floor plane
    const floorPt = getIsoProj(t3Dx, t3Dy, -boxR * 0.8);
    ctx.strokeStyle = "rgba(239, 68, 68, 0.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(tPt.x, tPt.y);
    ctx.lineTo(floorPt.x, floorPt.y);
    ctx.stroke();
    // floor radar target ring
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(239, 68, 68, 0.4)";
    ctx.beginPath();
    ctx.ellipse(floorPt.x, floorPt.y, 8 * tPulse, 4 * tPulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 3D Glowing sphere
    const tumorGrad = ctx.createRadialGradient(tPt.x, tPt.y, 1, tPt.x, tPt.y, dRad);
    let glowColor = "239, 68, 68"; // red default
    if (sample.label === "meningioma") glowColor = "249, 115, 22"; // orange
    else if (sample.label === "pituitary") glowColor = "245, 158, 11"; // amber
    
    tumorGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
    tumorGrad.addColorStop(0.25, `rgba(${glowColor}, 0.9)`);
    tumorGrad.addColorStop(0.65, `rgba(${glowColor}, 0.4)`);
    tumorGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.fillStyle = tumorGrad;
    ctx.beginPath();
    ctx.arc(tPt.x, tPt.y, dRad, 0, Math.PI * 2);
    ctx.fill();

    // Add glowing outer concentric radar lines
    ctx.strokeStyle = `rgba(${glowColor}, 0.22)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(tPt.x, tPt.y, dRad * 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // HUD text and scanning stats in the 3D projection
  ctx.fillStyle = "rgba(34, 211, 238, 0.72)";
  ctx.font = "bold 9px monospace";
  ctx.fillText("3D RECONSTRUCTION VOLUMÉTRIQUE [ROTATIVE]", 12, 20);

  ctx.fillStyle = "rgba(100, 116, 139, 0.7)";
  ctx.font = "8px monospace";
  ctx.fillText(`ROTATION: ${(angle * (180 / Math.PI)).toFixed(0)}°`, 12, 32);
  ctx.fillText(`PROJECTION: ORTHO_ISO`, 12, 42);
  ctx.fillText(`SLICES: 3 AXIAL / 1 SAG / 1 COR`, 12, 52);
}
