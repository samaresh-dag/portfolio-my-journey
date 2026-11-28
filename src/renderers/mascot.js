/**
 * Reusable 2D Vector Mascot Renderer (Front Pose, 3/4 Walk, Jump & Mortarboard).
 */
import { smoothstep, rRect } from '../utils/math.js';
import { OUTFIT_PALETTES } from '../config/palettes.js';

function drawVectorWalkLeg(c, u, hipX, hipY, swing, lift, trouserCol, shoeCol, soleCol, accentCol, strokeCol, lw) {
  const kneeX = hipX + swing * 1.65 * u + lift * 0.72 * u;
  const kneeY = hipY + 3.6 * u - lift * 0.82 * u;
  const ankleX = hipX + swing * 2.75 * u - lift * 0.16 * u;
  const ankleY = -1.25 * u - lift * 1.55 * u;

  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Athletic thigh segment (slightly fuller)
  c.strokeStyle = strokeCol;
  c.lineWidth = 2.38 * u + lw * 1.05;
  c.beginPath();
  c.moveTo(hipX, hipY);
  c.lineTo(kneeX, kneeY);
  c.stroke();

  c.strokeStyle = trouserCol;
  c.lineWidth = 2.2 * u;
  c.beginPath();
  c.moveTo(hipX, hipY);
  c.lineTo(kneeX, kneeY);
  c.stroke();

  // Tapered lower leg
  c.strokeStyle = strokeCol;
  c.lineWidth = 2.02 * u + lw * 1.0;
  c.beginPath();
  c.moveTo(kneeX, kneeY);
  c.lineTo(ankleX, ankleY);
  c.stroke();

  c.strokeStyle = trouserCol;
  c.lineWidth = 1.86 * u;
  c.beginPath();
  c.moveTo(kneeX, kneeY);
  c.lineTo(ankleX, ankleY);
  c.stroke();

  // Sleek modern street sneaker with sculpted silhouette & accent stripe
  const sx = ankleX - 1.05 * u;
  const sy = ankleY - 0.22 * u;
  rRect(c, sx, sy, 3.85 * u, 1.55 * u, 0.62 * u);
  c.fillStyle = shoeCol;
  c.fill();
  c.strokeStyle = strokeCol;
  c.lineWidth = lw * 0.8;
  c.stroke();

  // Accent flash stripe
  c.fillStyle = accentCol;
  c.fillRect(sx + 0.9 * u, sy + 0.45 * u, 1.65 * u, 0.34 * u);

  // Crisp contrast midsole
  c.fillStyle = soleCol;
  rRect(c, sx + 0.15 * u, sy + 1.06 * u, 3.55 * u, 0.42 * u, 0.2 * u);
  c.fill();
}

