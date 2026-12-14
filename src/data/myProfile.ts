import type { AppState, Category, FixedBill } from '../types/finance';

// ชุดตั้งต้นของผม: แค่หมวดกับบิล ไม่มีตัวเลขรายรับในโค้ด
// (repo นี้เป็น public — รายรับจริงให้กรอกในแอป ข้อมูลอยู่ในเครื่องเท่านั้น)

// ไม่มีค่ารถ (มีรถรับส่ง) เลยไม่มีหมวดเดินทาง
export const MY_CATEGORIES: Category[] = [
  { id: 'food', name: 'อาหาร', icon: '🍽️', color: '#f97316', monthlyCap: 5000 },
  { id: 'other', name: 'ค่าอื่นๆ (ของใช้/มือถือ/จิปาถะ)', icon: '📦', color: '#64748b', monthlyCap: 3000 },
];

export function createMyState(): AppState {
  const fixedBills: FixedBill[] = [
    { id: 'bill-dorm', name: 'ค่าหอ', amount: 0, dueDay: 5, paidMonths: [] },
  ];

  return {
    version: 1,
    // เก็บเงิน 25% ของรายรับ (แก้ได้ในหน้า กฎการเงิน & สำรอง)
    savingsGoal: { mode: 'percent', value: 25 },
    categories: MY_CATEGORIES,
    transactions: [],
    fixedBills,
  };
}
