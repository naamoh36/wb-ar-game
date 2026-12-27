import { SITE, SPOTS } from './config.js?v=261228010138';

export const linkFor = (spot) => `${SITE}?spot=${spot.code}&openExternalBrowser=1`; // ค่าหลังทำให้ LINE เปิดใน Safari หรือ Chrome
// ข้อความใน QR -> จุดในงาน (null = ไม่ใช่ป้ายของเกม)
export function spotFrom(text) {
  const code = /[?&]spot=([A-Za-z0-9]+)/.exec(text || '')?.[1]?.toUpperCase();
  return SPOTS.find((s) => s.code === code) || null;
}

let reader = null;
export function loadReader() { // ไฟล์ตัวอ่านโหลดเฉพาะเมื่อจะสแกน
  return reader ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = './vendor/jsQR.js'; s.onload = ok;
    s.onerror = () => { reader = null; s.remove(); no(new Error('jsQR')); };
    document.head.append(s);
  });
}
let c = null, x = null;
// อ่านสี่เหลี่ยมกลางภาพ คืนข้อความใน QR หรือ null
export function readFrame(video) {
  const side = Math.min(video.videoWidth, video.videoHeight);
  if (!side || !globalThis.jsQR) return null;
  if (!c) { c = document.createElement('canvas'); x = c.getContext('2d', { willReadFrequently: true }); }
  const S = c.width = c.height = Math.min(600, side);
  x.drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, S, S);
  return jsQR(x.getImageData(0, 0, S, S).data, S, S, { inversionAttempts: 'dontInvert' })?.data || null;
}
