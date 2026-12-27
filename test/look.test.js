import test from 'node:test';
import assert from 'node:assert/strict';
import { fromSensor, fromDrag, heading, project, smooth, pitchOf, wrap, dot } from '../look.js';
const D = Math.PI / 180, near = (a, b, m, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} != ${b}`);
const at = (deg, z = 0) => [Math.sin(deg * D) * 3, Math.cos(deg * D) * 3, z];

test('ถือตั้ง หันทุกทิศ ตัวละครตรงหน้าอยู่กลางจอ', () => {
  for (const h of [0, 90, 180, 270, 359]) { // alpha นับทวนเข็ม ทิศจริงจึงเป็น -alpha
    const v = fromSensor(-h, 90, 0), p = project(v, at(h), 400, 800, 600);
    near(wrap(heading(v) - h * D), 0, 'heading'); near(p.x, 200, 'x'); near(p.y, 400, 'y'); near(p.depth, 3, 'depth');
  }
});
test('ตัวละครทางขวาอยู่ขวาจอ และข้างหลังมี depth ติดลบ', () => {
  const v = fromSensor(0, 90, 0);
  assert.ok(project(v, at(15), 400, 800, 600).x > 200);
  assert.ok(project(v, at(-15), 400, 800, 600).x < 200);
  assert.ok(project(v, at(0, -1), 400, 800, 600).y > 400);
  assert.ok(project(v, at(180), 400, 800, 600).depth < 0);
});
test('ก้มและเงย ทิศบนพื้นไม่เปลี่ยน', () => {
  for (const b of [1, 45, 89, 91, 135, 179]) near(heading(fromSensor(-40, b, 0)), 40 * D, `beta ${b}`);
  near(pitchOf(fromSensor(0, 60, 0)), -30 * D, 'pitch');
});
test('ข้ามแนวตั้ง 90 องศาภาพไม่กระโดด', () => {
  // ท่าเดียวกันเขียนได้สองแบบ: (a, b, g) = (a+180, 180-b, g+180)
  const a = fromSensor(20, 89.9, 3), b = fromSensor(200, 90.1, 183);
  assert.ok(dot(a.ahead, b.ahead) > .9999 && dot(a.up, b.up) > .9999);
});
test('ถือแนวนอนทั้งสองด้าน ภาพยังตั้งตรง', () => {
  for (const [g, s] of [[-90, 90], [90, -90], [90, 270]]) {
    const v = fromSensor(0, 0, g, s);
    near(v.up[2], 1, 'up'); near(v.ahead[2], 0, 'level');
    near(dot(v.right, v.up), 0, 'square');
  }
});
test('โหมดลากนิ้วให้ทิศเดียวกับเซ็นเซอร์', () => {
  const a = fromDrag(70 * D, -20 * D), b = fromSensor(-70, 70, 0);
  for (const k of ['right', 'up', 'ahead']) a[k].forEach((v, i) => near(v, b[k][i], k));
});
test('ลดสั่นแล้วเข้าหาค่าจริงและแกนยังตั้งฉาก', () => {
  let v = fromDrag(0, 0); const to = fromDrag(3, .3);
  for (let i = 0; i < 60; i++) v = smooth(v, to, 1 / 60);
  assert.ok(dot(v.ahead, to.ahead) > .9999); near(dot(v.right, v.ahead), 0, 'square');
});