function drawVectorWalkArm(c, u, shX, shY, swing, sleeveCol, skinCol, strokeCol, lw, armLift = 0, hasWatch = false) {
  const elbowX = shX - swing * 1.1 * u + armLift * 0.72 * u;
  const elbowY = shY + 2.65 * u - armLift * 1.32 * u;
  const handX = shX - swing * 2.15 * u + 0.58 * u + armLift * 1.38 * u;
  const handY = shY + 5.0 * u - Math.abs(swing) * 0.38 * u - armLift * 2.95 * u;

  c.lineCap = 'round';
  c.lineJoin = 'round';

  // Stronger upper arm (shoulder to elbow)
  c.strokeStyle = strokeCol;
  c.lineWidth = 2.02 * u + lw * 1.05;
  c.beginPath();
  c.moveTo(shX, shY);
  c.lineTo(elbowX, elbowY);
  c.stroke();

  c.strokeStyle = sleeveCol;
  c.lineWidth = 1.86 * u;
  c.beginPath();
  c.moveTo(shX, shY);
  c.lineTo(elbowX, elbowY);
  c.stroke();

  // Defined forearm
  c.strokeStyle = strokeCol;
  c.lineWidth = 1.72 * u + lw * 1.0;
  c.beginPath();
  c.moveTo(elbowX, elbowY);
  c.lineTo(handX, handY);
  c.stroke();

  c.strokeStyle = sleeveCol;
  c.lineWidth = 1.56 * u;
  c.beginPath();
  c.moveTo(elbowX, elbowY);
  c.lineTo(handX, handY);
  c.stroke();

  // Metallic chronograph wristwatch on near arm
  if (hasWatch) {
    const wx = elbowX + (handX - elbowX) * 0.78;
    const wy = elbowY + (handY - elbowY) * 0.78;
    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.arc(wx, wy, 0.46 * u, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0f172a';
    c.beginPath();
    c.arc(wx, wy, 0.26 * u, 0, Math.PI * 2);
    c.fill();
  }

  // Slightly more squared masculine hand
  rRect(c, handX - 0.78 * u, handY - 0.74 * u, 1.56 * u, 1.52 * u, 0.56 * u);
  c.fillStyle = skinCol;
  c.fill();
  c.strokeStyle = strokeCol;
  c.lineWidth = lw * 0.72;
  c.stroke();
}

// Handsome, Masculine Modern Editorial 2D Portrait Head — Front View
function drawMascotHeadFront(c, u, headY, pal, blink, sadness, strokeCol, lw) {
  // 1. Clean tapered sides + fuller upper hair back-volume
  c.fillStyle = pal.hair;
  c.beginPath();
  c.moveTo(-3.55 * u, headY - 4.0 * u);
  c.bezierCurveTo(-4.75 * u, headY - 2.6 * u, -4.55 * u, headY - 0.2 * u, -3.55 * u, headY + 1.2 * u);
  c.lineTo(3.55 * u, headY + 1.2 * u);
  c.bezierCurveTo(4.55 * u, headY - 0.2 * u, 4.75 * u, headY - 2.6 * u, 3.55 * u, headY - 4.0 * u);
  c.closePath();
  c.fill();

  // 2. Stronger athletic neck with crisp jawline cast shadow
  rRect(c, -1.48 * u, headY + 3.1 * u, 2.96 * u, 2.75 * u, 0.5 * u);
  c.fillStyle = pal.skin;
  c.fill();
  c.fillStyle = 'rgba(68, 34, 18, 0.34)';
  c.beginPath();
  c.moveTo(-1.48 * u, headY + 3.4 * u);
  c.lineTo(1.48 * u, headY + 3.4 * u);
  c.lineTo(1.15 * u, headY + 4.65 * u);
  c.quadraticCurveTo(0, headY + 5.05 * u, -1.15 * u, headY + 4.65 * u);
  c.closePath();
  c.fill();

  // 3. Defined tucked ears
  [-3.48 * u, 3.48 * u].forEach((ex) => {
    c.beginPath();
    c.ellipse(ex, headY + 0.05 * u, 0.44 * u, 0.9 * u, 0, 0, Math.PI * 2);
    c.fillStyle = pal.ear;
    c.fill();
  });

  // 4. Chiseled Masculine Face Silhouette (strong cheekbones, angular jaw & squared chin)
  const traceFace = () => {
    c.beginPath();
    c.moveTo(0, headY - 4.42 * u);
    c.bezierCurveTo(3.15 * u, headY - 4.42 * u, 3.56 * u, headY - 2.2 * u, 3.46 * u, headY + 0.1 * u);
    c.lineTo(3.12 * u, headY + 2.05 * u);
    c.quadraticCurveTo(2.75 * u, headY + 3.05 * u, 1.35 * u, headY + 4.18 * u);
    c.quadraticCurveTo(0, headY + 4.46 * u, -1.35 * u, headY + 4.18 * u);
    c.quadraticCurveTo(-2.75 * u, headY + 3.05 * u, -3.12 * u, headY + 2.05 * u);
    c.lineTo(-3.46 * u, headY + 0.1 * u);
    c.bezierCurveTo(-3.56 * u, headY - 2.2 * u, -3.15 * u, headY - 4.42 * u, 0, headY - 4.42 * u);
    c.closePath();
  };

  const faceGrad = c.createRadialGradient(-0.75 * u, headY - 1.85 * u, 0.35 * u, 0, headY + 0.55 * u, 5.2 * u);
  faceGrad.addColorStop(0, pal.skinLight);
  faceGrad.addColorStop(0.56, pal.skin);
  faceGrad.addColorStop(1, pal.skinShade);
  traceFace();
  c.fillStyle = faceGrad;
  c.fill();

  // Sculpted cheekbone shadow + sharply lined full masculine beard
  c.save();
  traceFace();
  c.clip();

  // Subtle angular cheekbone contour (replaces soft blush for sharper masculine look)
  [-2.35 * u, 2.35 * u].forEach((cx, i) => {
    c.fillStyle = 'rgba(92, 48, 28, 0.14)';
    c.beginPath();
    c.moveTo(cx, headY + 0.15 * u);
    c.lineTo(cx + (i === 0 ? 1.1 * u : -1.1 * u), headY + 0.95 * u);
    c.lineTo(cx, headY + 1.45 * u);
    c.closePath();
    c.fill();
  });

  // Crisp sharply-lined groomed beard following angular jaw
  c.fillStyle = pal.beard;
  c.beginPath();
  c.moveTo(-3.6 * u, headY - 0.65 * u);
  c.lineTo(-2.9 * u, headY - 0.65 * u);
  c.lineTo(-2.68 * u, headY + 1.15 * u);
  c.quadraticCurveTo(-1.95 * u, headY + 2.32 * u, -1.16 * u, headY + 2.68 * u);
  c.quadraticCurveTo(0, headY + 3.35 * u, 1.16 * u, headY + 2.68 * u);
  c.quadraticCurveTo(1.95 * u, headY + 2.32 * u, 2.68 * u, headY + 1.15 * u);
  c.lineTo(2.9 * u, headY - 0.65 * u);
  c.lineTo(3.6 * u, headY - 0.65 * u);
  c.lineTo(3.6 * u, headY + 4.8 * u);
  c.lineTo(-3.6 * u, headY + 4.8 * u);
  c.closePath();
  c.fill();

  // Clean soul-patch detail
  c.beginPath();
  c.ellipse(0, headY + 3.16 * u, 0.42 * u, 0.34 * u, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // Crisp masculine jawline edge
  traceFace();
  c.strokeStyle = 'rgba(18, 15, 26, 0.48)';
  c.lineWidth = Math.max(0.88, 0.19 * u);
  c.stroke();

  // 5. Sharp tapered mustache
  c.fillStyle = pal.beard;
  c.beginPath();
  c.moveTo(0, headY + 1.46 * u);
  c.bezierCurveTo(0.88 * u, headY + 1.44 * u, 1.56 * u, headY + 1.72 * u, 1.78 * u, headY + 2.25 * u);
  c.quadraticCurveTo(0.95 * u, headY + 1.92 * u, 0, headY + 1.94 * u);
  c.quadraticCurveTo(-0.95 * u, headY + 1.92 * u, -1.78 * u, headY + 2.25 * u);
  c.bezierCurveTo(-1.56 * u, headY + 1.72 * u, -0.88 * u, headY + 1.44 * u, 0, headY + 1.46 * u);
  c.closePath();
  c.fill();

  // 6. Sculpted masculine nose bridge highlight & clean shadow
  c.strokeStyle = 'rgba(255, 232, 212, 0.25)';
  c.lineWidth = Math.max(0.85, 0.22 * u);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-0.08 * u, headY - 0.55 * u);
  c.lineTo(-0.05 * u, headY + 0.52 * u);
  c.stroke();

  c.strokeStyle = 'rgba(116, 62, 36, 0.62)';
  c.lineWidth = Math.max(0.85, 0.21 * u);
  c.beginPath();
  c.moveTo(0.16 * u, headY - 0.45 * u);
  c.lineTo(0.26 * u, headY + 0.58 * u);
  c.quadraticCurveTo(0, headY + 0.84 * u, -0.28 * u, headY + 0.68 * u);
  c.stroke();

  // 7. Confident cool half-smirk / smile
  if (sadness === 0) {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(-0.94 * u, headY + 2.16 * u);
    c.quadraticCurveTo(0.08 * u, headY + 2.22 * u, 1.04 * u, headY + 2.08 * u);
    c.quadraticCurveTo(0.05 * u, headY + 2.74 * u, -0.94 * u, headY + 2.16 * u);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(98, 52, 36, 0.58)';
    c.lineWidth = Math.max(0.7, 0.14 * u);
    c.stroke();
  } else {
    c.strokeStyle = '#623422';
    c.lineWidth = Math.max(0.95, 0.24 * u);
    c.lineCap = 'round';
    c.beginPath();
    if (sadness >= 3) {
      c.arc(0, headY + 2.82 * u, 0.72 * u, Math.PI + 0.4, -0.4);
    } else {
      c.moveTo(-0.78 * u, headY + 2.38 * u);
      c.lineTo(0.78 * u, headY + 2.38 * u);
    }
    c.stroke();
  }

  // 8. Sharp, Confident Almond Eyes & Stronger Straight Masculine Eyebrows
  [-1.38 * u, 1.38 * u].forEach((ex, idx) => {
    const ey = headY - 0.62 * u;
    if (blink) {
      c.strokeStyle = '#141016';
      c.lineWidth = Math.max(1.0, 0.25 * u);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ex - 0.58 * u, ey + 0.06 * u);
      c.lineTo(ex + 0.58 * u, ey + 0.06 * u);
      c.stroke();
    } else {
      // Subtle crisp almond sclera
      c.fillStyle = '#f1f5f9';
      c.beginPath();
      c.ellipse(ex, ey, 0.6 * u, 0.34 * u, 0, 0, Math.PI * 2);
      c.fill();

      // Rich deep espresso iris
      c.fillStyle = '#1a1316';
      c.beginPath();
      c.arc(ex, ey, 0.34 * u, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#523428';
      c.beginPath();
      c.arc(ex + 0.04 * u, ey + 0.08 * u, 0.17 * u, 0, Math.PI * 2);
      c.fill();

      // Sharp confident upper eyelid line
      c.strokeStyle = '#120e14';
      c.lineWidth = Math.max(1.05, 0.26 * u);
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ex - 0.64 * u, ey - 0.12 * u);
      c.quadraticCurveTo(ex, ey - 0.42 * u, ex + 0.64 * u, ey - 0.12 * u);
      c.stroke();

      // Clean pinpoint studio catchlight
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(ex - 0.12 * u, ey - 0.12 * u, 0.12 * u, 0, Math.PI * 2);
      c.fill();

      if (sadness >= 3) {
        c.fillStyle = pal.skin;
        c.fillRect(ex - 0.65 * u, ey - 0.48 * u, 1.3 * u, 0.36 * u);
      }
    }

    // Stronger, straighter masculine eyebrows sitting closer to the eyes
    c.fillStyle = pal.hair;
    const innerY = sadness >= 2 ? ey - 1.12 * u : ey - 0.88 * u;
    const outerY = sadness >= 2 ? ey - 0.82 * u : ey - 0.98 * u;
    c.beginPath();
    if (idx === 0) {
      c.moveTo(ex - 0.88 * u, outerY);
      c.lineTo(ex + 0.84 * u, innerY);
      c.lineTo(ex + 0.82 * u, innerY - 0.34 * u);
      c.lineTo(ex - 0.86 * u, outerY - 0.26 * u);
    } else {
      c.moveTo(ex - 0.84 * u, innerY);
      c.lineTo(ex + 0.88 * u, outerY);
      c.lineTo(ex + 0.86 * u, outerY - 0.26 * u);
      c.lineTo(ex - 0.82 * u, innerY - 0.34 * u);
    }
    c.closePath();
    c.fill();
  });

  // 9. Sleek Modern Angular Wayfarer Eyeglasses with Gunmetal Rim & Diagonal Glint
  const glY = headY - 1.38 * u;
  const glW = 2.4 * u;
  const glH = 1.62 * u;
  const frameStroke = '#0f172a';
  const frameLw = Math.max(1.05, 0.22 * u);

  [-2.74 * u, 0.34 * u].forEach((gx) => {
    rRect(c, gx, glY, glW, glH, 0.34 * u);
    const lensGrad = c.createLinearGradient(gx, glY, gx + glW, glY + glH);
    lensGrad.addColorStop(0, 'rgba(186, 230, 253, 0.18)');
    lensGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
    lensGrad.addColorStop(1, 'rgba(56, 189, 248, 0.12)');
    c.fillStyle = lensGrad;
    c.fill();
    c.strokeStyle = frameStroke;
    c.lineWidth = frameLw;
    c.stroke();

    // Slightly heavier top brow-bar for cool masculine frame look
    c.strokeStyle = '#1e293b';
    c.lineWidth = Math.max(1.25, 0.28 * u);
    c.beginPath();
    c.moveTo(gx + 0.18 * u, glY + 0.04 * u);
    c.lineTo(gx + glW - 0.18 * u, glY + 0.04 * u);
    c.stroke();

    // Sleek diagonal glass glint
    c.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    c.lineWidth = Math.max(0.8, 0.14 * u);
    c.beginPath();
    c.moveTo(gx + 0.42 * u, glY + 0.26 * u);
    c.lineTo(gx + 0.92 * u, glY + 0.76 * u);
    c.stroke();
  });

  c.strokeStyle = frameStroke;
  c.lineWidth = frameLw;
  c.beginPath();
  c.moveTo(-0.34 * u, glY + 0.44 * u);
  c.lineTo(0.34 * u, glY + 0.44 * u);
  c.moveTo(-2.74 * u, glY + 0.38 * u);
  c.lineTo(-3.46 * u, glY + 0.45 * u);
  c.moveTo(2.74 * u, glY + 0.38 * u);
  c.lineTo(3.46 * u, glY + 0.45 * u);
  c.stroke();

  // 10. Stylish Modern Tapered-Side Voluminous Swept Wavy Hair Crown
  c.fillStyle = pal.hair;
  c.beginPath();
  c.moveTo(-3.52 * u, headY - 0.05 * u);
  c.bezierCurveTo(-4.48 * u, headY - 1.55 * u, -4.62 * u, headY - 3.95 * u, -3.2 * u, headY - 5.28 * u);
  c.bezierCurveTo(-2.15 * u, headY - 6.65 * u, 0.15 * u, headY - 7.05 * u, 1.85 * u, headY - 6.28 * u);
  c.bezierCurveTo(3.35 * u, headY - 6.08 * u, 4.45 * u, headY - 4.7 * u, 4.42 * u, headY - 3.25 * u);
  c.bezierCurveTo(4.65 * u, headY - 1.85 * u, 4.25 * u, headY - 0.65 * u, 3.52 * u, headY - 0.05 * u);
  c.bezierCurveTo(3.35 * u, headY - 1.75 * u, 3.05 * u, headY - 2.95 * u, 2.0 * u, headY - 3.25 * u);
  c.quadraticCurveTo(0.85 * u, headY - 2.38 * u, -0.35 * u, headY - 3.2 * u);
  c.quadraticCurveTo(-1.55 * u, headY - 2.45 * u, -2.4 * u, headY - 3.2 * u);
  c.bezierCurveTo(-3.2 * u, headY - 2.85 * u, -3.45 * u, headY - 1.65 * u, -3.52 * u, headY - 0.05 * u);
  c.closePath();
  c.fill();

  // Sculpted wavy hair highlight waves
  c.strokeStyle = pal.hairSheen;
  c.lineWidth = Math.max(1.05, 0.34 * u);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-2.7 * u, headY - 4.65 * u);
  c.quadraticCurveTo(-0.65 * u, headY - 5.95 * u, 1.45 * u, headY - 4.95 * u);
  c.moveTo(0.85 * u, headY - 5.45 * u);
  c.quadraticCurveTo(2.45 * u, headY - 5.55 * u, 3.55 * u, headY - 4.05 * u);
  c.moveTo(-3.6 * u, headY - 2.95 * u);
  c.quadraticCurveTo(-3.85 * u, headY - 1.9 * u, -3.55 * u, headY - 1.1 * u);
  c.stroke();

  // Crisp studio crown rim-light
  c.strokeStyle = pal.rim;
  c.lineWidth = Math.max(0.92, 0.21 * u);
  c.beginPath();
  c.moveTo(-2.35 * u, headY - 6.15 * u);
  c.quadraticCurveTo(0.4 * u, headY - 6.72 * u, 3.05 * u, headY - 5.52 * u);
  c.stroke();
}

