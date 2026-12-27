import { ACTORS } from './config.js?v=261228010138';
import { startLook, usingSensor, currentView, drag } from './look.js?v=261228010138';
import { artReady, hide, place, hit, focalOf, drawActor, drawArrow, drawRadar, cueFor } from './hunt.js?v=261228010138';
import { spotFrom, loadReader, readFrame } from './scan.js?v=261228010138';
import { has, count, total, complete, add, clear, drawAlbum } from './album.js?v=261228010138';

const $ = (s) => document.querySelector(s);
const video = $('#video'), view = $('#view'), radar = $('#radar');
const ctx = view.getContext('2d'), rctx = radar.getContext('2d');
let stream = null, request = 0, playing = false, last = 0, started = false;
let goal = null;      // ป้ายที่สแกนแล้ว (null = กำลังสแกน)
let target = null, where = null, caught = false, joy = 0, focal = 600, W = 0, H = 0;
let fresh = null, message = '', nextRead = 0, warnUntil = 0;

/* ---------- เปลี่ยนหน้า: ใช้ hash เพื่อให้ปุ่มย้อนกลับของมือถือทำงาน ---------- */
const pages = ['home', 'album', 'play'];
function go(next) { if (location.hash === `#${next}`) show(next); else location.hash = next; }
function show(next) {
  if (!pages.includes(next)) next = 'home';
  if (next === 'play' && !started) { history.replaceState(null, '', '#album'); next = 'album'; } // หน้ากล้องต้องมาจากการกดปุ่ม (แทนที่ประวัติ ปุ่มย้อนกลับจะได้ไม่วน)
  pages.forEach((id) => { $(`#${id}`).hidden = id !== next; });
  if (next !== 'play') { stopCamera(); playing = started = false; }
  if (next === 'album') {
    drawAlbum($('#cards'), fresh); fresh = null;
    $('#score').textContent = `${count()}/${total}`;
    $('#say').textContent = message || (complete() ? 'ครบทุกตัวแล้ว เก่งมาก!' : ''); message = '';
    $('#scan').hidden = complete(); $('#reset').hidden = !count();
    $('#album').scrollTop = 0;
  }
}
addEventListener('hashchange', () => show(location.hash.slice(1)));

// เปิดมาจาก QR ด้วยกล้องปกติของมือถือ: จำป้ายไว้ แล้วล้างลิงก์ กดโหลดใหม่จะได้ไม่เริ่มซ้ำ
const query = new URLSearchParams(location.search);
let pending = query.has('spot') ? spotFrom(location.search) : null;
if (query.has('spot') && !pending) message = 'ไม่รู้จักป้ายนี้ ลองสแกนป้ายในงานอีกครั้ง';
history.replaceState(null, '', location.pathname + (pending || message ? '' : location.hash));
if (pending) $('#start').textContent = `ตามหาใน${pending.room}`;
$('#start').onclick = () => {
  const s = pending; pending = null; $('#start').textContent = 'เริ่มล่า';
  if (s && !has(s.actor)) return begin(s);
  if (s && !complete()) message = `เจอ ${nameOf(s)} แล้ว ลองไปห้องอื่นต่อ`;
  go('album');
};
const nameOf = (s) => ACTORS.find((a) => a.id === s.actor).name;
$('#album-back').onclick = () => go('home');
$('#scan').onclick = () => begin(null);
$('#back').onclick = $('#next').onclick = () => go('album');
$('#retry').onclick = () => begin(goal);
$('#nocam').onclick = () => { stopCamera(); ready(); };
$('#reset').onclick = () => { if (confirm('ลบตัวละครที่สะสมไว้ทั้งหมด แล้วเริ่มใหม่?')) { clear(); show('album'); } };

