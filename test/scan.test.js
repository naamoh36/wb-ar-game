import test from 'node:test';
import assert from 'node:assert/strict';
import { ACTORS, SPOTS } from '../config.js';
import { linkFor, spotFrom } from '../scan.js';

test('ลิงก์บนป้ายอ่านกลับได้ตรงจุด', () => { for (const s of SPOTS) assert.equal(spotFrom(linkFor(s))?.code, s.code); });
test('QR อื่นไม่ถูกนับ', () => {
  for (const t of ['', null, 'https://line.me/ti/p/abc', 'K7RM2Q', 'https://x.co/?spot=ZZZZZZ', '?myspot=K7RM2Q']) assert.equal(spotFrom(t), null);
});
test('รหัสไม่ซ้ำ และทุกตัวละครมีป้ายหนึ่งจุด', () => {
  assert.equal(new Set(SPOTS.map((s) => s.code)).size, SPOTS.length);
  assert.deepEqual(SPOTS.map((s) => s.actor).sort(), ACTORS.map((a) => a.id).sort());
});
