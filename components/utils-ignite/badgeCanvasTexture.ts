import QRCode from 'qrcode';
import { EVENT_INFO } from '../data-ignite/eventData';
import { BadgeTemplateId } from './cardGenerator';

export interface BadgeRenderParams {
  name: string;
  bannerLabel: string;
  designation: string;
  badgeTemplate: BadgeTemplateId;
  linkedin: string;
  instagram: string;
  photoDataUrl: string;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapUppercaseLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['YOUR FULL NAME'];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function drawBadgeFrontCanvas(
  canvas: HTMLCanvasElement,
  params: BadgeRenderParams,
  pixelRatio = 1,
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback to system fonts if FontFaceSet rejects
    }
  }

  const W = 760;
  const H = 1180;
  const scale = Math.max(1, pixelRatio);
  const targetW = Math.round(W * scale);
  const targetH = Math.round(H * scale);
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const template = params.badgeTemplate;

  // 1. White portrait card background across all designs
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (template === 'halftone-blue') {
    ctx.fillStyle = 'rgba(59, 102, 245, 0.16)';
    for (let x = 24; x < W; x += 22) {
      for (let y = 24; y < 220; y += 22) {
        const radius = Math.max(1.5, ((220 - y) / 220) * 4.5);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 940; y < H - 70; y += 22) {
        const radius = Math.max(1.5, ((y - 940) / 180) * 4.2);
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (template === 'frost-lavender') {
    const topGlow = ctx.createRadialGradient(130, 120, 20, 130, 120, 390);
    topGlow.addColorStop(0, 'rgba(199, 214, 254, 0.72)');
    topGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, 520);

    const botGlow = ctx.createRadialGradient(W - 110, H - 180, 20, W - 110, H - 180, 390);
    botGlow.addColorStop(0, 'rgba(220, 230, 254, 0.78)');
    botGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = botGlow;
    ctx.fillRect(0, 620, W, 560);
  } else {
    ctx.strokeStyle = '#DCE5FE';
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 36);
    ctx.stroke();
  }

  // 2. Top punch slot
  drawRoundedRectPath(ctx, W / 2 - 48, 28, 96, 16, 8);
  ctx.fillStyle = '#E8EEF9';
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Top Header: Microsoft Ignite //localhost Bhopal
  ctx.textBaseline = 'middle';
  const headerPrefix = 'Microsoft Ignite ';
  const headerMid = '//localhost ';
  const headerSuffix = 'Bhopal';
  ctx.font = '800 30px "Outfit", sans-serif';
  const prefixW = ctx.measureText(headerPrefix).width;
  ctx.font = '700 28px "JetBrains Mono", monospace';
  const midW = ctx.measureText(headerMid).width;
  ctx.font = '800 30px "Outfit", sans-serif';
  const suffixW = ctx.measureText(headerSuffix).width;
  let headerCursorX = (W - (prefixW + midW + suffixW)) / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#111216';
  ctx.font = '800 30px "Outfit", sans-serif';
  ctx.fillText(headerPrefix, headerCursorX, 82);
  headerCursorX += prefixW;

  ctx.fillStyle = '#3B66F5';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(headerMid, headerCursorX, 82);
  headerCursorX += midW;

  ctx.fillStyle = '#111216';
  ctx.font = '800 30px "Outfit", sans-serif';
  ctx.fillText(headerSuffix, headerCursorX, 82);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#3B66F5';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('2027', W / 2, 118);

  // 4. Portrait Photo Container (rounded frame, object-fit cover, original photo preserved)
  const photoSize = 264;
  const photoX = (W - photoSize) / 2;
  const photoY = 152;

  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoSize, photoSize, 32);
  ctx.clip();

  if (params.photoDataUrl) {
    try {
      const img = await loadImageElement(params.photoDataUrl);
      const scale = Math.max(photoSize / img.width, photoSize / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = photoX + (photoSize - drawW) / 2;
      const drawY = photoY + (photoSize - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } catch {
      ctx.fillStyle = '#F3F6FF';
      ctx.fillRect(photoX, photoY, photoSize, photoSize);
    }
  } else {
    ctx.fillStyle = '#F3F6FF';
    ctx.fillRect(photoX, photoY, photoSize, photoSize);
    ctx.fillStyle = '#3B66F5';
    ctx.textAlign = 'center';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PORTRAIT PHOTO', W / 2, photoY + photoSize / 2 - 12);
    ctx.fillStyle = '#475569';
    ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Upload JPG / PNG / WEBP', W / 2, photoY + photoSize / 2 + 16);
  }
  ctx.restore();

  drawRoundedRectPath(ctx, photoX, photoY, photoSize, photoSize, 32);
  ctx.strokeStyle = template === 'halftone-blue' ? '#3B66F5' : '#DCE5FE';
  ctx.lineWidth = 4;
  ctx.stroke();

  // 5. Horizontal Electric Blue Role Banner
  const bannerY = photoY + photoSize + 32;
  const bannerH = 92;
  const bannerGrad = ctx.createLinearGradient(0, bannerY, W, bannerY);
  if (template === 'frost-lavender') {
    bannerGrad.addColorStop(0, '#2751E2');
    bannerGrad.addColorStop(0.55, '#3B66F5');
    bannerGrad.addColorStop(1, '#5D84F8');
  } else {
    bannerGrad.addColorStop(0, '#264EDB');
    bannerGrad.addColorStop(0.5, '#3B66F5');
    bannerGrad.addColorStop(1, '#264EDB');
  }
  ctx.fillStyle = bannerGrad;
  ctx.fillRect(0, bannerY, W, bannerH);

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 50px "Outfit", sans-serif';
  ctx.fillText(params.bannerLabel.toUpperCase(), W / 2, bannerY + bannerH / 2 + 2);

  // 6. Bold Uppercase Participant Name & Socials
  const nameStartY = bannerY + bannerH + 62;
  ctx.font = '800 44px "Outfit", sans-serif';
  const nameText = params.name.trim() || 'YOUR FULL NAME';
  const nameLines = wrapUppercaseLines(ctx, nameText, W - 120, 3);
  ctx.fillStyle = params.name.trim() ? '#111216' : '#94A3B8';
  ctx.textAlign = 'center';

  nameLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, nameStartY + idx * 52);
  });

  const afterNameY = nameStartY + nameLines.length * 52 + 8;
  ctx.fillStyle = '#3B66F5';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText(params.designation.toUpperCase(), W / 2, afterNameY);

  const socialItems = [params.linkedin, params.instagram].filter(Boolean);
  if (socialItems.length > 0) {
    ctx.fillStyle = '#334155';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(socialItems.join('  ·  '), W / 2, afterNameY + 30, W - 96);
  }

  // 7. Scannable QR Code (bottom-right) + Compact Event Metadata (bottom-left)
  const footerTop = 898;
  const qrSize = 128;
  const qrX = W - qrSize - 44;
  const qrY = footerTop - qrSize - 18;

  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, EVENT_INFO.urls.knowvyLinktree, {
      width: qrSize,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#111216', light: '#FFFFFF' },
    });
    drawRoundedRectPath(ctx, qrX - 8, qrY - 8, qrSize + 16, qrSize + 16, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#DCE5FE';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
  } catch {
    ctx.strokeStyle = '#111216';
    ctx.strokeRect(qrX, qrY, qrSize, qrSize);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#111216';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('IN-PERSON · BHOPAL, INDIA', 46, qrY + qrSize - 34);
  ctx.fillStyle = '#475569';
  ctx.font = '500 14px "JetBrains Mono", monospace';
  ctx.fillText('linktr.ee/knowvy', 46, qrY + qrSize - 8);

  // 8. Compact Date & Venue Panel
  drawRoundedRectPath(ctx, 42, footerTop, W - 84, 152, 24);
  ctx.fillStyle = '#111216';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#A5B8FC';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText('SUNDAY · 17 JANUARY 2027', 70, footerTop + 38);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 26px "Outfit", sans-serif';
  ctx.fillText('12:00 PM – 4:00 PM IST', 70, footerTop + 76);

  ctx.fillStyle = '#DCE5FE';
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Sheryians HQ, Bhopal', 70, footerTop + 114);

  // Electric blue accent pill on right
  drawRoundedRectPath(ctx, W - 186, footerTop + 34, 118, 84, 18);
  ctx.fillStyle = '#3B66F5';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Outfit", sans-serif';
  ctx.fillText('17', W - 127, footerTop + 68);
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('JAN 2027', W - 127, footerTop + 98);

  // 9. Bottom Knowvy · Global AI Community · Sheryians Logos Strip
  const stripH = 84;
  const stripY = H - stripH;
  const stripCenterY = stripY + stripH / 2;
  ctx.fillStyle = '#F7F9FF';
  ctx.fillRect(0, stripY, W, stripH);
  ctx.strokeStyle = '#E6ECFC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, stripY);
  ctx.lineTo(W, stripY);
  ctx.stroke();

  const [knowvyImg, gaicImg, sheryiansImg] = await Promise.all([
    loadImageElement('/assets/kn-logo.png').catch(() => null),
    loadImageElement('/assets/global-ai-community-logo.svg').catch(() => null),
    loadImageElement('/assets/sheryians-logo-dark.png').catch(() => null),
  ]);

  const knowvyH = 44;
  const knowvyW = knowvyImg && knowvyImg.height > 0
    ? (knowvyImg.width / knowvyImg.height) * knowvyH
    : 132;
  const gaicH = 40;
  const gaicW = gaicImg && gaicImg.height > 0
    ? (gaicImg.width / gaicImg.height) * gaicH
    : 157;
  const sheryiansH = 42;
  const sheryiansW = sheryiansImg && sheryiansImg.height > 0
    ? (sheryiansImg.width / sheryiansImg.height) * sheryiansH
    : 186;

  const divGap = 28;
  const footerTotalW = knowvyW + divGap * 2 + 1.5 + gaicW + divGap * 2 + 1.5 + sheryiansW;
  let fx = (W - footerTotalW) / 2;

  if (knowvyImg) {
    ctx.drawImage(knowvyImg, fx, stripCenterY - knowvyH / 2, knowvyW, knowvyH);
  } else {
    ctx.fillStyle = '#111216';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 18px "Outfit", sans-serif';
    ctx.fillText('Knowvy', fx, stripCenterY);
  }
  fx += knowvyW + divGap;

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(fx, stripCenterY - 18, 1.5, 36);
  fx += 1.5 + divGap;

  if (gaicImg) {
    ctx.drawImage(gaicImg, fx, stripCenterY - gaicH / 2, gaicW, gaicH);
  } else {
    ctx.fillStyle = '#111216';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px "Outfit", sans-serif';
    ctx.fillText('Global AI Community', fx, stripCenterY);
  }
  fx += gaicW + divGap;

  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(fx, stripCenterY - 18, 1.5, 36);
  fx += 1.5 + divGap;

  if (sheryiansImg) {
    ctx.drawImage(sheryiansImg, fx, stripCenterY - sheryiansH / 2, sheryiansW, sheryiansH);
  } else {
    ctx.fillStyle = '#111216';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '700 16px "Outfit", sans-serif';
    ctx.fillText('Sheryians', fx, stripCenterY);
  }
}

