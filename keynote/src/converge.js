const LABELS = ['Skills', 'MCP', 'Hooks', 'Agents', 'Design system', 'QA', 'UX', 'Architectuur', 'Productfases', 'Templates'];
const COLORS = ['#3D68EC', '#DD784B', '#00AF81'];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function drawConverge(canvas, p) {
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(canvas.clientWidth * dpr);
  const h = Math.round(canvas.clientHeight * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  const s = Math.min(w, h);
  const cx = w / 2;
  const cy = h / 2;
  ctx.clearRect(0, 0, w, h);

  const core = ease(clamp((p - 0.35) / 0.65));
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * (0.1 + 0.25 * core));
  glow.addColorStop(0, `rgba(61,104,236,${0.55 * core})`);
  glow.addColorStop(1, 'rgba(61,104,236,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  LABELS.forEach((label, i) => {
    const t = ease(clamp((p - i * 0.035) / 0.55));
    const a0 = (i / LABELS.length) * Math.PI * 2 + 0.4;
    const r0 = s * (0.55 + 0.1 * ((i * 7) % 4));
    const r1 = s * 0.27;
    const angle = a0 + t * 1.2;
    const r = r0 + (r1 - r0) * t;
    const x = cx + Math.cos(angle) * r * (w / h > 1 ? 1.5 : 1);
    const y = cy + Math.sin(angle) * r;
    const color = COLORS[i % COLORS.length];

    ctx.globalAlpha = 0.15 + 0.35 * t;
    ctx.strokeStyle = color;
    ctx.lineWidth = dpr;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    ctx.globalAlpha = clamp(0.25 + t);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, s * 0.012, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.font = `${Math.round(s * 0.026)}px Geist, system-ui, sans-serif`;
    ctx.textAlign = x > cx ? 'left' : 'right';
    ctx.fillText(label, x + (x > cx ? 1 : -1) * s * 0.025, y + s * 0.009);
  });

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#3D68EC';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.07 * core, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,255,255,${core})`;
  ctx.font = `600 ${Math.round(s * 0.032)}px Geist, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('CEDA OS', cx, cy + s * 0.011);
}
