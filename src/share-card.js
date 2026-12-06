// Offline HTML5 2D Canvas Quote Card Generator & Multi-Platform Share Helper
// Strictly uses moTway8's #369369 light palette.

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, radius);
  } else {
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function drawLotusMark(ctx, cx, cy, scale, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;

  const angles = [-0.62, -0.32, 0, 0.32, 0.62];
  const lengths = [18 * scale, 22 * scale, 26 * scale, 22 * scale, 18 * scale];

  angles.forEach((ang, idx) => {
    ctx.save();
    ctx.rotate(ang);
    const len = lengths[idx];
    const w = 8.5 * scale;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-w, -len * 0.55, 0, -len);
    ctx.quadraticCurveTo(w, -len * 0.55, 0, 0);
    ctx.fill();
    ctx.restore();
  });

  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, 15 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderQuoteCardCanvas({ quote, author, subtitle = 'Mindful Reflection' }) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Calming Light Gradient Canvas Background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#F4FAF7');
  bgGrad.addColorStop(0.5, '#E8F5EE');
  bgGrad.addColorStop(1, '#DCEFE5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Soft decorative ambient circles
  const glow1 = ctx.createRadialGradient(180, 200, 10, 180, 200, 380);
  glow1.addColorStop(0, 'rgba(54, 147, 105, 0.16)');
  glow1.addColorStop(1, 'rgba(54, 147, 105, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(900, 1140, 10, 900, 1140, 420);
  glow2.addColorStop(0, 'rgba(54, 147, 105, 0.14)');
  glow2.addColorStop(1, 'rgba(54, 147, 105, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // 2. White Inner Sanctuary Card
  const cardX = 84;
  const cardY = 120;
  const cardW = W - cardX * 2;
  const cardH = H - cardY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(30, 41, 59, 0.08)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 52);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 52);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(54, 147, 105, 0.24)';
  ctx.stroke();

  // 3. Top Brand Pill inside Card
  const pillW = 290;
  const pillH = 62;
  const pillX = (W - pillW) / 2;
  const pillY = cardY + 72;

  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, 31);
  ctx.fillStyle = '#EBF6F1';
  ctx.fill();

  drawLotusMark(ctx, pillX + 48, pillY + 38, 0.9, '#369369');

  ctx.fillStyle = '#369369';
  ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('moTway8', pillX + 82, pillY + 32);

  // 4. Decorative Quote Mark
  ctx.fillStyle = 'rgba(54, 147, 105, 0.28)';
  ctx.font = '700 150px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('“', W / 2, pillY + 95);

  // 5. Adaptive Font Size & Wrapped Quote Text
  const maxTextWidth = cardW - 150;
  const cleanQuote = (quote || '').trim();
  let fontSize = 48;
  if (cleanQuote.length > 210) fontSize = 36;
  else if (cleanQuote.length > 150) fontSize = 40;
  else if (cleanQuote.length > 100) fontSize = 44;

  ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
  let lines = wrapTextLines(ctx, cleanQuote, maxTextWidth);
  while (lines.length > 10 && fontSize > 30) {
    fontSize -= 3;
    ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
    lines = wrapTextLines(ctx, cleanQuote, maxTextWidth);
  }

  const lineHeight = Math.round(fontSize * 1.52);
  const blockHeight = lines.length * lineHeight;
  const centerZoneTop = pillY + 215;
  const centerZoneBottom = cardY + cardH - 250;
  const startY = Math.max(
    centerZoneTop,
    centerZoneTop + (centerZoneBottom - centerZoneTop - blockHeight) / 2
  );

  ctx.fillStyle = '#1E293B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, startY + idx * lineHeight);
  });

  // 6. Author Attribution
  const authorY = Math.min(cardY + cardH - 195, startY + blockHeight + 54);
  ctx.fillStyle = '#369369';
  ctx.font = '700 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`— ${author || 'Timeless Wisdom'}`, W / 2, authorY);

  // 7. Divider & Subtitle Footer
  const dividerY = cardY + cardH - 120;
  ctx.beginPath();
  ctx.setLineDash([8, 8]);
  ctx.moveTo(cardX + 110, dividerY);
  ctx.lineTo(cardX + cardW - 110, dividerY);
  ctx.strokeStyle = 'rgba(54, 147, 105, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#526071';
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`${subtitle} • Mindful Motivation`, W / 2, cardY + cardH - 72);

  return canvas;
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.95);
  });
}

export async function shareQuoteCard({ quote, author, subtitle, nativeBridge, onToast }) {
  try {
    const canvas = renderQuoteCardCanvas({ quote, author, subtitle });
    const caption = `“${quote}”\n— ${author}\n\nShared via moTway8 🌿`;

    // 1. Android Native Share Sheet via FileProvider
    if (nativeBridge && typeof nativeBridge.shareQuoteImage === 'function') {
      const dataUrl = canvas.toDataURL('image/png');
      const ok = nativeBridge.shareQuoteImage(dataUrl, caption);
      if (ok) {
        if (onToast) onToast('Opening share sheet 🖼️');
        return;
      }
    }

    // 2. Web Share API Level 2 (Mobile/Supported Browsers)
    const blob = await canvasToBlob(canvas);
    if (blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      const file = new File([blob], 'motway8-quote.png', { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'moTway8 — Mindful Motivation',
          text: caption,
          files: [file]
        });
        if (onToast) onToast('Quote image shared 🌿');
        return;
      }
    }

    // 3. Clean Download Fallback (Desktop Preview)
    const downloadUrl = blob ? URL.createObjectURL(blob) : canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = 'motway8-quote.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (blob) {
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);
    }
    if (onToast) onToast('Quote card image saved 🖼️');
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    console.warn('Share quote image error:', err);
    if (onToast) onToast('Could not generate quote image');
  }
}
