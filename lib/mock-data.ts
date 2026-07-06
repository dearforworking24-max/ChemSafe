// lib/mock-data.ts
export interface Chemical {
  id: string;
  nameTH: string;
  nameEN: string;
  formula: string;
  mw: string;
  cas: string;
  description: string;
  riskLevel: 'ความเสี่ยงสูง' | 'ความเสี่ยงปานกลาง' | 'ความเสี่ยงต่ำ';
  ghsLabels: { label: string; type: 'danger' | 'warning' | 'env' }[];
}

export const mockChemicals: Chemical[] = [
  {
    id: '1',
    nameTH: 'กรดซัลฟิวริก',
    nameEN: 'Sulfuric Acid',
    formula: 'H₂SO₄',
    mw: '98.079 g/mol',
    cas: '7664-93-9',
    description: 'กรดแก่ที่มีความกัดกร่อนสูง ใช้ในอุตสาหกรรมเคมีและแบตเตอรี่',
    riskLevel: 'ความเสี่ยงสูง',
    ghsLabels: [
      { label: 'กัดกร่อน', type: 'danger' },
      { label: 'ระคายเคือง', type: 'warning' },
    ],
  },
  {
    id: '2',
    nameTH: 'โซเดียมไฮดรอกไซด์',
    nameEN: 'Sodium Hydroxide',
    formula: 'NaOH',
    mw: '39.997 g/mol',
    cas: '1310-73-2',
    description: 'ด่างแก่ที่มีความกัดกร่อนสูง ใช้ในการผลิตสบู่และทำความสะอาด',
    riskLevel: 'ความเสี่ยงสูง',
    ghsLabels: [
      { label: 'กัดกร่อน', type: 'danger' },
      { label: 'ระคายเคือง', type: 'warning' },
    ],
  },
  {
    id: '3',
    nameTH: 'เอทานอล',
    nameEN: 'Ethanol',
    formula: 'C₂H₅OH',
    mw: '46.07 g/mol',
    cas: '64-17-5',
    description: 'แอลกอฮอล์ที่ใช้เป็นตัวทำละลายและเชื้อเพลิง',
    riskLevel: 'ความเสี่ยงปานกลาง',
    ghsLabels: [
      { label: 'ติดไฟง่าย', type: 'danger' },
      { label: 'ระคายเคือง', type: 'warning' },
    ],
  }
];

// เพิ่มต่อท้ายไฟล์ lib/mock-data.ts

export interface ReactionRule {
  chem1Id: string;
  chem2Id: string;
  isCompatible: boolean;
  dangerLevel: 'อันตรายร้ายแรง' | 'เฝ้าระวัง' | 'ปลอดภัย';
  resultDescription: string;
}

// ข้อมูลจำลองผลการผสมสารเคมี
export const mockReactions: ReactionRule[] = [
  {
    chem1Id: '1', // กรดซัลฟิวริก
    chem2Id: '2', // โซเดียมไฮดรอกไซด์
    isCompatible: false,
    dangerLevel: 'อันตรายร้ายแรง',
    resultDescription: 'ปฏิกิริยาสะเทินรุนแรง (Violent Neutralization) เกิดความร้อนสูงมากอย่างรวดเร็ว (Exothermic) อาจทำให้สารละลายเดือดพล่านและกระเด็นใส่ผู้ปฏิบัติงานได้'
  },
  {
    chem1Id: '1', // กรดซัลฟิวริก
    chem2Id: '3', // เอทานอล
    isCompatible: false,
    dangerLevel: 'เฝ้าระวัง',
    resultDescription: 'เมื่อผสมกันจะเกิดความร้อน และอาจเกิดปฏิกิริยาคายน้ำ (Dehydration) ควรผสมอย่างระมัดระวังโดยค่อยๆ เทกรดลงในแอลกอฮอล์ช้าๆ'
  },
  {
    chem1Id: '2', // โซเดียมไฮดรอกไซด์
    chem2Id: '3', // เอทานอล
    isCompatible: true,
    dangerLevel: 'ปลอดภัย',
    resultDescription: 'สามารถผสมกันได้ ไม่เกิดปฏิกิริยารุนแรง (มักใช้ในการเตรียมสารละลายเบสในตัวทำละลายอินทรีย์)'
  }
];