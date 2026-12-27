/* Shared 2D canvas drawing helpers and QR script constants. */

export const QR_SCRIPT_SRC =
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";

// The browser refuses the file if it changes: sign-in tokens live on this site.
export const QR_SCRIPT_INTEGRITY =
  "sha512-CNgIRecGo7nphbeZ04Sc13ka07paqdeTu0WR1IM4kNcpmBAUSHSQX0FslNhTDadL4O5SAGapGt4FodqL8My0mA==";

export function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | null,
  stroke: string | null = null,
  lw = 2,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function textFit(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  max: number,
  font: string,
  color: string,
  align: CanvasTextAlign = "left",
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  let t = s || "";
  while (t.length && ctx.measureText(t).width > max) t = t.slice(0, -1);
  if (t !== (s || "") && t.length > 2) t = t.slice(0, -1) + "…";
  ctx.fillText(t, x, y);
}

export function wrap(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  max: number,
  lineHeight: number,
  font: string,
  color: string,
  maxLines = 2,
) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  let lines: string[] = [];
  let line = "";
  for (const word of (s || "").split(/\s+/).filter(Boolean)) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines);
    let last = lines[maxLines - 1];
    while (last.length && ctx.measureText(last + "…").width > max) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = last + "…";
  }
  lines.forEach((t, i) => ctx.fillText(t, x, y + i * lineHeight));
}

/** Generates a QR code canvas via the global `QRCode` library (qrcodejs). */
export function renderQrCanvas(value: string, size: number, colorDark = "#071b18"): Promise<HTMLCanvasElement | null> {
  return new Promise((resolve) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const QRCode = (window as any).QRCode;
    if (typeof QRCode === "undefined") return resolve(null);

    const holder = document.createElement("div");
    holder.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(holder);

    new QRCode(holder, {
      text: value,
      width: size,
      height: size,
      colorDark,
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M,
    });

    setTimeout(() => {
      const c = holder.querySelector("canvas") as HTMLCanvasElement | null;
      const im = holder.querySelector("img") as HTMLImageElement | null;
      let out: HTMLCanvasElement | null = null;
      if (c) {
        out = c;
      } else if (im && im.complete) {
        const copy = document.createElement("canvas");
        copy.width = size;
        copy.height = size;
        copy.getContext("2d")!.drawImage(im, 0, 0, size, size);
        out = copy;
      }
      holder.remove();
      resolve(out);
    }, 150);
  });
}