function notify(text, stuck = false) {
  $('#notice').hidden = !text; $('#notice p').textContent = text || '';
  $('#retry').hidden = !stuck; $('#nocam').hidden = !stuck || !goal; // สแกนต้องใช้กล้อง
}
function stopCamera() {
  request++; stream?.getTracks().forEach((t) => t.stop());
  stream = null; video.srcObject = null;
}
async function begin(spot) {
  const look = startLook(); // ขอสิทธิ์เซ็นเซอร์ก่อน iPhone ให้ถามได้เฉพาะในจังหวะที่กดปุ่ม
  stopCamera(); playing = false; started = true; goal = spot; target = null; ctx.clearRect(0, 0, view.width, view.height); go('play');
  $('#found').hidden = $('#aim').hidden = true; $('#radar').hidden = !spot; $('#cue').textContent = '';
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
    const other = goal ? '' : ' หรือสแกนป้ายด้วยแอปกล้องของมือถือแทน';
    return notify((e.name === 'NotAllowedError' ? 'ยังไม่ได้รับอนุญาตให้ใช้กล้อง เปิดสิทธิ์กล้องให้เว็บนี้ในการตั้งค่า แล้วลองอีกครั้ง'
      : e.name === 'NotReadableError' ? 'แอปอื่นกำลังใช้กล้องอยู่ ปิดแอปนั้นแล้วลองอีกครั้ง'
      : 'เปิดกล้องไม่ได้ ลองเปิดลิงก์นี้ใน Safari หรือ Chrome') + other, true);
  }
  if (mine === request) ready();
}
async function ready() {
  const mine = request;
  try { await (goal ? artReady : loadReader()); } catch { if (mine === request) notify('โหลดเกมไม่ครบ ตรวจอินเทอร์เน็ตแล้วลองอีกครั้ง', true); return; }
  if (mine !== request) return;
  notify(''); playing = true; last = 0;
  if (goal) hunt(); else { $('#aim').hidden = false; nextRead = warnUntil = 0; }
  requestAnimationFrame(frame);
}
function hunt() {
  target = hide(ACTORS.find((a) => a.id === goal.actor), currentView(1)); caught = false; joy = 0;
  $('#aim').hidden = true; $('#radar').hidden = false;
}
// อ่านป้ายราว 6 ครั้งต่อวินาที เครื่องจะได้ไม่ร้อน
async function scan(now) {
  if (now >= warnUntil) say('ส่อง QR บนป้ายให้อยู่ในกรอบ');
  if (now < nextRead) return;
  const text = readFrame(video); nextRead = performance.now() + 160;
  if (!text) return;
  const s = spotFrom(text);
  if (s && !has(s.actor)) {
    goal = s; navigator.vibrate?.(60);
    const mine = request;
    try { await artReady; } catch { if (mine === request) { playing = false; notify('โหลดตัวละครไม่ได้ ตรวจอินเทอร์เน็ตแล้วเปิดเว็บใหม่'); } return; }
    if (mine === request) hunt();
    return;
  }
  say(s ? `เจอ ${nameOf(s)} แล้ว ลองหาป้ายห้องอื่น` : 'QR นี้ไม่ใช่ป้ายของเกม'); warnUntil = now + 2500;
}
const say = (text) => { if ($('#cue').textContent !== text) $('#cue').textContent = text; };
function capture() {
  caught = true; add(target.actor.id); fresh = target.actor.id; navigator.vibrate?.(80);
  $('#found h2').textContent = `เจอ ${target.actor.name} แล้ว!`; $('#found').hidden = false; $('#cue').textContent = '';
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
  if (!goal) { scan(now); requestAnimationFrame(frame); return; }
  if (!target || target.actor.id !== goal.actor) { requestAnimationFrame(frame); return; } // รอภาพตัวละคร
  W = view.clientWidth; H = view.clientHeight; size(view, ctx, W, H); size(radar, rctx, 104, 104);
  focal = focalOf(W, H, video.videoWidth, video.videoHeight);
  where = place(target, currentView(dt), W, H, focal);
  joy += ((caught ? 1 : 0) - joy) * Math.min(1, dt * 6);
  ctx.clearRect(0, 0, W, H);
  drawActor(ctx, target, where, t, joy);
  if (!caught) {
    if (!where.visible) drawArrow(ctx, W, H, where, t);
    say(cueFor(where, !usingSensor()));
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
  if (playing && goal && target && !caught && moved < 14 && hit(where, e.clientX, e.clientY)) capture();
});
view.addEventListener('pointercancel', () => { held = null; });
// กลับมาจากแอปอื่น: บางเครื่องปิดกล้องไปแล้ว เปิดให้ใหม่
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !playing || !stream) return;
  if (stream.getVideoTracks()[0]?.readyState === 'ended') notify('กล้องหยุดทำงาน แตะเพื่อเปิดใหม่', true); else video.play().catch(() => {});
});
show(message ? 'album' : location.hash.slice(1));
