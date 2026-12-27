import { ACTORS, SPOTS } from './config.js?v=261228010138';

// ความคืบหน้าเก็บในเครื่องผู้เล่นเท่านั้น
const KEY = 'wbgame-caught-1', known = new Set(ACTORS.map((a) => a.id));
let caught = [];
try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) caught = [...new Set(s)].filter((id) => known.has(id)); } catch { /* โหมดส่วนตัว หรือข้อมูลเสีย */ }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(caught)); } catch { /* เล่นต่อได้ แต่ปิดแล้วจะหาย */ } };
export const has = (id) => caught.includes(id);
export const count = () => caught.length;
export const total = SPOTS.length;
export const complete = () => SPOTS.every((s) => has(s.actor));
export function add(id) { if (!has(id)) { caught.push(id); keep(); } }
export function clear() { caught = []; keep(); }

export function drawAlbum(list, fresh) {
  list.replaceChildren(...SPOTS.map((s) => {
    const a = ACTORS.find((v) => v.id === s.actor), got = has(a.id);
    const li = document.createElement('li'), pic = new Image(), text = (tag, t) => { const e = document.createElement(tag); e.textContent = t; return e; };
    li.className = `${got ? 'got' : ''} ${fresh === a.id ? 'fresh' : ''}`;
    pic.src = `./assets/${a.img}`; pic.alt = got ? '' : 'ตัวละครที่ยังไม่เจอ';
    li.append(pic, text('h3', got ? a.name : '???'), text('strong', s.room), text('p', got ? 'เจอแล้ว' : s.hint));
    return li;
  }));
}
