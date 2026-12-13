// Ashen Deck — all artwork is drawn with canvas paths; no image assets.
import { RARITY_COLORS, TYPE_COLORS, describeCard } from './cards.js';
export const W = 1280, H = 720;
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function text(ctx, s, x, y, size = 16, color = '#e8e2d5', align = 'center', weight = '600') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
export function wrap(ctx, s, x, y, maxW, size = 14, color = '#e8e2d5', lh = 18) {
  ctx.font = `600 ${size}px Georgia, serif`; ctx.fillStyle = color;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) { ctx.fillText(line, x, yy); yy += lh; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
const embers = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173) % W, y: (i * 291) % H, r: 1 + (i % 3), s: 0.2 + (i % 5) * 0.12, p: i * 0.7,
}));
export function drawBackground(ctx, t, mood = 'ember') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'boss') { g.addColorStop(0, '#1a0508'); g.addColorStop(0.55, '#33101a'); g.addColorStop(1, '#12060a'); }
  else if (mood === 'map') { g.addColorStop(0, '#0d1220'); g.addColorStop(0.6, '#182036'); g.addColorStop(1, '#0a0d16'); }
  else { g.addColorStop(0, '#14101e'); g.addColorStop(0.55, '#241631'); g.addColorStop(1, '#0e0a14'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // distant spires / ruined arches
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let i = 0; i < 9; i++) {
    const x = i * 155 - 30, h = 210 + ((i * 67) % 150);
    ctx.beginPath(); ctx.moveTo(x, 560); ctx.lineTo(x + 34, 560 - h); ctx.lineTo(x + 62, 560 - h + 26);
    ctx.lineTo(x + 92, 560); ctx.closePath(); ctx.fill();
  }
  // moon / ember sun
  const mg = ctx.createRadialGradient(1060, 118, 8, 1060, 118, 130);
  mg.addColorStop(0, mood === 'boss' ? 'rgba(255,90,60,0.85)' : 'rgba(255,190,110,0.8)');
  mg.addColorStop(0.35, 'rgba(255,140,70,0.28)'); mg.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(1060, 118, 130, 0, 7); ctx.fill();
  ctx.fillStyle = mood === 'boss' ? '#ff7a55' : '#ffd9a0';
  ctx.beginPath(); ctx.arc(1060, 118, 38, 0, 7); ctx.fill();
  // ground
  const gg = ctx.createLinearGradient(0, 545, 0, H);
  gg.addColorStop(0, '#2b1d33'); gg.addColorStop(1, '#120c18');
  ctx.fillStyle = gg; ctx.fillRect(0, 545, W, H - 545);
  ctx.fillStyle = 'rgba(255,150,80,0.16)'; ctx.fillRect(0, 545, W, 2);
  // rising embers
  for (const e of embers) {
    const y = H - ((H - e.y + t * e.s * 22) % H);
    const x = e.x + Math.sin(t * 0.9 + e.p) * 12;
    ctx.fillStyle = `rgba(255,${150 + (e.r * 30)},70,${0.35 + 0.3 * Math.sin(t * 2 + e.p)})`;
    ctx.beginPath(); ctx.arc(x, y, e.r, 0, 7); ctx.fill();
  }
  const v = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
export function drawEnemy(ctx, e, x, y, scale, t, flash = 0) {
  const s = scale, bob = Math.sin(t * 2 + e.seed) * 4 * s;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 78 - bob / s, 62, 13, 0, 0, 7); ctx.fill();
  const body = flash > 0 ? '#ffffff' : `hsl(${e.hue},42%,${e.boss ? 26 : 32}%)`;
  const dark = `hsl(${e.hue},45%,17%)`, glow = `hsl(${e.hue},95%,62%)`;
  const kind = e.kind;
  ctx.lineJoin = 'round';
  if (kind === 'hound' || kind === 'imp') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 28, 52, 40, 0, 0, 7); ctx.fill();               // torso
    ctx.beginPath(); ctx.arc(-42, -6, 27, 0, 7); ctx.fill();                        // head
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-58, -24); ctx.lineTo(-84, -58); ctx.lineTo(-40, -36); ctx.closePath(); ctx.fill(); // horn/ear
    ctx.beginPath(); ctx.moveTo(-30, -28); ctx.lineTo(-30, -64); ctx.lineTo(-14, -34); ctx.closePath(); ctx.fill();
    ctx.fillRect(-38, 52, 13, 30); ctx.fillRect(22, 52, 13, 30);                    // legs
    ctx.strokeStyle = dark; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(48, 18); ctx.quadraticCurveTo(84, 2, 76, -30); ctx.stroke(); // tail
  } else if (kind === 'golem' || kind === 'brute') {
    ctx.fillStyle = body;
    rr(ctx, -52, -34, 104, 104, 20); ctx.fill();
    ctx.fillStyle = dark; rr(ctx, -34, -78, 68, 52, 12); ctx.fill();
    ctx.fillStyle = body; rr(ctx, -84, -26, 30, 86, 14); ctx.fill(); rr(ctx, 54, -26, 30, 86, 14); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-40, 66, 26, 20); ctx.fillRect(14, 66, 26, 20);
    ctx.strokeStyle = glow; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, 6); ctx.lineTo(-6, 26); ctx.lineTo(-18, 48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, -6); ctx.lineTo(16, 18); ctx.lineTo(30, 42); ctx.stroke();
  } else if (kind === 'wraith' || kind === 'cultist' || kind === 'witch') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(0, -84); ctx.quadraticCurveTo(50, -40, 42, 30);
    for (let i = 0; i < 5; i++) ctx.lineTo(42 - i * 21, 66 + (i % 2) * 14);
    ctx.quadraticCurveTo(-50, -40, 0, -84); ctx.fill();
    ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, -46, 27, 0, 7); ctx.fill();
    if (kind === 'witch') { ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(-40, -62); ctx.lineTo(6, -118); ctx.lineTo(38, -60); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = body; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(-36, -8); ctx.quadraticCurveTo(-72, 8, -64, 34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -8); ctx.quadraticCurveTo(72, 8, 64, 34); ctx.stroke();
  } else { // knight / archer / king
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-40, 76); ctx.lineTo(-32, -22); ctx.lineTo(32, -22); ctx.lineTo(40, 76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark; rr(ctx, -46, 8, 92, 14, 6); ctx.fill();
    ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, -48, 28, 0, 7); ctx.fill();
    ctx.fillStyle = dark; ctx.fillRect(-28, -52, 56, 9);                            // visor
    if (kind === 'king') {
      ctx.fillStyle = '#ffb300';
      ctx.beginPath(); ctx.moveTo(-30, -70); ctx.lineTo(-30, -96); ctx.lineTo(-14, -80); ctx.lineTo(0, -102);
      ctx.lineTo(14, -80); ctx.lineTo(30, -96); ctx.lineTo(30, -70); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a1020'; ctx.beginPath(); ctx.moveTo(-40, -18); ctx.lineTo(-86, 76); ctx.lineTo(-34, 76); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(40, -18); ctx.lineTo(86, 76); ctx.lineTo(34, 76); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.moveTo(-24, -66); ctx.lineTo(-44, -92); ctx.lineTo(-10, -72); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(24, -66); ctx.lineTo(44, -92); ctx.lineTo(10, -72); ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = '#cfd6e4'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(44, 6); ctx.lineTo(84, -52); ctx.stroke();          // blade
    ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(36, 14); ctx.lineTo(52, -2); ctx.stroke();
    ctx.fillStyle = dark; rr(ctx, -78, -16, 34, 62, 12); ctx.fill();                // shield
    ctx.strokeStyle = glow; ctx.lineWidth = 3; rr(ctx, -78, -16, 34, 62, 12); ctx.stroke();
  }
  // glowing eyes
  const ey = kind === 'hound' || kind === 'imp' ? -10 : kind === 'golem' || kind === 'brute' ? -54 : -48;
  const ex = kind === 'hound' || kind === 'imp' ? -50 : -11;
  ctx.fillStyle = flash > 0 ? '#ff4444' : glow;
  ctx.shadowColor = glow; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(ex, ey, 4.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ex + 22, ey, 4.5, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}
