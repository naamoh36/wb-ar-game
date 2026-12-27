// แก้ข้อความและค่าของเกมได้ที่ไฟล์นี้
export const CONFIG = {
  brand: 'Buga Buga NLP Wonder Brain',
  distance: 3,        // ตัวละครยืนห่างกี่เมตร (น้อย = ตัวใหญ่ขึ้น)
  eye: 1.2,           // ความสูงที่ถือมือถือ เป็นเมตร (เด็กเล็กใช้ราว 1)
  fov: 64,            // มุมมองด้านยาวของกล้องหลัง เป็นองศา (ตัวละครเลื่อนเร็วหรือช้ากว่าห้องจริง ให้ปรับค่านี้)
  hideFrom: 80,       // ซ่อนห่างจากทิศที่หันอยู่ อย่างน้อยกี่องศา
  hideTo: 180,        // และมากที่สุดกี่องศา
};

// tall = ความสูงของตัวละครเป็นเมตร
export const ACTORS = [
  { id: 'blue', name: 'Buga Buga', img: 'dino-blue.webp', tall: 1.2 },
  { id: 'pink', name: 'Kimby', img: 'dino-pink.webp', tall: 1.15 },
  { id: 'orange', name: 'Koco', img: 'dino-orange.webp', tall: 1.2 },
  { id: 'grey', name: 'Johnny', img: 'dino-grey.webp', tall: 1.45 },
];

// ที่อยู่เว็บ ใช้สร้าง QR บนป้าย
export const SITE = 'https://naamoh36.github.io/wb-ar-game/';

// ป้ายแต่ละจุด: actor = ตัวละครที่ซ่อนอยู่, room = ชื่อห้อง, hint = คำใบ้
// code = รหัสใน QR ถ้าเปลี่ยนต้องพิมพ์ป้ายใหม่
// *** ชื่อห้องและคำใบ้ตอนนี้เป็นตัวอย่าง แก้ให้ตรงกับงานจริงก่อนวันงาน ***
export const SPOTS = [
  { code: 'K7RM2Q', actor: 'blue', room: 'ห้องที่ 1', hint: 'ใกล้ประตูทางเข้า' },
  { code: 'W4XJ9T', actor: 'pink', room: 'ห้องที่ 2', hint: 'ข้างชั้นหนังสือ' },
  { code: 'H8PC3V', actor: 'orange', room: 'ห้องที่ 3', hint: 'มุมที่มีของเล่น' },
  { code: 'N5ZD6F', actor: 'grey', room: 'ห้องที่ 4', hint: 'ริมหน้าต่างบานใหญ่' },
];
