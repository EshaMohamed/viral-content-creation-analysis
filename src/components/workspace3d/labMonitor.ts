import * as THREE from "three";

export interface LabMonitorState {
  scriptText: string;
  stageCode: string;
  stageLabel: string;
  progress: number; // 0..100
  expression: "idle" | "working" | "thinking" | "waiting" | "success" | "error";
  sceneCount: number;
  scanPhase: number; // 0..1
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return ["Waiting for script input…", "Open Script Studio to launch the AI pipeline."];
  const words = cleaned.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export class LabMonitorTexture {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D | null;
  private lastSignature = "";

  constructor(width = 512, height = 320) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext("2d");
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.draw({
      scriptText: "",
      stageCode: "STANDBY",
      stageLabel: "AI Lab Ready",
      progress: 0,
      expression: "idle",
      sceneCount: 0,
      scanPhase: 0,
    });
  }

  public draw(state: LabMonitorState): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const bucketScan = Math.round(state.scanPhase * 12);
    const sig = `${state.stageCode}|${state.stageLabel}|${Math.round(state.progress)}|${state.expression}|${state.sceneCount}|${state.scriptText.slice(0, 120)}|${bucketScan}`;
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;

    const w = this.canvas.width;
    const h = this.canvas.height;

    const accent =
      state.expression === "error"
        ? "#FF5252"
        : state.expression === "success"
          ? "#F5F5F5"
          : state.expression === "waiting"
            ? "#FF7A59"
            : state.expression === "thinking"
              ? "#FF4569"
              : "#FF1744";

    // Crisp Obsidian Black screen background
    ctx.fillStyle = "#090909";
    ctx.fillRect(0, 0, w, h);

    // Subtle crimson-tinted hairline grid
    ctx.strokeStyle = "rgba(255, 23, 68, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Header bar
    ctx.fillStyle = "#141012";
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 50, w, 2);

    ctx.beginPath();
    ctx.arc(24, 26, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#F5F5F5";
    ctx.font = "600 18px ui-monospace, SFMono-Regular, monospace";
    ctx.fillText(state.stageCode, 42, 32);

    ctx.fillStyle = accent;
    ctx.font = "600 18px ui-monospace, SFMono-Regular, monospace";
    const pctText = `${Math.max(0, Math.min(100, Math.round(state.progress)))}%`;
    const pctWidth = ctx.measureText(pctText).width;
    ctx.fillText(pctText, w - pctWidth - 20, 32);

    // Stage label
    ctx.fillStyle = "#B8B8BE";
    ctx.font = "500 15px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(state.stageLabel.slice(0, 46), 22, 82);

    // Script terminal card
    ctx.fillStyle = "#111012";
    ctx.strokeStyle = "rgba(255, 23, 68, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(20, 98, w - 40, 152);
    ctx.strokeRect(20, 98, w - 40, 152);

    ctx.font = "400 16px ui-monospace, SFMono-Regular, monospace";
    const lines = wrapTextLines(ctx, state.scriptText, w - 74, 5);
    ctx.fillStyle = state.scriptText.trim() ? "#F5F5F5" : "#73737A";
    lines.forEach((line, idx) => {
      ctx.fillText(line, 34, 128 + idx * 24);
    });

    // Live crimson scan highlight line when working/thinking
    if (state.expression === "working" || state.expression === "thinking") {
      const scanY = 104 + ((state.scanPhase % 1) * 138);
      const grad = ctx.createLinearGradient(0, scanY - 10, 0, scanY + 10);
      grad.addColorStop(0, "rgba(255, 23, 68, 0)");
      grad.addColorStop(0.5, "rgba(255, 23, 68, 0.30)");
      grad.addColorStop(1, "rgba(255, 23, 68, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(22, scanY - 10, w - 44, 20);
    }

    // Bottom progress bar
    ctx.fillStyle = "#22181A";
    ctx.fillRect(20, 270, w - 40, 12);
    ctx.fillStyle = accent;
    const fillW = ((w - 40) * Math.max(0, Math.min(100, state.progress))) / 100;
    ctx.fillRect(20, 270, fillW, 12);

    // Scene extraction badge
    ctx.fillStyle = "#A3A3AB";
    ctx.font = "500 14px ui-monospace, SFMono-Regular, monospace";
    const footer =
      state.sceneCount > 0
        ? `SCENES EXTRACTED: ${state.sceneCount} · READY`
        : state.expression === "error"
          ? "ACTION REQUIRED · CHECK PIPELINE"
          : "VIRTUAL MONITOR · CYBER RED LIVE";
    ctx.fillText(footer, 20, 304);

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
