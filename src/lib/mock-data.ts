import { Goals, MealLog } from "./types";
import { getLocalDateString, shiftDate } from "./date";

export const DEFAULT_GOALS: Goals = {
  id: "demo-goals-1",
  daily_calories: 1800,
  daily_protein: 120,
  daily_sodium: 2000,
  updated_at: new Date().toISOString(),
};

export function generateMockMeals(): MealLog[] {
  const today = getLocalDateString();
  const now = Date.now();

  const d = (offsetDays: number) => shiftDate(today, -offsetDays);
  const t = (offsetDays: number, hour: number, minute: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - offsetDays);
    dt.setHours(hour, minute, 0, 0);
    return dt.toISOString();
  };

  return [
    // วันนี้ (offset 0)
    {
      id: "mock-today-1",
      log_date: d(0),
      food_name: "ข้าวอกไก่ย่าง ไข่ต้ม 2 ฟอง",
      calories: 520,
      protein: 48,
      sodium: 490,
      note: "ไม่ราดน้ำจิ้มเพิ่ม ลดโซเดียมได้ดี",
      created_at: t(0, 8, 15),
    },
    {
      id: "mock-today-2",
      log_date: d(0),
      food_name: "กาแฟดำอเมริกาโน่ไม่หวาน",
      calories: 15,
      protein: 0,
      sodium: 10,
      note: "ไม่ใส่นม ไม่ใส่น้ำตาล",
      created_at: t(0, 10, 30),
    },
    {
      id: "mock-today-3",
      log_date: d(0),
      food_name: "เกาเหลาหมูตุ๋น + ข้าวสวย 1 ทัพพี",
      calories: 480,
      protein: 32,
      sodium: 980,
      note: "ซดน้ำซุปไปครึ่งชาม โซเดียมค่อนข้างสูง",
      created_at: t(0, 12, 45),
    },
    // เมื่อวาน (offset 1) — อยู่ในเป้าหมาย
    {
      id: "mock-d1-1",
      log_date: d(1),
      food_name: "โจ๊กอกไก่ใส่ไข่ (ไม่ปรุงเพิ่ม)",
      calories: 360,
      protein: 28,
      sodium: 620,
      note: "มื้อเช้าเบาๆ",
      created_at: t(1, 8, 0),
    },
    {
      id: "mock-d1-2",
      log_date: d(1),
      food_name: "สลัดแซลมอนย่าง น้ำสลัดงาญี่ปุ่น",
      calories: 540,
      protein: 36,
      sodium: 580,
      note: "แยกน้ำสลัด",
      created_at: t(1, 12, 30),
    },
    {
      id: "mock-d1-3",
      log_date: d(1),
      food_name: "ข้าวกะเพราอกไก่คลีน ไข่ดาวน้ำ",
      calories: 610,
      protein: 45,
      sodium: 640,
      note: "คุมโซเดียมและแคลอรี่ได้ครบ",
      created_at: t(1, 18, 20),
    },
    // 2 วันที่แล้ว (offset 2) — อยู่ในเป้าหมาย
    {
      id: "mock-d2-1",
      log_date: d(2),
      food_name: "โอเวอร์ไนท์โอ๊ต + เวย์โปรตีน",
      calories: 420,
      protein: 34,
      sodium: 210,
      note: "หวานน้อยจากกล้วยหอม",
      created_at: t(2, 7, 45),
    },
    {
      id: "mock-d2-2",
      log_date: d(2),
      food_name: "สเต๊กอกไก่ + มันหวานนึ่ง",
      calories: 580,
      protein: 52,
      sodium: 480,
      note: "อิ่มนาน โปรตีนสูง",
      created_at: t(2, 13, 0),
    },
    {
      id: "mock-d2-3",
      log_date: d(2),
      food_name: "ต้มจืดเต้าหู้หมูสับ + ข้าวกล้อง",
      calories: 520,
      protein: 30,
      sodium: 890,
      note: "ไม่ซดน้ำจนหมด",
      created_at: t(2, 18, 50),
    },
    // 3 วันที่แล้ว (offset 3) — อยู่ในเป้าหมาย
    {
      id: "mock-d3-1",
      log_date: d(3),
      food_name: "ไข่กระทะโฮมเมด + ขนมปังโฮลวีต",
      calories: 430,
      protein: 24,
      sodium: 490,
      note: "ใช้น้ำมันสเปรย์",
      created_at: t(3, 8, 10),
    },
    {
      id: "mock-d3-2",
      log_date: d(3),
      food_name: "ข้าวหน้าปลาซาบะย่างซีอิ๊ว",
      calories: 690,
      protein: 38,
      sodium: 820,
      note: "ไขมันดีสูง",
      created_at: t(3, 12, 40),
    },
    {
      id: "mock-d3-3",
      log_date: d(3),
      food_name: "อกไก่ผัดบรอกโคลี + ไข่ต้ม",
      calories: 540,
      protein: 49,
      sodium: 530,
      note: "ปรุงโซเดียมต่ำ",
      created_at: t(3, 18, 30),
    },
    // 4 วันที่แล้ว (offset 4) — เกินทั้งแคลอรี่และโซเดียม
    {
      id: "mock-d4-1",
      log_date: d(4),
      food_name: "ข้าวเหนียวหมูปิ้ง 4 ไม้",
      calories: 680,
      protein: 26,
      sodium: 950,
      note: "หวานและเค็มเล็กน้อย",
      created_at: t(4, 8, 30),
    },
    {
      id: "mock-d4-2",
      log_date: d(4),
      food_name: "ก๋วยเตี๋ยวต้มยำหมูเด้ง",
      calories: 590,
      protein: 24,
      sodium: 1120,
      note: "ซดน้ำซุปเยอะ",
      created_at: t(4, 13, 15),
    },
    {
      id: "mock-d4-3",
      log_date: d(4),
      food_name: "ชาบูหมูสไลซ์ + น้ำจิ้มสุกี้",
      calories: 820,
      protein: 42,
      sodium: 1240,
      note: "มื้อสังสรรค์ โซเดียมเกินเป้า",
      created_at: t(4, 19, 30),
    },
    // 5 วันที่แล้ว (offset 5) — อยู่ในเป้าหมาย
    {
      id: "mock-d5-1",
      log_date: d(5),
      food_name: "กรีกโยเกิร์ต + เบอร์รี่ + กราโนล่า",
      calories: 380,
      protein: 22,
      sodium: 140,
      note: "ช่วยระบบขับถ่าย",
      created_at: t(5, 8, 0),
    },
    {
      id: "mock-d5-2",
      log_date: d(5),
      food_name: "ข้าวยำไก่ย่าง (คลีน)",
      calories: 560,
      protein: 40,
      sodium: 760,
      note: "ไม่ราดน้ำยำเยอะ",
      created_at: t(5, 12, 20),
    },
    {
      id: "mock-d5-3",
      log_date: d(5),
      food_name: "สุกี้น้ำอกไก่ ไม่ซดน้ำ",
      calories: 490,
      protein: 38,
      sodium: 780,
      note: "ผักเยอะ อิ่มสบายท้อง",
      created_at: t(5, 18, 40),
    },
    // 6 วันที่แล้ว (offset 6) — เกินโซเดียม
    {
      id: "mock-d6-1",
      log_date: d(6),
      food_name: "แซนวิชทูน่าโฮลวีต",
      calories: 410,
      protein: 28,
      sodium: 640,
      note: "รองท้องเช้า",
      created_at: t(6, 8, 15),
    },
    {
      id: "mock-d6-2",
      log_date: d(6),
      food_name: "ส้มตำปูปลาร้า + ไก่ย่าง + ข้าวเหนียว",
      calories: 640,
      protein: 34,
      sodium: 1480,
      note: "ระวังหน้าบวมในวันรุ่งขึ้น",
      created_at: t(6, 12, 50),
    },
    {
      id: "mock-d6-3",
      log_date: d(6),
      food_name: "ยำอกไก่ต้ม + วุ้นเส้น",
      calories: 420,
      protein: 36,
      sodium: 610,
      note: "มื้อเย็นเบาๆ",
      created_at: t(6, 19, 0),
    },
  ];
}