export function drawHero(ctx, x, y, t, hurt = 0) {
  const bob = Math.sin(t * 2.2) * 3;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 82 - bob, 56, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = hurt > 0 ? '#ffffff' : '#3d4a7a';
  ctx.beginPath(); ctx.moveTo(-36, 78); ctx.lineTo(-28, -20); ctx.lineTo(28, -20); ctx.lineTo(36, 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#232c4d'; rr(ctx, -40, 10, 80, 13, 6); ctx.fill();
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(0, -46, 25, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a1c33';
  ctx.beginPath(); ctx.arc(0, -54, 26, Math.PI, 0); ctx.fill();
  ctx.fillRect(-26, -56, 9, 34); ctx.fillRect(17, -56, 9, 34);
  ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.arc(0, -6, 7, 0, 7); ctx.fill();   // ember amulet
  ctx.strokeStyle = '#dfe6f2'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, 2); ctx.lineTo(80, -46); ctx.stroke();
  ctx.strokeStyle = '#8a6a3b'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(30, 10); ctx.lineTo(46, -6); ctx.stroke();
  ctx.fillStyle = '#5a3a6e'; rr(ctx, -72, -14, 32, 58, 11); ctx.fill();
  ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 3; rr(ctx, -72, -14, 32, 58, 11); ctx.stroke();
  ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(-10, -46, 3.4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -46, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}
const CARD_ICONS = { Attack:'⚔', Skill:'⬢', Power:'✦' };
export function drawCard(ctx, stats, x, y, w, h, opts = {}) {
  const { dim = false, selected = false, hover = false } = opts;
  ctx.save();
  if (hover || selected) { ctx.shadowColor = selected ? '#ffb300' : 'rgba(255,180,80,0.8)'; ctx.shadowBlur = 22; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, dim ? '#3a3f4d' : '#4a3a5e'); g.addColorStop(0.5, dim ? '#2c303c' : '#33264a'); g.addColorStop(1, dim ? '#22252f' : '#1f1830');
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = RARITY_COLORS[stats.rarity] || '#999'; ctx.lineWidth = selected ? 4 : 2.5;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  // art window
  const ag = ctx.createRadialGradient(x + w / 2, y + h * 0.34, 6, x + w / 2, y + h * 0.34, w * 0.62);
  ag.addColorStop(0, TYPE_COLORS[stats.type] + 'cc'); ag.addColorStop(1, 'rgba(10,8,20,0.9)');
  ctx.fillStyle = ag; rr(ctx, x + 9, y + 34, w - 18, h * 0.36, 9); ctx.fill();
  text(ctx, CARD_ICONS[stats.type] || '✦', x + w / 2, y + 34 + h * 0.18, h * 0.2, 'rgba(255,255,255,0.92)');
  if (stats.dmg) text(ctx, String(stats.dmg) + (stats.hits > 1 ? '×' + stats.hits : ''), x + w / 2, y + 34 + h * 0.315, 17, '#ffe1a8');
  else if (stats.block) text(ctx, '⬢ ' + stats.block, x + w / 2, y + 34 + h * 0.315, 16, '#bfe0ff');
  // cost orb
  ctx.fillStyle = dim ? '#666' : '#ffb300';
  ctx.beginPath(); ctx.arc(x + 4, y + 4, 17, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4d00'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(stats.cost), x + 4, y + 5, 20, '#2b1a00', 'center', '800');
  // name + type + rules
  text(ctx, stats.name, x + w / 2, y + 18, Math.min(17, w / 8.2), '#fff3dd', 'center', '700');
  text(ctx, `${stats.type} · ${stats.rarity}`, x + w / 2, y + 34 + h * 0.36 + 13, 11.5, TYPE_COLORS[stats.type]);
  wrap(ctx, describeCard(stats), x + w / 2, y + 34 + h * 0.36 + 34, w - 20, 13.5, dim ? '#9aa0ae' : '#e8e2d5', 17);
  ctx.restore();
}
export function hpBar(ctx, x, y, w, hp, max, block = 0) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
  const pct = Math.max(0, hp / max);
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, pct > 0.35 ? '#c0392b' : '#ff5722'); g.addColorStop(1, pct > 0.35 ? '#e74c3c' : '#ff8a50');
  ctx.fillStyle = g; if (pct > 0) { rr(ctx, x + 1.5, y + 1.5, (w - 3) * pct, 14, 7); ctx.fill(); }
  text(ctx, `${Math.max(0, hp)} / ${max}`, x + w / 2, y + 9, 12.5, '#fff', 'center', '700');
  if (block > 0) {
    ctx.fillStyle = '#4f9de0'; ctx.beginPath(); ctx.arc(x - 4, y + 8, 13, 0, 7); ctx.fill();
    ctx.strokeStyle = '#bfe0ff'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, String(block), x - 4, y + 9, 13, '#fff', 'center', '800');
  }
}
export function statusChips(ctx, list, cx, y) {
  const chips = list.filter(([, v]) => v);
  if (!chips.length) return;
  const widths = chips.map(([label, v]) => label.length * 7.4 + 26);
  let x = cx - widths.reduce((a, b) => a + b + 6, -6) / 2;
  chips.forEach(([label, v, color], i) => {
    ctx.fillStyle = 'rgba(10,8,18,0.78)'; rr(ctx, x, y, widths[i], 21, 10); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; rr(ctx, x, y, widths[i], 21, 10); ctx.stroke();
    text(ctx, `${label} ${v}`, x + widths[i] / 2, y + 11, 12, color, 'center', '700');
    x += widths[i] + 6;
  });
}
export function button(ctx, x, y, w, h, label, opts = {}) {
  const { primary = false, hover = false, disabled = false, size = 18 } = opts;
  ctx.save();
  if (hover && !disabled) { ctx.shadowColor = 'rgba(255,170,60,0.75)'; ctx.shadowBlur = 16; }
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (disabled) { g.addColorStop(0, '#3c404c'); g.addColorStop(1, '#2a2d36'); }
  else if (primary) { g.addColorStop(0, '#e08a2e'); g.addColorStop(1, '#a8551a'); }
  else { g.addColorStop(0, '#4a3a66'); g.addColorStop(1, '#2e2247'); }
  ctx.fillStyle = g; rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = disabled ? '#555' : primary ? '#ffd9a0' : '#8a76b8'; ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#8a8f9c' : '#fff6e6', 'center', '700');
  ctx.restore();
}
export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,12,28,0.88)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,90,0.45)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 18); ctx.stroke();
}