export async function drawBadgeBackCanvas(
  canvas: HTMLCanvasElement,
): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }

  const W = 760;
  const H = 1180;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#111216';
  ctx.fillRect(0, 0, W, H);

  // Electric blue halftone dots motif
  ctx.fillStyle = 'rgba(59, 102, 245, 0.28)';
  for (let gx = 32; gx < W; gx += 28) {
    for (let gy = 32; gy < H; gy += 28) {
      ctx.beginPath();
      ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#3B66F5';
  ctx.fillRect(0, 445, W, 118);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Outfit", sans-serif';
  ctx.fillText('Microsoft Ignite //localhost Bhopal', W / 2, 330);
  ctx.fillStyle = '#A5B8FC';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText('2027', W / 2, 382);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Outfit", sans-serif';
  ctx.fillText('SUNDAY, 17 JANUARY 2027', W / 2, 504);

  ctx.fillStyle = '#DCE5FE';
  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('12:00 PM – 4:00 PM IST · Sheryians HQ, Bhopal', W / 2, 628);
  ctx.fillStyle = '#A5B8FC';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText('Knowvy Technologies × Global AI Community', W / 2, 672);

  const qrSize = 156;
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, EVENT_INFO.urls.knowvyLinktree, {
      width: qrSize,
      margin: 1,
      color: { dark: '#111216', light: '#FFFFFF' },
    });
    drawRoundedRectPath(ctx, W / 2 - 90, 740, 180, 180, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.drawImage(qrCanvas, W / 2 - qrSize / 2, 752, qrSize, qrSize);
  } catch {
    // ignore
  }
}

export function drawLanyardStrapCanvas(canvas: HTMLCanvasElement): void {
  const W = 256;
  const H = 1024;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep ink woven strap base
  ctx.fillStyle = '#111216';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < H; y += 6) {
    ctx.fillRect(0, y, W, 2);
  }

  // Electric blue & light-blue woven side stripes
  const stripeGrad = ctx.createLinearGradient(0, 0, 0, H);
  stripeGrad.addColorStop(0, '#3B66F5');
  stripeGrad.addColorStop(0.5, '#A5B8FC');
  stripeGrad.addColorStop(1, '#3B66F5');

  ctx.fillStyle = stripeGrad;
  ctx.fillRect(14, 0, 16, H);
  ctx.fillRect(W - 30, 0, 16, H);

  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 20px "Outfit", sans-serif';
  for (const offset of [-256, 256]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('Microsoft Ignite //localhost Bhopal', offset, 0);
  }
  ctx.restore();
}