// Handsome, Masculine Modern Editorial 2D Portrait Head — 3/4 Profile
function drawMascotHeadSide(c, u, headY, pal, blink, sadness, strokeCol, lw) {
  // 1. Clean tapered back hair silhouette
  c.fillStyle = pal.hair;
  c.beginPath();
  c.moveTo(-2.25 * u, headY - 4.8 * u);
  c.bezierCurveTo(-4.75 * u, headY - 3.55 * u, -4.95 * u, headY - 0.65 * u, -3.75 * u, headY + 1.45 * u);
  c.quadraticCurveTo(-3.9 * u, headY + 2.55 * u, -2.5 * u, headY + 3.0 * u);
  c.lineTo(-1.0 * u, headY + 3.1 * u);
  c.lineTo(-1.0 * u, headY - 3.5 * u);
  c.closePath();
  c.fill();

  // 2. Athletic neck centered naturally under the 3/4 jaw & tucked into collar
  rRect(c, -0.75 * u, headY + 3.1 * u, 2.45 * u, 2.75 * u, 0.45 * u);
  c.fillStyle = pal.skin;
  c.fill();
  c.fillStyle = 'rgba(68, 34, 18, 0.34)';
  c.beginPath();
  c.ellipse(0.5 * u, headY + 4.15 * u, 1.18 * u, 0.8 * u, 0, 0, Math.PI * 2);
  c.fill();

  // 3. Chiseled 3/4 Masculine Face Silhouette (strong jaw & angled chin)
  const traceSideFace = () => {
    c.beginPath();
    c.moveTo(-2.1 * u, headY - 4.25 * u);
    c.bezierCurveTo(1.18 * u, headY - 4.45 * u, 3.38 * u, headY - 2.95 * u, 3.36 * u, headY - 0.55 * u);
    c.lineTo(3.38 * u, headY + 1.55 * u);
    c.quadraticCurveTo(3.1 * u, headY + 3.75 * u, 1.35 * u, headY + 4.35 * u);
    c.lineTo(-0.85 * u, headY + 4.15 * u);
    c.quadraticCurveTo(-2.65 * u, headY + 3.15 * u, -3.12 * u, headY + 0.1 * u);
    c.bezierCurveTo(-3.16 * u, headY - 2.0 * u, -2.75 * u, headY - 3.7 * u, -2.1 * u, headY - 4.25 * u);
    c.closePath();
  };

  const faceGrad = c.createRadialGradient(1.25 * u, headY - 1.55 * u, 0.35 * u, 0, headY + 0.5 * u, 5.0 * u);
  faceGrad.addColorStop(0, pal.skinLight);
  faceGrad.addColorStop(0.56, pal.skin);
  faceGrad.addColorStop(1, pal.skinShade);
  traceSideFace();
  c.fillStyle = faceGrad;
  c.fill();

  c.save();
  traceSideFace();
  c.clip();

  // Subtle sculpted 3/4 cheekbone contour
  c.fillStyle = 'rgba(92, 48, 28, 0.14)';
  c.beginPath();
  c.moveTo(-1.3 * u, headY + 0.3 * u);
  c.lineTo(0.8 * u, headY + 0.9 * u);
  c.lineTo(-0.8 * u, headY + 1.55 * u);
  c.closePath();
  c.fill();

  // Sharply lined 3/4 masculine beard
  c.fillStyle = pal.beard;
  c.beginPath();
  c.moveTo(-3.45 * u, headY - 0.8 * u);
  c.lineTo(-2.0 * u, headY - 0.65 * u);
  c.lineTo(-1.72 * u, headY + 1.1 * u);
  c.quadraticCurveTo(-0.55 * u, headY + 2.25 * u, 0.85 * u, headY + 2.58 * u);
  c.quadraticCurveTo(2.05 * u, headY + 3.12 * u, 2.95 * u, headY + 2.32 * u);
  c.lineTo(3.7 * u, headY + 2.12 * u);
  c.lineTo(3.7 * u, headY + 4.8 * u);
  c.lineTo(-3.5 * u, headY + 4.8 * u);
  c.closePath();
  c.fill();
  c.restore();

  traceSideFace();
  c.strokeStyle = 'rgba(18, 15, 26, 0.48)';
  c.lineWidth = Math.max(0.88, 0.19 * u);
  c.stroke();

  // Defined ear behind sideburn
  c.beginPath();
  c.ellipse(-2.6 * u, headY + 0.15 * u, 0.46 * u, 0.86 * u, 0.08, 0, Math.PI * 2);
  c.fillStyle = pal.ear;
  c.fill();

  // 4. Clean 3/4 Mustache
  c.fillStyle = pal.beard;
  c.beginPath();
  c.moveTo(2.08 * u, headY + 1.44 * u);
  c.bezierCurveTo(2.74 * u, headY + 1.44 * u, 3.16 * u, headY + 1.74 * u, 3.15 * u, headY + 2.18 * u);
  c.quadraticCurveTo(2.26 * u, headY + 1.92 * u, 1.68 * u, headY + 1.95 * u);
  c.quadraticCurveTo(0.95 * u, headY + 1.98 * u, 0.38 * u, headY + 2.28 * u);
  c.bezierCurveTo(0.66 * u, headY + 1.72 * u, 1.32 * u, headY + 1.42 * u, 2.08 * u, headY + 1.44 * u);
  c.closePath();
  c.fill();

  // 5. Defined 3/4 Masculine Nose Bridge
  c.strokeStyle = 'rgba(116, 62, 36, 0.65)';
  c.lineWidth = Math.max(0.88, 0.21 * u);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(2.02 * u, headY - 0.42 * u);
  c.lineTo(2.68 * u, headY + 0.52 * u);
  c.lineTo(1.94 * u, headY + 0.8 * u);
  c.stroke();

  // 6. Confident 3/4 Smile
  if (sadness === 0) {
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.moveTo(1.05 * u, headY + 2.12 * u);
    c.quadraticCurveTo(1.92 * u, headY + 2.2 * u, 2.62 * u, headY + 2.08 * u);
    c.quadraticCurveTo(1.92 * u, headY + 2.74 * u, 1.05 * u, headY + 2.12 * u);
    c.closePath();
    c.fill();
  } else {
    c.strokeStyle = '#623422';
    c.lineWidth = Math.max(0.95, 0.24 * u);
    c.beginPath();
    if (sadness >= 3) {
      c.arc(1.92 * u, headY + 2.8 * u, 0.68 * u, Math.PI + 0.35, -0.35);
    } else {
      c.moveTo(1.2 * u, headY + 2.38 * u);
      c.lineTo(2.58 * u, headY + 2.38 * u);
    }
    c.stroke();
  }

  // 7. Sharp Almond 3/4 Eyes & Stronger Masculine Eyebrows
  const eyeDefs = [
    { ex: 0.48 * u, rx: 0.5 * u },
    { ex: 2.62 * u, rx: 0.38 * u },
  ];
  eyeDefs.forEach(({ ex, rx }, idx) => {
    const ey = headY - 0.62 * u;
    if (blink) {
      c.strokeStyle = '#141016';
      c.lineWidth = Math.max(1.0, 0.24 * u);
      c.beginPath();
      c.moveTo(ex - rx * 1.15, ey + 0.06 * u);
      c.lineTo(ex + rx * 1.15, ey + 0.06 * u);
      c.stroke();
    } else {
      c.fillStyle = '#f1f5f9';
      c.beginPath();
      c.ellipse(ex, ey, rx, 0.32 * u, 0, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#1a1316';
      c.beginPath();
      c.arc(ex + 0.06 * u, ey, 0.31 * u, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#120e14';
      c.lineWidth = Math.max(1.0, 0.25 * u);
      c.beginPath();
      c.moveTo(ex - rx * 1.18, ey - 0.12 * u);
      c.quadraticCurveTo(ex, ey - 0.4 * u, ex + rx * 1.18, ey - 0.12 * u);
      c.stroke();

      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(ex - 0.06 * u, ey - 0.11 * u, 0.11 * u, 0, Math.PI * 2);
      c.fill();

      if (sadness >= 3) {
        c.fillStyle = pal.skin;
        c.fillRect(ex - rx - 0.1 * u, ey - 0.48 * u, rx * 2 + 0.2 * u, 0.36 * u);
      }
    }
    // Strong masculine brow
    c.strokeStyle = pal.hair;
    c.lineWidth = Math.max(1.15, 0.34 * u);
    c.lineCap = 'round';
    const tilt = sadness >= 2 ? (idx === 0 ? -0.18 * u : 0.18 * u) : 0;
    c.beginPath();
    c.moveTo(ex - rx * 1.4, ey - 0.96 * u + tilt);
    c.lineTo(ex + rx * 1.4, ey - 0.94 * u - tilt);
    c.stroke();
  });

  // 8. Sleek 3/4 Angular Eyeglasses with Heavy Top Brow-Bar
  const glY = headY - 1.38 * u;
  const glH = 1.6 * u;
  const frameStroke = '#0f172a';
  const frameLw = Math.max(1.0, 0.21 * u);

  [
    { gx: -0.68 * u, gw: 2.22 * u },
    { gx: 1.9 * u, gw: 1.54 * u },
  ].forEach(({ gx, gw }) => {
    rRect(c, gx, glY, gw, glH, 0.32 * u);
    c.fillStyle = 'rgba(186, 230, 253, 0.14)';
    c.fill();
    c.strokeStyle = frameStroke;
    c.lineWidth = frameLw;
    c.stroke();

    c.strokeStyle = '#1e293b';
    c.lineWidth = Math.max(1.2, 0.27 * u);
    c.beginPath();
    c.moveTo(gx + 0.14 * u, glY + 0.04 * u);
    c.lineTo(gx + gw - 0.14 * u, glY + 0.04 * u);
    c.stroke();

    c.strokeStyle = 'rgba(255, 255, 255, 0.38)';
    c.lineWidth = Math.max(0.75, 0.14 * u);
    c.beginPath();
    c.moveTo(gx + 0.36 * u, glY + 0.25 * u);
    c.lineTo(gx + 0.8 * u, glY + 0.72 * u);
    c.stroke();
  });

  c.strokeStyle = frameStroke;
  c.lineWidth = frameLw;
  c.beginPath();
  c.moveTo(1.54 * u, glY + 0.44 * u);
  c.lineTo(1.9 * u, glY + 0.44 * u);
  c.moveTo(-0.68 * u, glY + 0.4 * u);
  c.lineTo(-2.6 * u, glY + 0.82 * u);
  c.stroke();

  // 9. Swept Voluminous Modern 3/4 Hair Crown
  c.fillStyle = pal.hair;
  c.beginPath();
  c.moveTo(-2.75 * u, headY + 0.1 * u);
  c.bezierCurveTo(-4.65 * u, headY - 1.1 * u, -4.85 * u, headY - 3.75 * u, -2.95 * u, headY - 5.28 * u);
  c.bezierCurveTo(-1.15 * u, headY - 6.85 * u, 1.55 * u, headY - 6.78 * u, 3.45 * u, headY - 5.15 * u);
  c.bezierCurveTo(4.45 * u, headY - 4.25 * u, 4.45 * u, headY - 2.95 * u, 3.5 * u, headY - 2.55 * u);
  c.bezierCurveTo(2.35 * u, headY - 2.4 * u, 1.1 * u, headY - 3.15 * u, -0.45 * u, headY - 2.9 * u);
  c.bezierCurveTo(-1.7 * u, headY - 2.55 * u, -2.2 * u, headY - 1.35 * u, -2.25 * u, headY - 0.05 * u);
  c.closePath();
  c.fill();

  c.strokeStyle = pal.hairSheen;
  c.lineWidth = Math.max(1.05, 0.34 * u);
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-2.85 * u, headY - 3.95 * u);
  c.quadraticCurveTo(-0.45 * u, headY - 5.8 * u, 2.3 * u, headY - 4.65 * u);
  c.stroke();

  c.strokeStyle = pal.rim;
  c.lineWidth = Math.max(0.9, 0.2 * u);
  c.beginPath();
  c.moveTo(-2.0 * u, headY - 5.75 * u);
  c.quadraticCurveTo(1.0 * u, headY - 6.55 * u, 3.55 * u, headY - 4.68 * u);
  c.stroke();
}

export function drawPixelMascot(cx, footY, pxSize, outfitKey = 'corporate', opts = {}, targetCtx) {
  const curFrame = opts.curFrame || 0;
  const curWalkCycle = opts.curWalkCycle || 0;
  const curScrollX = opts.curScrollX ?? 0;
  const pal = OUTFIT_PALETTES[outfitKey] || OUTFIT_PALETTES.corporate;
  const u = pxSize;
  const isMoving = !!opts.isMoving;
  const inAir = !!opts.inAir;
  const jumpVel = opts.jumpVel || 0; // >0 rising, ~0 apex, <0 descending
  const landSquash = opts.landSquash || 0; // 0..1 cushion right on touchdown
  const crouchAmt = opts.crouchAmt || 0; // 0..1 takeoff anticipation crouch
  const isGradJump = !!opts.isGradJump;
  const dir = opts.dir === -1 ? -1 : 1;
  const blink = !!opts.blink;
  const sadness = opts.sadness || 0;
  const strokeCol = 'rgba(10, 15, 28, 0.68)';
  const lw = Math.max(0.9, 0.22 * u);

  targetCtx.save();
  targetCtx.translate(cx, footY);

  // Ground contact shadow (stays projected onto surface during Level 01 hops)
  if (!opts.noShadow) {
    const shadowOff = opts.shadowOffsetY || 0;
    const airShrink = Math.max(0.28, 1 - shadowOff / 320);
    targetCtx.fillStyle = `rgba(2, 6, 23, ${0.44 * airShrink})`;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 1.5 + shadowOff, 5.8 * u * airShrink, 1.3 * u * airShrink, 0, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // Smooth takeoff anticipation crouch OR landing touchdown squash-and-stretch
  const squashVal = Math.max(landSquash, crouchAmt * 0.85);
  if (squashVal > 0.01) {
    targetCtx.scale(1 + squashVal * 0.1, 1 - squashVal * 0.11);
  }

  if (isMoving || inAir) {
    targetCtx.scale(dir, 1);
    // Calm, natural walking cadence & grounded stride
    const phase = curWalkCycle * 0.8;
    const rawSwing = Math.sin(phase);
    let swing = rawSwing * 0.52;

    // Subtle foot clearance instead of high-knee marching
    const rawFront = Math.max(0, Math.cos(phase));
    const rawBack = Math.max(0, -Math.cos(phase));
    let frontLift = rawFront * rawFront * (3 - 2 * rawFront) * 0.24;
    let backLift = rawBack * rawBack * (3 - 2 * rawBack) * 0.16;

    // Gentle vertical rise & steady upright posture (no torso rocking)
    const sinP = Math.sin(phase);
    let bob = -(sinP * sinP) * 0.16 * u;
    let armLift = 0;
    let tilt = 0.012;

    // Dynamic multi-phase athletic jump pose (launch -> celebratory apex -> landing prep)
    if (inAir) {
      const velNorm = Math.max(-1, Math.min(1, jumpVel / (isGradJump ? 340 : 220)));
      if (isGradJump) {
        if (velNorm > 0.22) {
          swing = 0.95;
          frontLift = 1.28;
          backLift = 0.28;
          armLift = 1.45;
          tilt = -0.11;
        } else if (velNorm >= -0.25) {
          swing = 0.62;
          frontLift = 1.18;
          backLift = 0.95;
          armLift = 1.22;
          tilt = 0.03;
        } else {
          swing = 0.34;
          frontLift = 0.2;
          backLift = 0.42;
          armLift = 0.55;
          tilt = 0.12;
        }
      } else if (velNorm > 0.15) {
        swing = 0.85;
        frontLift = 1.15;
        backLift = 0.25;
        armLift = 0.95;
        tilt = -0.07;
      } else if (velNorm >= -0.25) {
        swing = 0.55;
        frontLift = 1.05;
        backLift = 0.85;
        armLift = 0.65;
        tilt = 0.04;
      } else {
        swing = 0.38;
        frontLift = 0.25;
        backLift = 0.45;
        armLift = 0.5;
        tilt = 0.09;
      }
      bob = -0.45 * u;
    }

    // 1. Far-side leg & arm
    drawVectorWalkLeg(targetCtx, u, 0.55 * u, -7.2 * u + bob, -swing, backLift, pal.trouserDark, pal.shoeDark, pal.sole, pal.shoeAccent, strokeCol, lw);
    drawVectorWalkArm(targetCtx, u, 1.35 * u, -13.1 * u + bob, -swing, pal.jacketDark, pal.skinShade, strokeCol, lw, armLift * 0.72, false);

    // 2. Neck + Handsome 3/4 Head (drawn before torso so neck tucks naturally behind collar)
    const headY = -19.45 * u + bob;
    drawMascotHeadSide(targetCtx, u, headY, pal, blink, sadness, strokeCol, lw);

    // 3. Broader Athletic V-Tapered 3/4 Torso
    targetCtx.save();
    targetCtx.translate(0, bob);
    if (tilt !== 0) targetCtx.rotate(tilt);
    const torsoGrad = targetCtx.createLinearGradient(-3.7 * u, -14.8 * u, 3.7 * u, -6.5 * u);
    torsoGrad.addColorStop(0, pal.jacketDark);
    torsoGrad.addColorStop(0.5, pal.jacket);
    torsoGrad.addColorStop(1, pal.jacketLight);

    // Sculpted athletic V-taper path (broader chest/shoulders tapering cleanly to waist)
    targetCtx.beginPath();
    targetCtx.moveTo(-3.65 * u, -14.55 * u);
    targetCtx.quadraticCurveTo(0, -15.05 * u, 3.65 * u, -14.55 * u);
    targetCtx.quadraticCurveTo(3.95 * u, -12.6 * u, 3.1 * u, -7.0 * u);
    targetCtx.quadraticCurveTo(0, -6.4 * u, -3.1 * u, -7.0 * u);
    targetCtx.quadraticCurveTo(-3.95 * u, -12.6 * u, -3.65 * u, -14.55 * u);
    targetCtx.closePath();
    targetCtx.fillStyle = torsoGrad;
    targetCtx.fill();
    targetCtx.strokeStyle = strokeCol;
    targetCtx.lineWidth = lw;
    targetCtx.stroke();

    if (pal.style === 'hoodie') {
      // Structured streetwear jacket collar + white crew tee & silver chain (aligned with 3/4 neck)
      targetCtx.fillStyle = pal.lapel;
      rRect(targetCtx, -1.75 * u, -14.95 * u, 4.3 * u, 1.35 * u, 0.48 * u);
      targetCtx.fill();
      targetCtx.fillStyle = pal.shirt;
      targetCtx.beginPath();
      targetCtx.moveTo(-0.35 * u, -14.35 * u);
      targetCtx.lineTo(1.95 * u, -14.35 * u);
      targetCtx.lineTo(0.85 * u, -11.35 * u);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.strokeStyle = '#e2e8f0';
      targetCtx.lineWidth = Math.max(0.88, 0.21 * u);
      targetCtx.beginPath();
      targetCtx.arc(0.8 * u, -13.65 * u, 0.92 * u, 0.18, Math.PI - 0.18);
      targetCtx.stroke();
      rRect(targetCtx, -1.4 * u, -9.5 * u, 4.1 * u, 2.0 * u, 0.45 * u);
      targetCtx.fillStyle = pal.jacketDark;
      targetCtx.fill();
    } else {
      // Shirt V-neck & tie aligned cleanly beneath the 3/4 neck
      targetCtx.fillStyle = pal.shirt;
      targetCtx.beginPath();
      targetCtx.moveTo(-0.35 * u, -14.65 * u);
      targetCtx.lineTo(2.1 * u, -14.65 * u);
      targetCtx.lineTo(0.95 * u, -10.1 * u);
      targetCtx.closePath();
      targetCtx.fill();

      targetCtx.fillStyle = pal.tie;
      targetCtx.fillRect(0.62 * u, -14.55 * u, 0.62 * u, 4.15 * u);

      if (pal.style === 'techjacket') {
        targetCtx.strokeStyle = pal.lapel;
        targetCtx.lineWidth = Math.max(1.05, 0.24 * u);
        targetCtx.beginPath();
        targetCtx.moveTo(-2.7 * u, -12.6 * u);
        targetCtx.lineTo(2.85 * u, -12.6 * u);
        targetCtx.stroke();
      }

      targetCtx.fillStyle = pal.belt;
      targetCtx.fillRect(-3.1 * u, -7.45 * u, 6.2 * u, 1.0 * u);
      targetCtx.fillStyle = pal.buckle;
      targetCtx.fillRect(1.0 * u, -7.4 * u, 0.95 * u, 0.9 * u);
    }
    targetCtx.restore();

    // 4. Near-side leg & arm (with chronograph watch)
    drawVectorWalkLeg(targetCtx, u, -0.55 * u, -7.2 * u + bob, swing, frontLift, pal.trouser, pal.shoe, pal.sole, pal.shoeAccent, strokeCol, lw);
    drawVectorWalkArm(targetCtx, u, -1.35 * u, -13.1 * u + bob, swing, pal.jacketLight, pal.skin, strokeCol, lw, armLift, true);
  } else {
    // Poised, confident broad-shouldered front stance
    const breath = Math.sin(curFrame * 0.065) * 0.22 * u;

    // Subtle cool studio aura rim behind Hero pose
    const backAura = targetCtx.createRadialGradient(0, -13.2 * u, 1.2 * u, 0, -13.2 * u, 11.8 * u);
    backAura.addColorStop(0, pal.rim.replace(/[\d.]+\)$/, '0.18)'));
    backAura.addColorStop(1, 'rgba(0,0,0,0)');
    targetCtx.fillStyle = backAura;
    targetCtx.beginPath();
    targetCtx.arc(0, -13.2 * u, 11.8 * u, 0, Math.PI * 2);
    targetCtx.fill();

    // 1. Athletic Tapered Trousers & Modern Street Sneakers
    [-2.35 * u, 0.35 * u].forEach((lx) => {
      targetCtx.beginPath();
      targetCtx.moveTo(lx, -7.2 * u);
      targetCtx.lineTo(lx + 2.15 * u, -7.2 * u);
      targetCtx.lineTo(lx + 1.92 * u, -1.25 * u);
      targetCtx.lineTo(lx + 0.18 * u, -1.25 * u);
      targetCtx.closePath();
      targetCtx.fillStyle = pal.trouser;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeCol;
      targetCtx.lineWidth = lw;
      targetCtx.stroke();
    });
    [-2.7 * u, 0.18 * u].forEach((sx) => {
      rRect(targetCtx, sx, -1.72 * u, 2.88 * u, 1.62 * u, 0.56 * u);
      targetCtx.fillStyle = pal.shoe;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeCol;
      targetCtx.lineWidth = lw * 0.8;
      targetCtx.stroke();
      targetCtx.fillStyle = pal.shoeAccent;
      targetCtx.fillRect(sx + 0.58 * u, -1.18 * u, 1.72 * u, 0.3 * u);
      targetCtx.fillStyle = pal.sole;
      rRect(targetCtx, sx + 0.15 * u, -0.52 * u, 2.58 * u, 0.4 * u, 0.2 * u);
      targetCtx.fill();
    });

    // 2. Broader Sculpted Athletic Arms (wider shoulder line + subtle taper + watch)
    [-5.6 * u, 3.72 * u].forEach((ax, idx) => {
      const isLeft = idx === 0;
      targetCtx.beginPath();
      targetCtx.moveTo(ax, -14.35 * u + breath);
      targetCtx.lineTo(ax + 1.88 * u, -14.35 * u + breath);
      targetCtx.lineTo(ax + (isLeft ? 1.68 * u : 1.78 * u), -8.35 * u + breath);
      targetCtx.lineTo(ax + (isLeft ? 0.1 * u : 0.2 * u), -8.35 * u + breath);
      targetCtx.closePath();
      targetCtx.fillStyle = isLeft ? pal.jacketLight : pal.jacket;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeCol;
      targetCtx.lineWidth = lw;
      targetCtx.stroke();

      if (isLeft) {
        targetCtx.fillStyle = '#cbd5e1';
        targetCtx.fillRect(ax + 0.16 * u, -9.1 * u + breath, 1.48 * u, 0.46 * u);
        targetCtx.fillStyle = '#0f172a';
        targetCtx.fillRect(ax + 0.58 * u, -9.05 * u + breath, 0.55 * u, 0.36 * u);
      }

      rRect(targetCtx, ax + 0.18 * u, -8.5 * u + breath, 1.52 * u, 1.45 * u, 0.52 * u);
      targetCtx.fillStyle = pal.skin;
      targetCtx.fill();
      targetCtx.strokeStyle = strokeCol;
      targetCtx.lineWidth = lw * 0.72;
      targetCtx.stroke();
    });

    // 3. Broad-Shouldered Masculine V-Tapered Torso
    const torsoGrad = targetCtx.createLinearGradient(-4.35 * u, -14.85 * u + breath, 4.35 * u, -6.5 * u + breath);
    torsoGrad.addColorStop(0, pal.jacketLight);
    torsoGrad.addColorStop(0.55, pal.jacket);
    torsoGrad.addColorStop(1, pal.jacketDark);

    targetCtx.beginPath();
    targetCtx.moveTo(-4.35 * u, -14.45 * u + breath);
    targetCtx.quadraticCurveTo(0, -15.2 * u + breath, 4.35 * u, -14.45 * u + breath);
    targetCtx.lineTo(3.45 * u, -6.9 * u + breath);
    targetCtx.quadraticCurveTo(0, -6.45 * u + breath, -3.45 * u, -6.9 * u + breath);
    targetCtx.closePath();
    targetCtx.fillStyle = torsoGrad;
    targetCtx.fill();
    targetCtx.strokeStyle = strokeCol;
    targetCtx.lineWidth = lw;
    targetCtx.stroke();

    // Subtle chest/shoulder structure shading
    targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    targetCtx.lineWidth = Math.max(0.85, 0.18 * u);
    targetCtx.beginPath();
    targetCtx.moveTo(-4.0 * u, -14.2 * u + breath);
    targetCtx.lineTo(-1.6 * u, -14.55 * u + breath);
    targetCtx.moveTo(4.0 * u, -14.2 * u + breath);
    targetCtx.lineTo(1.6 * u, -14.55 * u + breath);
    targetCtx.stroke();

    if (pal.style === 'hoodie') {
      targetCtx.fillStyle = pal.lapel;
      rRect(targetCtx, -2.4 * u, -15.05 * u + breath, 4.8 * u, 1.3 * u, 0.48 * u);
      targetCtx.fill();
      // Fitted white crew tee + sleek silver chain
      targetCtx.fillStyle = pal.shirt;
      targetCtx.beginPath();
      targetCtx.moveTo(-1.55 * u, -14.45 * u + breath);
      targetCtx.lineTo(1.55 * u, -14.45 * u + breath);
      targetCtx.lineTo(0, -11.2 * u + breath);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.strokeStyle = '#e2e8f0';
      targetCtx.lineWidth = Math.max(0.9, 0.21 * u);
      targetCtx.beginPath();
      targetCtx.arc(0, -13.95 * u + breath, 1.15 * u, 0.15, Math.PI - 0.15);
      targetCtx.stroke();
      rRect(targetCtx, -2.5 * u, -9.5 * u + breath, 5.0 * u, 2.05 * u, 0.48 * u);
      targetCtx.fillStyle = pal.jacketDark;
      targetCtx.fill();
    } else {
      targetCtx.fillStyle = pal.shirt;
      targetCtx.beginPath();
      targetCtx.moveTo(-1.55 * u, -14.75 * u + breath);
      targetCtx.lineTo(1.55 * u, -14.75 * u + breath);
      targetCtx.lineTo(0, -9.9 * u + breath);
      targetCtx.closePath();
      targetCtx.fill();

      targetCtx.fillStyle = pal.tie;
      targetCtx.beginPath();
      targetCtx.moveTo(-0.4 * u, -14.45 * u + breath);
      targetCtx.lineTo(0.4 * u, -14.45 * u + breath);
      targetCtx.lineTo(0.5 * u, -10.9 * u + breath);
      targetCtx.lineTo(0, -10.1 * u + breath);
      targetCtx.lineTo(-0.5 * u, -10.9 * u + breath);
      targetCtx.closePath();
      targetCtx.fill();

      // Tailored peaked blazer lapels
      targetCtx.strokeStyle = pal.lapel;
      targetCtx.lineWidth = Math.max(1.0, 0.26 * u);
      targetCtx.beginPath();
      targetCtx.moveTo(-1.75 * u, -14.55 * u + breath);
      targetCtx.lineTo(-2.5 * u, -12.6 * u + breath);
      targetCtx.lineTo(-0.52 * u, -10.05 * u + breath);
      targetCtx.moveTo(1.75 * u, -14.55 * u + breath);
      targetCtx.lineTo(2.5 * u, -12.6 * u + breath);
      targetCtx.lineTo(0.52 * u, -10.05 * u + breath);
      targetCtx.stroke();

      // Crisp pocket square accent
      targetCtx.fillStyle = pal.lapel;
      targetCtx.fillRect(1.55 * u, -12.25 * u + breath, 1.15 * u, 0.34 * u);

      targetCtx.fillStyle = pal.belt;
      targetCtx.fillRect(-3.45 * u, -7.5 * u + breath, 6.9 * u, 1.0 * u);
      targetCtx.fillStyle = pal.buckle;
      targetCtx.fillRect(-0.65 * u, -7.45 * u + breath, 1.3 * u, 0.9 * u);
    }

    // 4. Neck & Handsome Symmetrical Masculine Head
    const headY = -19.45 * u + breath;
    drawMascotHeadFront(targetCtx, u, headY, pal, blink, sadness, strokeCol, lw);
  }

  // Sleek Vector Graduation Mortarboard perched on head on YR 4 pedestal & joyfully tossed on leap (x: 3360..3940)
  if (!opts.noFX && curScrollX >= 3360 && curScrollX <= 3940) {
    const drop = smoothstep(3360, 3470, curScrollX);
    const toss = smoothstep(3620, 3940, curScrollX);
    const capFade = 1 - smoothstep(3840, 3940, curScrollX);
    const capY = -25.4 * u - (1 - drop) * 46 - Math.sin(toss * Math.PI) * 96 - toss * 14;
    const capX = toss * 48;
    targetCtx.save();
    targetCtx.globalAlpha = capFade;
    targetCtx.translate(capX, capY);
    targetCtx.rotate(toss * Math.PI * 1.65);
    targetCtx.fillStyle = '#0f172a';
    targetCtx.strokeStyle = '#38bdf8';
    targetCtx.lineWidth = Math.max(1, 0.24 * u);
    rRect(targetCtx, -3.0 * u, 0.1 * u, 6.0 * u, 1.8 * u, 0.45 * u);
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.beginPath();
    targetCtx.moveTo(0, -1.5 * u);
    targetCtx.lineTo(5.3 * u, 0.2 * u);
    targetCtx.lineTo(0, 1.6 * u);
    targetCtx.lineTo(-5.3 * u, 0.2 * u);
    targetCtx.closePath();
    targetCtx.fillStyle = '#1e293b';
    targetCtx.fill();
    targetCtx.stroke();
    targetCtx.strokeStyle = '#facc15';
    targetCtx.lineWidth = Math.max(1.2, 0.28 * u);
    targetCtx.beginPath();
    targetCtx.moveTo(0, 0.1 * u);
    targetCtx.lineTo(4.3 * u, 0.4 * u);
    targetCtx.lineTo(4.6 * u + Math.sin(curFrame * 0.25) * 0.6 * u, 3.0 * u);
    targetCtx.stroke();
    targetCtx.fillStyle = '#facc15';
    targetCtx.beginPath();
    targetCtx.arc(4.6 * u + Math.sin(curFrame * 0.25) * 0.6 * u, 3.2 * u, 0.52 * u, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  }

  targetCtx.restore();
}