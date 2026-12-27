import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.Image = class { width = 595; height = 800; decode() { return Promise.resolve(); } };
const { hide, place, focalOf, hit } = await import('../hunt.js');
const { fromDrag, wrap } = await import('../look.js');
const { ACTORS } = await import('../config.js');

test('ทำตามลูกศรแล้วเจอตัวละครเสมอ ทุกขนาดจอและทุกทิศเริ่มต้น', () => {
  for (const [W, H] of [[375, 812], [360, 640], [812, 375], [768, 1024]]) {
    const f = focalOf(W, H, 0, 0);
    for (let i = 0; i < 200; i++) {
      let yaw = i * .7, pitch = Math.sin(i) * 1.1, p;
      const spot = hide(ACTORS[i % 4], fromDrag(yaw, pitch));
      p = place(spot, fromDrag(yaw, pitch), W, H, f);
      assert.ok(!p.visible, 'ต้องไม่เห็นตั้งแต่แรก');
      for (let n = 0; n < 200 && !p.visible; n++) {
        if (p.sideways) yaw = wrap(yaw + Math.sign(p.turn) * .05); else pitch += Math.sign(p.lift) * .04;
        p = place(spot, fromDrag(yaw, pitch), W, H, f);
      }
      assert.ok(p.visible && hit(p, p.mx, p.my), `${W}x${H} รอบ ${i}`);
    }
  }
});
