"use client";

import { useState } from "react";
import Script from "next/script";
import { Download } from "lucide-react";
import { QR_SCRIPT_INTEGRITY, QR_SCRIPT_SRC, renderQrCanvas, rr, textFit } from "@/lib/canvas";
import { personaLabel, profileInitials, type Profile } from "@/lib/supabase";

const W = 1080;
const H = 1350;

function loadCorsImage(url: string, timeoutMs = 5000): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      resolve(null);
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/** A horizontal slice of the card: how tall it is and how to draw it at a given top edge. */
type Block = { height: number; drop?: number; draw: (top: number) => void };

function splitLines(ctx: CanvasRenderingContext2D, text: string, font: string, max: number, maxLines: number): string[] {
  ctx.font = font;
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/.{2}$/, "")}…`;
  }
  return lines;
}

/** Chip labels arranged in centred rows. */
function chipRows(ctx: CanvasRenderingContext2D, labels: string[], font: string, max: number, maxRows: number) {
  ctx.font = font;
  const rows: { label: string; width: number }[][] = [[]];
  let used = 0;
  for (const label of labels) {
    const width = Math.min(ctx.measureText(label).width + 44, max);
    if (used + width > max && rows[rows.length - 1].length) {
      if (rows.length === maxRows) break;
      rows.push([]);
      used = 0;
    }
    rows[rows.length - 1].push({ label, width });
    used += width + 14;
  }
  return rows.filter((row) => row.length);
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  profile: Profile,
  shareUrl: string,
  avatar: HTMLImageElement | null,
  qr: HTMLCanvasElement | null,
) {
  const css = getComputedStyle(document.documentElement);
  const displayFont = css.getPropertyValue("--font-anton").trim() || "Impact, sans-serif";
  const sansFont = css.getPropertyValue("--font-manrope").trim() || "Arial, sans-serif";
  const monoFont = css.getPropertyValue("--font-jetbrains").trim() || "monospace";
  const mid = W / 2;
  const inner = 820;

  // Background and grid
  ctx.fillStyle = "#0b0b0d";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let x = 72; x < W; x += 72) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 72; y < H; y += 72) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, "#7c5cff");
  grad.addColorStop(1, "#d6f94f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 14);

  ctx.textAlign = "left";
  ctx.fillStyle = "#f6f5f2";
  ctx.font = `400 54px ${displayFont}`;
  ctx.fillText("KNOWVY", 72, 108);
  rr(ctx, W - 294, 62, 222, 48, 24, "rgba(214,249,79,0.14)", "rgba(214,249,79,0.5)", 2);
  textFit(ctx, "MEMBER CARD", W - 183, 93, 200, `600 18px ${monoFont}`, "#d6f94f", "center");

  rr(ctx, 64, 156, W - 128, 860, 40, "#131317", "rgba(255,255,255,0.14)", 2);

  const centred = (text: string, y: number, font: string, color: string, max = inner) =>
    textFit(ctx, text, mid, y, max, font, color, "center");
  const paragraph = (text: string, font: string, color: string, lineHeight: number, maxLines: number, drop?: number): Block => {
    const lines = splitLines(ctx, text, font, inner, maxLines);
    return {
      height: lines.length * lineHeight,
      drop,
      draw: (top) => lines.forEach((line, i) => centred(line, top + lineHeight * (i + 0.75), font, color)),
    };
  };
  const chipBlock = (labels: string[], maxRows: number, accent: boolean, drop?: number): Block => {
    const font = `600 24px ${sansFont}`;
    const rows = chipRows(ctx, labels, font, inner, maxRows);
    return {
      height: rows.length * 52 + (rows.length - 1) * 14,
      drop,
      draw: (top) =>
        rows.forEach((row, r) => {
          let x = mid - (row.reduce((sum, c) => sum + c.width, 0) + 14 * (row.length - 1)) / 2;
          const y = top + r * 66;
          for (const chip of row) {
            rr(ctx, x, y, chip.width, 52, 26, accent ? "rgba(124,92,255,0.22)" : "#1b1b20", accent ? "#7c5cff" : "rgba(255,255,255,0.16)", 1.5);
            textFit(ctx, chip.label, x + chip.width / 2, y + 35, chip.width - 30, font, "#f6f5f2", "center");
            x += chip.width + 14;
          }
        }),
    };
  };
  const labelled = (label: string, text: string, drop: number): Block => ({
    height: 66,
    drop,
    draw: (top) => {
      centred(label, top + 18, `500 18px ${monoFont}`, "#9997a3");
      centred(text, top + 56, `600 30px ${sansFont}`, "#f6f5f2");
    },
  });

  // Fewer details get a bigger photo, so a short profile still fills the card.
  const extras = [profile.bio, profile.experience.length, profile.education.length, profile.projects.length].filter(Boolean).length;
  const size = extras >= 3 ? 190 : extras >= 1 ? 250 : 320;

  const blocks: Block[] = [
    {
      height: size,
      draw: (top) => {
        const x = mid - size / 2;
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, top, size, size, size / 5);
        ctx.clip();
        if (avatar) {
          const side = Math.min(avatar.naturalWidth, avatar.naturalHeight);
          ctx.drawImage(avatar, (avatar.naturalWidth - side) / 2, (avatar.naturalHeight - side) / 2, side, side, x, top, size, size);
        } else {
          ctx.fillStyle = "rgba(124,92,255,0.28)";
          ctx.fillRect(x, top, size, size);
          ctx.textBaseline = "middle";
          centred(profileInitials(profile.full_name, profile.username), top + size / 2 + 4, `700 ${size / 3}px ${sansFont}`, "#f6f5f2");
          ctx.textBaseline = "alphabetic";
        }
        ctx.restore();
        rr(ctx, x, top, size, size, size / 5, null, "#7c5cff", 5);
      },
    },
    {
      height: 118,
      draw: (top) => {
        centred((profile.full_name || profile.username || "Member").toUpperCase(), top + 70, `400 76px ${displayFont}`, "#f6f5f2");
        centred([`@${profile.username}`, profile.city].filter(Boolean).join("  ·  "), top + 112, `500 26px ${monoFont}`, "#d6f94f");
      },
    },
  ];
  if (profile.headline) blocks.push(paragraph(profile.headline, `500 32px ${sansFont}`, "#e4e2ea", 44, 2));
  if (profile.personas.length) blocks.push(chipBlock(profile.personas.map(personaLabel), 1, true));
  const job = profile.experience[0];
  if (job) blocks.push(labelled("EXPERIENCE", [job.title, job.company].filter(Boolean).join(" · "), 2));
  const study = profile.education[0];
  if (study) blocks.push(labelled("EDUCATION", [study.degree, study.school].filter(Boolean).join(" · "), 3));
  if (profile.bio) blocks.push(paragraph(profile.bio, `400 26px ${sansFont}`, "#9997a3", 38, 3, 4));
  if (profile.skills.length) blocks.push(chipBlock(profile.skills.slice(0, 10), 2, false));
  const projects = profile.projects.map((p) => p.name).filter(Boolean);
  if (projects.length) blocks.push(labelled("PROJECTS", projects.slice(0, 3).join(" · "), 5));

  // Stack the blocks, leaving out the least important if they do not fit, then centre the stack.
  const top = 184;
  const room = 804;
  const total = () => blocks.reduce((sum, b) => sum + b.height, 0) + 16 * (blocks.length - 1);
  while (total() > room && blocks.some((b) => b.drop)) {
    const least = blocks.reduce((a, b) => ((b.drop ?? 0) > (a.drop ?? 0) ? b : a));
    blocks.splice(blocks.indexOf(least), 1);
  }
  const gap = Math.min(48, 16 + Math.max(0, room - total()) / Math.max(1, blocks.length - 1));
  let y = top + Math.max(0, room - (total() + (gap - 16) * (blocks.length - 1))) / 2;
  for (const block of blocks) {
    block.draw(y);
    y += block.height + gap;
  }

  // Footer with QR code
  rr(ctx, 64, 1052, W - 128, 232, 36, "#1b1b20", "rgba(255,255,255,0.14)", 2);
  rr(ctx, 104, 1084, 168, 168, 22, "#ffffff");
  if (qr) ctx.drawImage(qr, 118, 1098, 140, 140);
  textFit(ctx, "SCAN TO CONNECT", 314, 1138, 640, `500 20px ${monoFont}`, "#d6f94f");
  textFit(ctx, shareUrl.replace(/^https?:\/\//, ""), 314, 1190, 640, `600 30px ${sansFont}`, "#f6f5f2");
  textFit(ctx, "KNOWVY COMMUNITY · INDIA", 314, 1236, 640, `500 20px ${monoFont}`, "#9997a3");
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export PNG."));
    }, "image/png");
  });
}

export function ProfileCardButton({ profile }: { profile: Profile }) {
  const [qrReady, setQrReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; ok?: boolean }>();

  const enabled = Boolean(profile.is_public && profile.username);

  async function download() {
    if (!enabled || !profile.username) return;
    setBusy(true);
    setStatus(undefined);

    try {
      await document.fonts.ready;
      const shareUrl = `${window.location.origin}/u/${profile.username}`;
      const qr = qrReady ? await renderQrCanvas(shareUrl, 180, "#0b0b0d") : null;
      const avatar = profile.avatar_url ? await loadCorsImage(profile.avatar_url) : null;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable in this browser.");

      drawCard(ctx, profile, shareUrl, avatar, qr);

      let blob: Blob;
      try {
        blob = await canvasToPngBlob(canvas);
      } catch {
        // Fallback if an external photo (e.g. Google avatar) tainted the canvas.
        drawCard(ctx, profile, shareUrl, null, qr);
        blob = await canvasToPngBlob(canvas);
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = `knowvy-${profile.username}.png`;
      a.href = url;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus({
        text: qr
          ? "Profile card downloaded (1080×1350 PNG)."
          : "Downloaded, though the QR script is still loading. Try again in a moment.",
        ok: Boolean(qr),
      });
    } catch {
      setStatus({ text: "Could not create your profile card. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {enabled && (
        <Script
          src={QR_SCRIPT_SRC}
          integrity={QR_SCRIPT_INTEGRITY}
          crossOrigin="anonymous"
          strategy="afterInteractive"
          onReady={() => setQrReady(true)}
        />
      )}
      <button
        type="button"
        disabled={!enabled || busy}
        onClick={() => void download()}
        className="u-btn u-btn-ghost h-10 w-full px-5 text-xs disabled:opacity-50"
      >
        <Download size={14} />
        {busy ? "Generating card…" : "Download my card"}
      </button>
      {status && (
        <p role="status" className={`text-xs ${status.ok ? "text-[var(--ok)]" : "text-[var(--danger)]"}`}>
          {status.text}
        </p>
      )}
    </div>
  );
}
