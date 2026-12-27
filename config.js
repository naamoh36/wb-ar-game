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
