import { CONFIG, ACTORS } from './config.js?v=261228010138';
import { heading, pitchOf, project, wrap } from './look.js?v=261228010138';

const RAD = Math.PI / 180;
const load = (src) => { const i = new Image(); i.src = src; return i; };
const art = Object.fromEntries(ACTORS.map((a) => [a.id, load(`./assets/${a.img}`)]));
export const artReady = Promise.all(Object.values(art).map((i) => i.decode()));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ซ่อนตัวละครโดยเทียบกับทิศที่หันอยู่ตอนนี้ จึงไม่ต้องพึ่งเข็มทิศ
export function hide(actor, view, random = Math.random) {
  const away = (CONFIG.hideFrom + random() * (CONFIG.hideTo - CONFIG.hideFrom)) * RAD;
  return { actor, dir: heading(view) + (random() < .5 ? -away : away), seen: 0 };
}
// ความยาวโฟกัสเป็นพิกเซลของจอ คิดจากภาพกล้องที่ขยายเต็มจอ
export function focalOf(W, H, vw, vh) {
  const long = vw && vh ? Math.max(vw, vh) * Math.max(W / vw, H / vh) : Math.max(W, H);
  return long / 2 / Math.tan(CONFIG.fov * RAD / 2);
}
// ตัวละครยืนบนพื้นจริงห่างจากกล้อง: หาเท้าและหัวบนจอ
export function place(spot, view, W, H, focal) {
  const d = CONFIG.distance, x = Math.sin(spot.dir) * d, y = Math.cos(spot.dir) * d, img = art[spot.actor.id];
  const foot = project(view, [x, y, -CONFIG.eye], W, H, focal), head = project(view, [x, y, spot.actor.tall - CONFIG.eye], W, H, focal);
  const dx = head.x - foot.x, dy = head.y - foot.y, h = Math.hypot(dx, dy), w = h * img.width / img.height;
  const mx = (foot.x + head.x) / 2, my = (foot.y + head.y) / 2;
  const turn = wrap(spot.dir - heading(view)); // บวก = อยู่ทางขวา
  const front = foot.depth > .3 && head.depth > .3;
  return {
    foot, h, w, mx, my, tilt: Math.atan2(dx, -dy),
    turn, sideways: Math.abs(turn) > Math.atan(W / 2 / focal) * .8, // ต้องหันข้างก่อน หรือเหลือแค่ก้มเงย
    lift: Math.atan2(spot.actor.tall / 2 - CONFIG.eye, d) - pitchOf(view),           // บวก = อยู่สูงกว่า
    visible: front && mx > W * .08 && mx < W * .92 && my > H * .1 && my < H * .9,     // เห็นเกินครึ่งตัว
    drawn: front && mx > -w && mx < W + w && my > -h && my < H + h,
  };
}
export function hit(p, x, y) {
  if (!p?.visible) return false;
  const dx = x - p.mx, dy = y - p.my, s = Math.sin(p.tilt), c = Math.cos(p.tilt);
  return Math.abs(dx * c + dy * s) < Math.max(p.w * .55, 40) && Math.abs(dy * c - dx * s) < Math.max(p.h * .55, 40);
}
export function drawActor(ctx, spot, p, t, joy) {
  if (!p.drawn) return;
  const { w, h, foot } = p, hop = Math.abs(Math.sin(t * 5.5)) * h * .1 * joy;
  ctx.save(); ctx.translate(foot.x, foot.y); ctx.rotate(p.tilt);
  ctx.save(); ctx.translate(0, -h * .025); ctx.scale(1, .24); // เงาบนพื้น
  const r = w * (.56 - hop / h), g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, 'rgba(6,2,26,.6)'); g.addColorStop(.6, 'rgba(6,2,26,.36)'); g.addColorStop(1, 'rgba(6,2,26,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.restore();
  const breathe = Math.sin(t * 2) * .008;
  ctx.translate(0, -hop); ctx.rotate(Math.sin(t * 1.8) * (.012 + .03 * joy)); ctx.scale(1 - breathe, 1 + breathe);
  ctx.drawImage(art[spot.actor.id], -w / 2, -h, w, h); ctx.restore();
}
// ลูกศรริมจอ ชี้ทางที่ต้องหมุนไป
export function drawArrow(ctx, W, H, p, t) {
  const a = p.sideways ? (p.turn > 0 ? 0 : Math.PI) : (p.lift > 0 ? -Math.PI / 2 : Math.PI / 2);
  const push = Math.sin(t * 5) * 6;
  ctx.save(); ctx.translate(W / 2 + Math.cos(a) * (W / 2 - 52 + push), H / 2 + Math.sin(a) * (H / 2 - 150 + push)); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, -30); ctx.lineTo(-6, 0); ctx.lineTo(-14, 30); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#3B220A'; ctx.stroke();
  ctx.fillStyle = '#F6C04A'; ctx.fill(); ctx.restore();
}
// เรดาร์: ผู้เล่นอยู่กลาง ด้านบนคือทิศที่หันอยู่
export function drawRadar(ctx, S, p, half, t) {
  const c = S / 2, R = c - 3;
  ctx.clearRect(0, 0, S, S); ctx.fillStyle = '#0D0730E6'; ctx.strokeStyle = '#F6C04A'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7FD8FF59'; ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, R - 3, -Math.PI / 2 - half, -Math.PI / 2 + half); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c, c, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#F6C04A'; ctx.beginPath();
  ctx.arc(c + Math.sin(p.turn) * R * .7, c - Math.cos(p.turn) * R * .7, clamp(8 + Math.sin(t * 5) * 1.5, 6, 10), 0, 7); ctx.fill();
}
export function cueFor(p, touch) {
  if (p.visible) return 'เจอแล้ว แตะที่ตัวละครเลย';
  if (p.sideways) {
    if (touch) return p.turn > 0 ? 'ปัดซ้ายเพื่อมองขวา' : 'ปัดขวาเพื่อมองซ้าย';
    return p.turn > 0 ? 'หมุนตัวไปทางขวา' : 'หมุนตัวไปทางซ้าย';
  }
  return p.lift > 0 ? (touch ? 'ปัดลงเพื่อเงยขึ้น' : 'เงยมือถือขึ้นอีกนิด') : (touch ? 'ปัดขึ้นเพื่อก้มลง' : 'ก้มมือถือลงอีกนิด');
}
