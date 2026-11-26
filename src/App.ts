import { GlitchPipeline, type GlitchParams } from "./gl/glitchPipeline";

function createTestPatternCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 420;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 640, 420);
  grad.addColorStop(0, "#0ea5e9");
  grad.addColorStop(0.5, "#ec4899");
  grad.addColorStop(1, "#f59e0b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 420);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = "bold 44px system-ui";
  ctx.fillText("PIXEL SORT GLITCH", 95, 220);
  return c;
}

export function mountApp(root: HTMLElement): void {
  root.innerHTML = `
    <div style="display:flex;flex-direction:column;align-items:center;gap:16px;padding:24px;">
      <h1 style="margin:0;font-size:20px;">Pixel Sort Glitch</h1>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
        <label style="font-size:12px;">Threshold <input id="thresh" type="range" min="0" max="1" step="0.02" value="0.45"></label>
        <label style="font-size:12px;">Aberration <input id="aberr" type="range" min="0" max="0.04" step="0.002" value="0.012"></label>
        <label style="font-size:12px;">Scanlines <input id="scan" type="range" min="0" max="0.6" step="0.02" value="0.2"></label>
        <input id="file-in" type="file" accept="image/*" style="font-size:12px;">
        <button id="export-btn" type="button" style="padding:6px 12px;border-radius:6px;border:none;background:#0ea5e9;color:#000;font-weight:600;cursor:pointer;">Export PNG</button>
      </div>
      <canvas id="gl-canvas" width="640" height="420" style="max-width:100%;border:1px solid #27272a;border-radius:10px;"></canvas>
    </div>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>("#gl-canvas")!;
  const pipeline = new GlitchPipeline(canvas);
  pipeline.uploadImage(createTestPatternCanvas());

  const params: GlitchParams = { threshold: 0.45, aberration: 0.012, scanlines: 0.2 };
  const draw = () => pipeline.render(params);
  draw();

  root.querySelector<HTMLInputElement>("#thresh")!.addEventListener("input", (e) => {
    params.threshold = Number((e.target as HTMLInputElement).value);
    draw();
  });
  root.querySelector<HTMLInputElement>("#aberr")!.addEventListener("input", (e) => {
    params.aberration = Number((e.target as HTMLInputElement).value);
    draw();
  });
  root.querySelector<HTMLInputElement>("#scan")!.addEventListener("input", (e) => {
    params.scanlines = Number((e.target as HTMLInputElement).value);
    draw();
  });

  root.querySelector<HTMLInputElement>("#file-in")!.addEventListener("change", (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      pipeline.uploadImage(img);
      draw();
    };
    img.src = URL.createObjectURL(file);
  });

  root.querySelector<HTMLButtonElement>("#export-btn")!.addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "pixel-sort-glitch.png";
    a.click();
  });
}
