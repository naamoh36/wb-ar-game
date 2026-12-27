// ทิศที่มือถือหันอยู่ เก็บเป็นเวกเตอร์สามแกน (ขวา บน หน้า) ในพิกัดห้อง: x = ตะวันออก, y = เหนือ, z = ขึ้น
// ไม่ใช้มุม alpha/beta/gamma ตรง ๆ เพราะค่ากระโดดเมื่อถือมือถือตั้ง
const RAD = Math.PI / 180;
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ค่าจากเซ็นเซอร์ (องศา) และมุมหมุนของหน้าจอ -> สามแกนของกล้องหลัง
export function fromSensor(alpha, beta, gamma, screenAngle = 0) {
  const [a, b, g, s] = [alpha, beta, gamma, screenAngle].map((v) => v * RAD);
  const [ca, sa, cb, sb, cg, sg] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g)];
  const X = [ca * cg - sa * sb * sg, sa * cg + ca * sb * sg, -cb * sg]; // ด้านขวาของตัวเครื่อง
  const Y = [-sa * cb, ca * cb, sb];                                    // ด้านบนของตัวเครื่อง
  const Z = [ca * sg + sa * sb * cg, sa * sg - ca * sb * cg, cb * cg];  // ออกจากหน้าจอเข้าหาผู้เล่น
  const c = Math.cos(s), n = Math.sin(s);
  return { right: X.map((v, i) => v * c - Y[i] * n), up: X.map((v, i) => v * n + Y[i] * c), ahead: Z.map((v) => -v) };
}
export function fromDrag(yaw, pitch) {
  const ahead = [Math.sin(yaw) * Math.cos(pitch), Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch)];
  const right = [Math.cos(yaw), -Math.sin(yaw), 0];
  return { right, up: cross(right, ahead), ahead };
}
// ทิศบนพื้นที่หันไป (0 = เหนือ, บวก = ขวา) ใช้ได้แม้ก้มหรือเงยสุด
export function heading({ ahead, up }) {
  return Math.atan2(ahead[0] - up[0] * ahead[2], ahead[1] - up[1] * ahead[2]);
}
export const pitchOf = ({ ahead }) => Math.asin(Math.max(-1, Math.min(1, ahead[2])));
// จุดในห้อง (เมตร เทียบกับกล้อง) -> พิกเซลบนจอ, depth <= 0 คืออยู่ข้างหลัง
export function project(view, p, W, H, focal) {
  const depth = dot(p, view.ahead), k = focal / Math.max(depth, .01);
  return { x: W / 2 + dot(p, view.right) * k, y: H / 2 - dot(p, view.up) * k, depth };
}
// ลดอาการสั่นของเซ็นเซอร์ แต่ตามทันเมื่อหันเร็ว
export function smooth(from, to, dt) {
  if (!from) return to;
  const gap = Math.acos(Math.max(-1, Math.min(1, dot(from.ahead, to.ahead))));
  const k = 1 - Math.exp(-dt * (12 + gap * 160));
  const ahead = unit(mix(from.ahead, to.ahead, k)), right0 = mix(from.right, to.right, k);
  const right = unit(right0.map((v, i) => v - ahead[i] * dot(right0, ahead)));
  return { right, up: cross(right, ahead), ahead };
}

/* ---------- ต่อกับเครื่องจริง ---------- */
let raw = null, view = null, yaw = 0, pitch = -.12, wake = null;
export const usingSensor = () => Boolean(raw);
function onTurn(e) {
  if (e.alpha == null || e.beta == null || e.gamma == null) return; // คอมพิวเตอร์ส่งค่าว่างมา
  raw = fromSensor(e.alpha, e.beta, e.gamma, screen.orientation?.angle ?? window.orientation ?? 0);
  wake?.();
}
// ต้องเรียกทันทีในปุ่มที่ผู้เล่นกด (iPhone ถามสิทธิ์เฉพาะตอนนั้น) คืน true ถ้าเซ็นเซอร์ใช้ได้
export async function startLook() {
  try {
    const ask = globalThis.DeviceOrientationEvent?.requestPermission;
    if (ask && await ask.call(DeviceOrientationEvent) !== 'granted') return false;
  } catch { return false; }
  addEventListener('deviceorientation', onTurn);
  if (!raw) await new Promise((ok) => { wake = ok; setTimeout(ok, 1200); });
  return usingSensor();
}
export function drag(dx, dy, focal) { // ลากภาพไปทางซ้าย = มองไปทางขวา
  yaw = wrap(yaw - dx / focal); pitch = Math.max(-1.2, Math.min(1.2, pitch + dy / focal));
}
export function currentView(dt) { return view = raw ? smooth(view, raw, dt) : fromDrag(yaw, pitch); }
