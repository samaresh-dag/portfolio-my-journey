/**
 * Pure Math, Color Interpolation & Canvas Geometry Helpers.
 */
/* ---------------------------------------------------------
         2. MATH & COLOR UTILITIES
         --------------------------------------------------------- */
      function clamp01(v) {
        return Math.max(0, Math.min(1, v));
      }

      function smoothstep(a, b, x) {
        const t = clamp01((x - a) / (b - a));
        return t * t * (3 - 2 * t);
      }

      function hexToRgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }

      function lerpHex(a, b, t) {
        const ra = hexToRgb(a);
        const rb = hexToRgb(b);
        const r = Math.round(ra[0] + (rb[0] - ra[0]) * t);
        const g = Math.round(ra[1] + (rb[1] - ra[1]) * t);
        const bl = Math.round(ra[2] + (rb[2] - ra[2]) * t);
        return `rgb(${r},${g},${bl})`;
      }

      function rRect(c, x, y, w, h, r) {
        const rr = Math.min(r, w / 2, h / 2);
        c.beginPath();
        c.moveTo(x + rr, y);
        c.lineTo(x + w - rr, y);
        c.quadraticCurveTo(x + w, y, x + w, y + rr);
        c.lineTo(x + w, y + h - rr);
        c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        c.lineTo(x + rr, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - rr);
        c.lineTo(x, y + rr);
        c.quadraticCurveTo(x, y, x + rr, y);
        c.closePath();
      }

export { clamp01, smoothstep, hexToRgb, lerpHex, rRect };
