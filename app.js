import { ACTORS } from './config.js';
import { startLook, usingSensor, currentView, drag } from './look.js';
import { artReady, hide, place, hit, focalOf, drawActor, drawArrow, drawRadar, cueFor } from './hunt.js';

const $ = (s) => document.querySelector(s);
const video = $('#video'), view = $('#view'), radar = $('#radar');
const ctx = view.getContext('2d'), rctx = radar.getContext('2d');
let stream = null, request = 0, playing = false, last = 0, turn = 0;
let spot = null, where = null, caught = false, joy = 0, focal = 600, W = 0, H = 0;

/* ---------- เปลี่ยนหน้า ---------- */
function show(play) { $('#home').hidden = play; $('#play').hidden = !play; }
function home() { stopCamera(); playing = false; show(false); }
$('#back').onclick = home;
$('#start').onclick = $('#retry').onclick = begin;
$('#nocam').onclick = () => { stopCamera(); ready(); };
$('#next').onclick = () => { turn = (turn + 1) % ACTORS.length; newHunt(); };

function notify(text, stuck = false) {
  $('#notice').hidden = !text; $('#notice p').textContent = text || '';
  $('#retry').hidden = $('#nocam').hidden = !stuck;
}
function stopCamera() {
  request++; stream?.getTracks().forEach((t) => t.stop());
  stream = null; video.srcObject = null;
}
async function begin() {
  const look = startLook(); // ขอสิทธิ์เซ็นเซอร์ก่อน iPhone ให้ถามได้เฉพาะในจังหวะที่กดปุ่ม
  stopCamera(); playing = false; show(true); $('#found').hidden = true; $('#cue').textContent = '';
  const mine = request;
  notify('กำลังเปิดกล้อง กดอนุญาตเมื่อเครื่องถาม');
  await look;
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera api');
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    if (mine !== request) return s.getTracks().forEach((t) => t.stop());
    stream = s; video.srcObject = s; await video.play();
  } catch (e) {
    if (mine !== request) return;
    return notify(e.name === 'NotAllowedError' ? 'ยังไม่ได้รับอนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องให้เว็บนี้ในการตั้งค่า แล้วลองอีกครั้ง'
      : e.name === 'NotReadableError' ? 'แอปอื่นกำลังใช้กล้องอยู่ ปิดแอปนั้นแล้วลองอีกครั้ง'
      : 'เปิดกล้องไม่ได้ ลองเปิดลิงก์นี้ใน Safari หรือ Chrome', true);
  }
  if (mine === request) ready();
}
async function ready() {
  const mine = request;
  try { await artReady; } catch { return notify('โหลดตัวละครไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดหน้านี้ใหม่'); }
  if (mine !== request) return;
  notify(''); playing = true; last = 0; newHunt(); requestAnimationFrame(frame);
}
function newHunt() {
  spot = hide(ACTORS[turn], currentView(1)); caught = false; joy = 0; $('#found').hidden = true;
}
function capture() {
  caught = true; navigator.vibrate?.(80);
  $('#found h2').textContent = `เจอ ${spot.actor.name} แล้ว!`; $('#found').hidden = false; $('#cue').textContent = '';
}

/* ---------- วาดทุกเฟรม ---------- */
function size(c, x, w, h) {
  const k = Math.min(devicePixelRatio || 1, 2), cw = Math.round(w * k), ch = Math.round(h * k);
  if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
  x.setTransform(k, 0, 0, k, 0, 0);
}
let running = 0;
function frame(now) {
  if (!playing) return;
  if (running === now) return; running = now; // กันวนซ้อนเมื่อกดเริ่มใหม่เร็ว ๆ
  const dt = last ? Math.min((now - last) / 1000, .1) : .016, t = now / 1000; last = now;
  W = view.clientWidth; H = view.clientHeight; size(view, ctx, W, H); size(radar, rctx, 104, 104);
  focal = focalOf(W, H, video.videoWidth, video.videoHeight);
  where = place(spot, currentView(dt), W, H, focal);
  joy += ((caught ? 1 : 0) - joy) * Math.min(1, dt * 6);
  ctx.clearRect(0, 0, W, H);
  drawActor(ctx, spot, where, t, joy);
  if (!caught) {
    if (!where.visible) drawArrow(ctx, W, H, where, t);
    const cue = cueFor(where, !usingSensor());
    if ($('#cue').textContent !== cue) $('#cue').textContent = cue;
  }
  drawRadar(rctx, 104, where, Math.atan(W / 2 / focal), t);
  requestAnimationFrame(frame);
}

/* ---------- แตะและลาก ---------- */
let held = null, moved = 0;
view.addEventListener('pointerdown', (e) => { if (held) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY }; moved = 0; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', (e) => {
  if (held?.id !== e.pointerId) return;
  const dx = e.clientX - held.x, dy = e.clientY - held.y; held.x = e.clientX; held.y = e.clientY;
  moved += Math.hypot(dx, dy); if (!usingSensor()) drag(dx, dy, focal);
});
view.addEventListener('pointerup', (e) => {
  if (held?.id !== e.pointerId) return; held = null;
  if (playing && !caught && moved < 14 && hit(where, e.clientX, e.clientY)) capture();
});
view.addEventListener('pointercancel', () => { held = null; });
// กลับมาจากแอปอื่น: บางเครื่องปิดกล้องไปแล้ว เปิดให้ใหม่
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !playing || !stream) return;
  if (stream.getVideoTracks()[0]?.readyState === 'ended') notify('กล้องหยุดทำงาน แตะเพื่อเปิดใหม่', true); else video.play().catch(() => {});
});
