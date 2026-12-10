// lib/chemical-engine.ts
// ระบบฐานข้อมูลความปลอดภัยสารเคมีและ Chemical Reactivity Matrix Engine (อิงมาตรฐาน NOAA CAMEO & GHS)

export type RiskLevel = 'ความเสี่ยงสูง' | 'ความเสี่ยงปานกลาง' | 'ความเสี่ยงต่ำ';

export type ReactiveGroup = 
  | 'strong_acid'       // 1. กรดแร่แก่ (เช่น H2SO4, HCl)
  | 'weak_acid'         // 2. กรดอ่อน / กรดอินทรีย์ (เช่น CH3COOH, H3PO4, Benzoic Acid)
  | 'strong_base'       // 3. ด่างแก่ (เช่น NaOH, KOH, TEA)
  | 'weak_base'         // 4. ด่างอ่อน / คาร์บอเนต / เอมีนบัฟเฟอร์ (เช่น NaHCO3, Na2CO3, Tris Base)
  | 'flammable_liquid'  // 5. ของเหลวไวไฟ (เช่น Ethanol, Acetone, Hexane, Ethyl Acetate)
  | 'flammable_solid'   // 6. ของแข็งไวไฟ / สารอินทรีย์ติดไฟ (เช่น Naphthalene)
  | 'oxidizer'          // 7. สารออกซิไดซ์แรง (เช่น HNO3 68%, H2O2, KMnO4, AgNO3)
  | 'water_reactive'    // 8. สารทำปฏิกิริยารุนแรงกับน้ำ / โลหะว่องไว (เช่น Na, Mg, Zn)
  | 'cyanide'           // 9. สารประกอบไซยาไนด์ (เช่น KCN, NaCN)
  | 'sulfide'           // 10. สารประกอบซัลไฟด์ (เช่น Na2S)
  | 'organic_solvent'   // 11. ตัวทำละลายอินทรีย์ทั่วไป / แอลดีไฮด์ (เช่น DCM, DMF, DMSO, Formalin)
  | 'salt_neutral';     // 12. เกลืออนินทรีย์และสารทั่วไปที่เป็นกลาง (เช่น NaCl, H2O, Glucose, KCl)

export interface ChemicalItem {
  id: string;
  lab_id?: string;
  name_th: string;
  name_en: string;
  formula: string;
  cas_number: string;
  risk_level: RiskLevel;
  reactive_group: ReactiveGroup;
  quantity: number;
  min_quantity?: number;
  unit: string;
  storage_location: string; // เช่น 'ตู้ดูดควัน A-01', 'ตู้เก็บสารไวไฟ F-02', 'ตู้เก็บกรด AC-01'
  shelf_code: string;
  description: string;
  molecular_weight: string;
  density: string;
  flash_point?: string;
  expire_date?: string;
  lot_no?: string;
  image_url?: string;
  ghs_pictograms: ('flame' | 'corrosive' | 'skull' | 'exclamation' | 'health_hazard' | 'environment' | 'oxidizer' | 'gas_cylinder')[];
  nfpa: {
    health: number;       // 0-4 (สีน้ำเงิน)
    flammability: number; // 0-4 (สีแดง)
    instability: number;  // 0-4 (สีเหลือง)
    special?: 'W' | 'OX' | 'SA' | 'COR' | 'ACID' | 'ALK'; // สีขาว
  };
  ppe: string[];
  first_aid: {
    inhalation: string;
    skin: string;
    eyes: string;
    ingestion: string;
  };
  storage_rules: string;
  disposal_instructions: string;
}

export function getEffectiveMinQuantity(
  chem: Pick<ChemicalItem, 'min_quantity' | 'unit'>
): number {
  if (typeof chem.min_quantity === 'number' && chem.min_quantity > 0) {
    return chem.min_quantity;
  }
  const u = (chem.unit || '').trim().toLowerCase();
  if (u === 'l' || u === 'kg') return 1;
  if (u === 'g') return 200;
  return 500;
}

export function isChemicalLowStock(
  chem: Pick<ChemicalItem, 'quantity' | 'min_quantity' | 'unit'>
): boolean {
  return (chem.quantity || 0) <= getEffectiveMinQuantity(chem);
}

export function getChemicalExpiryStatus(
  expireDate?: string,
  warnDays = 30
): {
  status: 'none' | 'expired' | 'expiring_soon' | 'valid';
  daysLeft: number | null;
  label: string;
} {
  if (!expireDate || !expireDate.trim()) {
    return { status: 'none', daysLeft: null, label: 'ยังไม่ระบุวันหมดอายุ' };
  }
  const parsed = new Date(`${expireDate.trim()}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { status: 'none', daysLeft: null, label: expireDate };
  }
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysLeft = Math.round((parsed.getTime() - todayMidnight.getTime()) / 86400000);

  if (daysLeft < 0) {
    return {
      status: 'expired',
      daysLeft,
      label: `หมดอายุแล้ว (${Math.abs(daysLeft)} วัน)`,
    };
  }
  if (daysLeft <= warnDays) {
    return {
      status: 'expiring_soon',
      daysLeft,
      label: daysLeft === 0 ? 'หมดอายุวันนี้' : `ใกล้หมดอายุใน ${daysLeft} วัน`,
    };
  }
  return { status: 'valid', daysLeft, label: expireDate };
}

// Verified canonical PubChem compound names mapped by CAS Number for 100% reliable 2D depiction
const CAS_TO_PUBCHEM_COMPOUND: Record<string, string | null> = {
  '7664-93-9': 'Sulfuric acid',
  '64-17-5': 'Ethanol',
  '67-64-1': 'Acetone',
  '75-09-2': 'Dichloromethane',
  '110-54-3': 'Hexane',
  '109-99-9': 'Tetrahydrofuran',
  '64-19-7': 'Acetic acid',
  '141-78-6': 'Ethyl acetate',
  '7647-01-0': 'Hydrochloric acid',
  '1310-73-2': 'Sodium hydroxide',
  '877-24-7': 'Potassium hydrogen phthalate',
  '7761-88-8': 'Silver nitrate',
  '7722-64-7': 'Potassium permanganate',
  '77-09-8': 'Phenolphthalein',
  '151-50-8': 'Potassium cyanide',
  '151-21-3': 'Sodium dodecyl sulfate',
  '7722-84-1': 'Hydrogen peroxide',
  '77-86-1': 'Tromethamine',
  '7440-23-5': 'Sodium',
  '7758-99-8': 'Copper(II) sulfate pentahydrate',
  '7697-37-2': 'Nitric acid',
  '108-95-2': 'Phenol',
  '67-68-5': 'Dimethyl sulfoxide',
  '68-12-2': 'N,N-Dimethylformamide',
  '121-44-8': 'Triethylamine',
  '7664-38-2': 'Phosphoric acid',
  '1310-58-3': 'Potassium hydroxide',
  '10043-52-4': 'Calcium chloride',
  '7732-18-5': 'Water',
  '547-58-0': 'Methyl orange',
  '50-00-0': 'Formaldehyde',
  '7647-14-5': 'Sodium chloride',
  '1313-84-4': 'Sodium sulfide',
  '57-13-6': 'Urea',
  '9048-46-8': null, // Macromolecular Protein Complex (BSA 66.5 kDa)
  '7439-95-4': 'Magnesium',
  '7440-66-6': 'Zinc',
  '7705-08-0': 'Ferric chloride',
  '100-52-7': 'Benzaldehyde',
  '65-85-0': 'Benzoic acid',
  '91-20-3': 'Naphthalene',
  '144-55-8': 'Sodium bicarbonate',
  '497-19-8': 'Sodium carbonate',
  '10361-37-2': 'Barium chloride dihydrate',
  '10099-74-8': 'Lead(II) nitrate',
  '50-99-7': 'D-Glucose',
  '6104-58-1': 'Coomassie Brilliant Blue G-250',
  '7447-40-7': 'Potassium chloride',
  '112926-00-8': 'Silicon dioxide',
  '10102-17-7': 'Sodium thiosulfate pentahydrate',
};

export function sanitizeChemicalNameForPubChem(rawNameEn?: string): string {
  if (!rawNameEn) return '';
  return rawNameEn
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\d+([.,]\d+)?\s*%/g, '')
    .replace(
      /\b(Absolute|Glacial|AR Grade|HPLC Grade|USP Grade|Scintillation Grade|Extra Pure|Pure|AR|HPLC|Primary Standard|Indicator Solution|Indicator|Solution|Pellets|Crystals|Ribbon|Powder|Ingot in Kerosene|Fraction V|for Electrophoresis|with Indicator|Deionized|Distilled|Anhydrous|Nonahydrate|Pentahydrate|Dihydrate|Grade)\b/gi,
      ''
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
}

// Multi-stage 2D chemical structure URL waterfall (PubChem CDN primary -> CAS -> Clean Name -> NCI Cactus)
export function getChemicalStructureUrls(chemical: {
  image_url?: string;
  cas?: string;
  cas_number?: string;
  nameEN?: string;
  name_en?: string;
}): string[] {
  const urls: string[] = [];
  if (chemical.image_url && chemical.image_url.trim()) {
    urls.push(chemical.image_url.trim());
  }

  const rawCas = (chemical.cas_number || chemical.cas || '').trim();
  const hasValidCas = /^\d+-\d+-\d+$/.test(rawCas);

  if (hasValidCas && Object.prototype.hasOwnProperty.call(CAS_TO_PUBCHEM_COMPOUND, rawCas)) {
    const mapped = CAS_TO_PUBCHEM_COMPOUND[rawCas];
    if (mapped === null) {
      return urls; // Macromolecule -> skip straight to clean Biomolecule Formula Card
    }
    urls.push(
      `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(mapped)}/PNG?image_size=300x300`
    );
  }

  const cleanName = sanitizeChemicalNameForPubChem(chemical.name_en || chemical.nameEN || '');
  if (cleanName) {
    const byName = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(cleanName)}/PNG?image_size=300x300`;
    if (!urls.includes(byName)) urls.push(byName);
  }

  if (hasValidCas) {
    const byCasPubChem = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/${encodeURIComponent(rawCas)}/PNG?image_size=300x300`;
    if (!urls.includes(byCasPubChem)) urls.push(byCasPubChem);
    urls.push(`https://cactus.nci.nih.gov/chemical/structure/${encodeURIComponent(rawCas)}/image`);
  }

  return urls;
}

// ฐานข้อมูลสารเคมีมาตรฐานประจำห้องปฏิบัติการ
export const INITIAL_CHEMICALS: ChemicalItem[] = [
  {
    id: 'chem-001',
    name_th: 'กรดซัลฟิวริก (กรดกำมะถัน)',
    name_en: 'Sulfuric Acid',
    formula: 'H₂SO₄',
    cas_number: '7664-93-9',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_acid',
    quantity: 2500,
    unit: 'ml',
    storage_location: 'ตู้เก็บกรดเฉพาะทาง (Acid Cabinet)',
    shelf_code: 'ACID-A1',
    description: 'กรดแก่ที่มีคุณสมบัติกัดกร่อนสูงและดึงน้ำได้ดีมาก (Dehydrating agent)',
    molecular_weight: '98.08 g/mol',
    density: '1.84 g/cm³',
    ghs_pictograms: ['corrosive', 'skull'],
    nfpa: { health: 3, flammability: 0, instability: 2, special: 'W' },
    ppe: ['แว่นตานิรภัยแบบครอบ (Goggles)', 'ถุงมือยางชนิดหนา (Heavy Nitrile/Neoprene)', 'เสื้อกาวน์กันสารเคมี', 'หน้ากากป้องกันไอระเหยกรด (Acid Gas Respirator)'],
    first_aid: {
      inhalation: 'ย้ายผู้ป่วยไปในที่อากาศบริสุทธิ์ หากหายใจติดขัดให้ออกซิเจน รีบนำส่งแพทย์ทันที',
      skin: 'ล้างด้วยน้ำสะอาดปริมาณมากทันทีอย่างน้อย 15-20 นาที ถอดเสื้อผ้าที่เปื้อนออก และพบแพทย์',
      eyes: 'ล้างตาทันทีด้วยน้ำสะอาดหรือน้ำเกลือต่อเนื่องอย่างน้อย 15 นาที โดยเปิดเปลือกตาไว้ แล้วรีบพบแพทย์',
      ingestion: 'ห้ามทำให้อาเจียนเด็ดขาด บ้วนปากด้วยน้ำสะอาด ให้ดื่มน้ำหรือนมตามเล็กน้อย และรีบนำส่งแพทย์ด่วน'
    },
    storage_rules: 'จัดเก็บในตู้เก็บกรดที่มีระบบระบายอากาศ ห้ามวางใกล้เบสแก่ โลหะ สารไวไฟ และสารประกอบไซยาไนด์',
    disposal_instructions: 'เจือจางด้วยน้ำเย็นอย่างช้าๆ แล้วปรับสภาพความเป็นกรดด้วยด่างอ่อน (เช่น NaHCO3) ก่อนส่งบำบัด'
  },
  {
    id: 'chem-002',
    name_th: 'โซเดียมไฮดรอกไซด์ (โซดาไฟ)',
    name_en: 'Sodium Hydroxide',
    formula: 'NaOH',
    cas_number: '1310-73-2',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_base',
    quantity: 1800,
    unit: 'g',
    storage_location: 'ตู้เก็บสารประเภทด่าง (Base Cabinet)',
    shelf_code: 'BASE-B1',
    description: 'ด่างแก่ที่มีฤทธิ์กัดกร่อนสูง สามารถทำลายเนื้อเยื่อและทำปฏิกิริยากับไขมันได้รุนแรง',
    molecular_weight: '39.997 g/mol',
    density: '2.13 g/cm³',
    ghs_pictograms: ['corrosive'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'COR' },
    ppe: ['แว่นตากันสารเคมี', 'ถุงมือ Nitrile ทนด่าง', 'เสื้อกาวน์ผ้าหนา', 'กระบังหน้า (Face Shield) เมื่อผสมสารเข้มข้น'],
    first_aid: {
      inhalation: 'นำผู้ป่วยออกสู่ที่โล่งแจ้ง หากมีอาการระคายเคืองคอให้รีบพบแพทย์',
      skin: 'ล้างด้วยน้ำไหลผ่านปริมาณมากๆ ต่อเนื่อง 20 นาที ห้ามใช้กรดล้างเพราะจะเกิดความร้อน',
      eyes: 'ล้างตาด้วยน้ำสะอาดไหลผ่านต่อเนื่องอย่างน้อย 20 นาที รีบไปพบจักษุแพทย์ทันที',
      ingestion: 'ห้ามทำให้อาเจียน บ้วนปากด้วยน้ำสะอาด ดื่มน้ำตามปริมาณพอสมควร และรีบส่งโรงพยาบาล'
    },
    storage_rules: 'เก็บในภาชนะพลาสติกทนด่าง (ห้ามใส่ขวดแก้วจุกฝ้าเพราะจะติดแน่น) เก็บในที่แห้งสนิทและแยกจากกรดทุกชนิด',
    disposal_instructions: 'เจือจางและปรับค่า pH ให้เป็นกลางด้วยกรดเจือจางก่อนส่งกำจัดของเสียด่าง'
  },
  {
    id: 'chem-003',
    name_th: 'เอทานอล (แอลกอฮอล์ 95%)',
    name_en: 'Ethanol 95%',
    formula: 'C₂H₅OH',
    cas_number: '64-17-5',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 4500,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet)',
    shelf_code: 'FLAM-F1',
    description: 'ตัวทำละลายอินทรีย์ที่ระเหยและติดไฟได้ง่าย ใช้เป็นตัวทำละลายและสารฆ่าเชื้อ',
    molecular_weight: '46.07 g/mol',
    density: '0.789 g/cm³',
    flash_point: '13 °C',
    ghs_pictograms: ['flame', 'exclamation'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือยางสังเคราะห์ (Nitrile)', 'เสื้อกาวน์แล็บผ้าฝ้าย (กันไฟฟ้าสถิต)'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่ที่มีอากาศถ่ายเทสะดวก',
      skin: 'ล้างทำความสะอาดด้วยสบู่และน้ำ',
      eyes: 'ล้างด้วยน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำสะอาดตามมากๆ และสังเกตอาการ'
    },
    storage_rules: 'เก็บในตู้เซฟตี้สารไวไฟ ห่างจากประกายไฟ ความร้อน กรดแก่ และสารออกซิไดซ์อย่างเด็ดขาด',
    disposal_instructions: 'เก็บรวบรวมในถังของเสียตัวทำละลายอินทรีย์ไม่ฮาโลเจน (Non-halogenated Organic Waste)'
  },
  {
    id: 'chem-004',
    name_th: 'กรดไฮโดรคลอริก (กรดเกลือ 37%)',
    name_en: 'Hydrochloric Acid 37%',
    formula: 'HCl',
    cas_number: '7647-01-0',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_acid',
    quantity: 1200,
    unit: 'ml',
    storage_location: 'ตู้ดูดควันเก็บกรดระเหย (Fume Hood Storage)',
    shelf_code: 'ACID-A2',
    description: 'กรดแร่ที่ปล่อยไอระเหยกรดรุนแรง มีฤทธิ์กัดกร่อนระบบทางเดินหายใจและโลหะ',
    molecular_weight: '36.46 g/mol',
    density: '1.19 g/cm³',
    ghs_pictograms: ['corrosive', 'skull', 'health_hazard'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'ACID' },
    ppe: ['แว่นครอบตานิรภัย', 'ถุงมือ Neoprene/Nitrile หนา', 'เสื้อกาวน์แล็บ', 'ทำงานในตู้ดูดควันเท่านั้น'],
    first_aid: {
      inhalation: 'รีบย้ายออกจากบริเวณที่มีไอระเหยกรด ให้ออกซิเจนและนำส่งแพทย์',
      skin: 'ล้างด้วยน้ำสะอาดไหลผ่าน 15 นาที ถอดเสื้อผ้าปนเปื้อนออกทันที',
      eyes: 'ล้างตาด้วยน้ำสะอาดไม่น้อยกว่า 15 นาที พบแพทย์ด่วน',
      ingestion: 'ห้ามทำให้อาเจียน ให้บ้วนปากและรีบนำส่งแพทย์ทันที'
    },
    storage_rules: 'เก็บในตู้ดูดควันหรือตู้ทนกรด ห้ามเก็บรวมกับด่างเข้มข้น สารออกซิไดซ์ และสารฟอกขาว (Bleach)',
    disposal_instructions: 'ปรับสภาพความเป็นกรดให้เป็นกลางด้วยปูนขาวหรือโซเดียมไบคาร์บอเนตก่อนทิ้งลงระบบบำบัด'
  },
  {
    id: 'chem-005',
    name_th: 'โพแทสเซียมไซยาไนด์',
    name_en: 'Potassium Cyanide',
    formula: 'KCN',
    cas_number: '151-50-8',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'cyanide',
    quantity: 250,
    unit: 'g',
    storage_location: 'ตู้ล็อกนิรภัยสารควบคุมพิเศษ (Poison Lockbox)',
    shelf_code: 'TOXIC-L1',
    description: 'สารประกอบไซยาไนด์ที่มีพิษร้ายแรงเฉียบพลัน ห้ามสัมผัสกรดเด็ดขาดเพราะจะเกิดก๊าซไซยาไนด์',
    molecular_weight: '65.12 g/mol',
    density: '1.52 g/cm³',
    ghs_pictograms: ['skull', 'health_hazard', 'environment'],
    nfpa: { health: 4, flammability: 0, instability: 0 },
    ppe: ['ชุดคลุมป้องกันสารพิษ', 'ถุงมือ Butyl Rubber 2 ชั้น', 'หน้ากากกรองสารพิษแบบเต็มหน้า (Full-face respirator)', 'ทำงานในตู้ดูดควันระบบปิด'],
    first_aid: {
      inhalation: 'ผู้ช่วยเหลือต้องสวมหน้ากากป้องกันตนเองก่อน รีบนำผู้ป่วยออกมาและให้ออกซิเจน 100% พร้อมฉีดสารแก้พิษ (Cyanide Antidote Kit) ภายใต้การดูแลของแพทย์',
      skin: 'ล้างน้ำปริมาณมากทันที ถอดเสื้อผ้าออก นำส่งแพทย์ด่วน',
      eyes: 'ล้างตา 15 นาที นำส่งแพทย์ด่วน',
      ingestion: 'ให้ดื่ม Antidote ตามแผนการรักษาฉุกเฉิน และส่งโรงพยาบาลทันที'
    },
    storage_rules: 'ต้องล็อกกุญแจตลอดเวลา ห้ามวางใกล้กรดทุกชนิดแม้แต่ไอระเหยกรด',
    disposal_instructions: 'ต้องผ่านกระบวนการออกซิไดซ์ด้วยสารละลาย Sodium Hypochlorite ในสภาวะด่างเข้มข้นเท่านั้น'
  },
  {
    id: 'chem-006',
    name_th: 'ไฮโดรเจนเปอร์ออกไซด์ 30%',
    name_en: 'Hydrogen Peroxide 30%',
    formula: 'H₂O₂',
    cas_number: '7722-84-1',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'oxidizer',
    quantity: 1000,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารออกซิไดซ์ (Oxidizer Cabinet)',
    shelf_code: 'OX-O1',
    description: 'สารออกซิไดซ์เข้มข้นสูง สามารถเร่งการติดไฟและทำปฏิกิริยารุนแรงกับสารอินทรีย์',
    molecular_weight: '34.01 g/mol',
    density: '1.11 g/cm³',
    ghs_pictograms: ['oxidizer', 'corrosive', 'health_hazard'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'OX' },
    ppe: ['แว่นตานิรภัย', 'ถุงมือไวนิลหรือพีวีซี (หลีกเลี่ยงถุงมือผ้า/หนัง)', 'เสื้อกาวน์กันสารเคมี'],
    first_aid: {
      inhalation: 'นำสู่ที่อากาศบริสุทธิ์',
      skin: 'ล้างผิวหนังด้วยน้ำสะอาดทันที (หากสัมผัสจะเห็นผิวขาวชั่วคราว)',
      eyes: 'ล้างตาทันทีอย่างน้อย 15 นาที และไปพบแพทย์',
      ingestion: 'ดื่มน้ำสะอาดปริมาณมาก ห้ามทำให้อาเจียน'
    },
    storage_rules: 'เก็บในที่เย็น มืด และมีรูระบายแรงดัน (Vented cap) ห้ามสัมผัสสารอินทรีย์ ตัวทำละลายไวไฟ และโลหะหนัก',
    disposal_instructions: 'เจือจางด้วยน้ำปริมาณมากแล้วปล่อยให้สลายตัวเป็นน้ำและออกซิเจน'
  },
  {
    id: 'chem-007',
    name_th: 'อะซิโตน (Acetone)',
    name_en: 'Acetone',
    formula: 'CH₃COCH₃',
    cas_number: '67-64-1',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 3000,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet)',
    shelf_code: 'FLAM-F2',
    description: 'ตัวทำละลายอินทรีย์ระเหยเร็วมาก ติดไฟง่าย ไอระเหยหนักกว่าอากาศ',
    molecular_weight: '58.08 g/mol',
    density: '0.784 g/cm³',
    flash_point: '-20 °C',
    ghs_pictograms: ['flame', 'exclamation'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['แว่นตากันสารเคมี', 'ถุงมือ Butyl Rubber', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่อากาศบริสุทธิ์',
      skin: 'ล้างด้วยน้ำและสบู่',
      eyes: 'ล้างตาด้วยน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำตาม ไม่ต้องทำให้อาเจียน'
    },
    storage_rules: 'เก็บในตู้เก็บสารไวไฟ อุณหภูมิไม่เกิน 25°C ห้ามมีประกายไฟหรือสารออกซิไดซ์',
    disposal_instructions: 'เก็บรวบรวมในถังของเสียตัวทำละลายอินทรีย์ไม่ฮาโลเจน'
  },
  {
    id: 'chem-008',
    name_th: 'โซเดียมคลอไรด์ (เกลือแกง)',
    name_en: 'Sodium Chloride',
    formula: 'NaCl',
    cas_number: '7647-14-5',
    risk_level: 'ความเสี่ยงต่ำ',
    reactive_group: 'salt_neutral',
    quantity: 5000,
    unit: 'g',
    storage_location: 'ชั้นวางสารเคมีทั่วไป (General Reagent Shelf)',
    shelf_code: 'GEN-G1',
    description: 'สารประกอบไอออนิกทั่วไป มีความเสถียรสูง ใช้งานทั่วไปในการเตรียมสารละลายบัฟเฟอร์',
    molecular_weight: '58.44 g/mol',
    density: '2.16 g/cm³',
    ghs_pictograms: [],
    nfpa: { health: 1, flammability: 0, instability: 0 },
    ppe: ['แว่นตานิรภัยพื้นฐาน', 'ถุงมือยางทั่วไป'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาดหากมีผงเข้าตา',
      ingestion: 'ดื่มน้ำสะอาด'
    },
    storage_rules: 'เก็บในที่แห้งและปิดฝาให้สนิทเพื่อกันความชื้น',
    disposal_instructions: 'สามารถละลายน้ำทิ้งลงท่อน้ำทิ้งที่มีระบบบำบัดได้'
  }
];

// -------------------------------------------------------------
// Chemical Reactivity Matrix Algorithm (อิงมาตรฐาน NOAA CAMEO)
// -------------------------------------------------------------

export interface CompatibilityResult {
  isCompatible: boolean;
  dangerLevel: 'อันตรายร้ายแรง' | 'เฝ้าระวัง' | 'ปลอดภัย';
  hazardTitle: string;
  reactionType: string;
  hazardDescription: string;
  chemicalEquation?: string;
  generatedHazards: string[];
  ppeRequirements: string[];
  emergencyAction: string;
}

// ตาราง Matrix วิเคราะห์ปฏิกิริยาเคมีระหว่างกลุ่มสาร (ครบทั้ง 12 กลุ่มมาตรฐาน NOAA CAMEO)
export function evaluateChemicalCompatibility(chem1: ChemicalItem, chem2: ChemicalItem): CompatibilityResult {
  const g1 = chem1.reactive_group;
  const g2 = chem2.reactive_group;
  const hasPair = (a: ReactiveGroup, b: ReactiveGroup) => (g1 === a && g2 === b) || (g1 === b && g2 === a);
  const isAcid = (g: ReactiveGroup) => g === 'strong_acid' || g === 'weak_acid';
  const isCombustibleOrganic = (g: ReactiveGroup) =>
    g === 'flammable_liquid' || g === 'flammable_solid' || g === 'organic_solvent';

  // ตรวจสอบกรณีผสมสารชนิดเดียวกัน
  if (chem1.id === chem2.id || (chem1.cas_number && chem1.cas_number !== '-' && chem1.cas_number === chem2.cas_number)) {
    return {
      isCompatible: true,
      dangerLevel: 'ปลอดภัย',
      hazardTitle: 'สารเคมีชนิดเดียวกัน',
      reactionType: 'ไม่มีปฏิกิริยาเคมี',
      hazardDescription: `เป็นการผสมสาร ${chem1.name_th} ชนิดเดียวกัน ไม่เกิดปฏิกิริยาเคมีที่เป็นอันตรายเพิ่มเติม`,
      generatedHazards: ['ไม่มีความเสี่ยงจากปฏิกิริยาข้ามชนิด'],
      ppeRequirements: chem1.ppe,
      emergencyAction: 'ใช้งานตามขั้นตอนมาตรฐานปฏิบัติการของสารนั้นๆ'
    };
  }

  // 1. กรดทุกชนิด (กรดแก่ หรือ กรดอ่อน) + ไซยาไนด์ -> ก๊าซพิษ HCN สังหารเฉียบพลัน
  if ((isAcid(g1) && g2 === 'cyanide') || (isAcid(g2) && g1 === 'cyanide')) {
    return {
      isCompatible: false,
      dangerLevel: 'อันตรายร้ายแรง',
      hazardTitle: '☠️ ปล่อยก๊าซพิษไฮโดรเจนไซยาไนด์สังหารเฉียบพลัน (Lethal HCN Gas Release)',
      reactionType: 'Toxic Gas Generation (Hydrogen Cyanide)',
      hazardDescription: `ห้ามผสมหรือจัดเก็บใกล้กันเด็ดขาด! เมื่อกรด (แม้เป็นกรดอ่อนหรือไอกรด) สัมผัสกับเกลือไซยาไนด์ จะปล่อยก๊าซไฮโดรเจนไซยาไนด์ (HCN) ที่มีพิษร้ายแรงถึงชีวิต ยับยั้งการหายใจระดับเซลล์และทำให้เสียชีวิตได้ในไม่กี่นาที`,
      chemicalEquation: `${chem1.formula} + ${chem2.formula} → HCN(g) ↑ + Salt`,
      generatedHazards: ['ก๊าซพิษร้ายแรงเฉียบพลัน (HCN)', 'หยุดระบบหายใจระดับเซลล์และหัวใจล้มเหลว', 'แพร่กระจายทางอากาศรวดเร็ว'],
      ppeRequirements: ['SCBA (เครื่องช่วยหายใจแบบถังอากาศอิสระ)', 'ชุดป้องกันสารเคมีระดับสูงสุด (Hazmat Suit)'],
      emergencyAction: '🚨 อพยพผู้คนออกจากห้องปฏิบัติการและอาคารทันที เปิดระบบระบายอากาศฉุกเฉิน และแจ้งหน่วยกู้ภัยสารเคมีอันตราย (Hazmat) พร้อมเตรียมชุด Cyanide Antidote'
    };
  }

  // 2. กรดทุกชนิด + ซัลไฟด์ -> ก๊าซพิษไข่เน่า H2S ร้ายแรงและไวไฟ
  if ((isAcid(g1) && g2 === 'sulfide') || (isAcid(g2) && g1 === 'sulfide')) {
    return {
      isCompatible: false,
      dangerLevel: 'อันตรายร้ายแรง',
      hazardTitle: '☠️ ปล่อยก๊าซพิษไฮโดรเจนซัลไฟด์รุนแรง (Toxic & Flammable H₂S Gas)',
      reactionType: 'Toxic Gas Generation (Hydrogen Sulfide)',
      hazardDescription: `กรดทำปฏิกิริยากับเกลือซัลไฟด์จะปลดปล่อยก๊าซไฮโดรเจนซัลไฟด์ (H₂S) ซึ่งมีพิษร้ายแรงต่อระบบประสาทและการหายใจ ทำให้ประสาทรับกลิ่นเป็นอัมพาตและหมดสติเฉียบพลัน อีกทั้งยังติดไฟได้`,
      chemicalEquation: `${chem1.formula} + ${chem2.formula} → H₂S(g) ↑ + Salt`,
      generatedHazards: ['ก๊าซพิษไฮโดรเจนซัลไฟด์ (H₂S)', 'อัมพาตระบบทางเดินหายใจ', 'ก๊าซไวไฟ'],
      ppeRequirements: ['หน้ากากช่วยหายใจชนิดมีถังอากาศ (SCBA)', 'แว่นครอบตานิรภัย', 'ถุงมือกันสารเคมี'],
      emergencyAction: '🚨 กลั้นหายใจและอพยพออกจากพื้นที่ทันที เปิดพัดลมระบายอากาศฉุกเฉิน ห้ามทำให้เกิดประกายไฟ และโทรแจ้งเหตุฉุกเฉิน'
    };
  }

  // 3. สารไวต่อน้ำ (โลหะอัลคาไล/โลหะว่องไว) + น้ำ / กรด / ด่าง / สารละลาย
  if (g1 === 'water_reactive' || g2 === 'water_reactive') {
    const otherGroup = g1 === 'water_reactive' ? g2 : g1;
    if (otherGroup !== 'flammable_solid') {
      return {
        isCompatible: false,
        dangerLevel: 'อันตรายร้ายแรง',
        hazardTitle: '💥 ปล่อยก๊าซไฮโดรเจนไวไฟและเสี่ยงระเบิด (Water-Reactive Explosion)',
        reactionType: 'Violent Exothermic Reaction & H₂ Gas Evolution',
        hazardDescription: `สารไวต่อน้ำเมื่อสัมผัสน้ำ ความชื้น กรด หรือสารละลาย จะทำปฏิกิริยาคายความร้อนสูงพร้อมปล่อยก๊าซไฮโดรเจน (H₂) ซึ่งจุดติดไฟและระเบิดได้ทันที ห้ามใช้น้ำดับเพลิงเด็ดขาด`,
        chemicalEquation: `2M + 2H₂O → 2MOH + H₂(g) ↑ + Heat`,
        generatedHazards: ['ก๊าซไฮโดรเจนไวไฟและระเบิดง่าย', 'เพลิงไหม้โลหะอุณหภูมิสูง', 'ด่างกัดกร่อนกระเด็น'],
        ppeRequirements: ['กระบังหน้าและแว่นครอบตานิรภัย', 'ถุงมือกันความร้อนและสารเคมี', 'ถังดับเพลิง Class D หรือทรายแห้งประจำจุด'],
        emergencyAction: 'ใช้ทรายแห้งหรือถังดับเพลิงสำหรับโลหะติดไฟ (Class D) คลุมดับไฟเท่านั้น ห้ามใช้น้ำหรือโฟมที่มีน้ำเป็นส่วนประกอบฉีดเด็ดขาด'
      };
    }
  }

  // 4. สารออกซิไดซ์แรง (เช่น กรดไนตริกเข้มข้น, H2O2, KMnO4) + สารไวไฟ / ตัวทำละลายอินทรีย์
  if ((g1 === 'oxidizer' && isCombustibleOrganic(g2)) || (g2 === 'oxidizer' && isCombustibleOrganic(g1))) {
    return {
      isCompatible: false,
      dangerLevel: 'อันตรายร้ายแรง',
      hazardTitle: '🔥 ปฏิกิริยาออกซิเดชันรุนแรง เสี่ยงลุกไหม้และระเบิด (Rapid Oxidation / Explosion)',
      reactionType: 'Violent Oxidation & Spontaneous Combustion',
      hazardDescription: `อันตรายสูงมาก! สารออกซิไดซ์แรง (เช่น กรดไนตริกเข้มข้น หรือเปอร์แมงกาเนต) เมื่อผสมกับแอลกอฮอล์หรือตัวทำละลายอินทรีย์ไวไฟ จะเกิดความร้อนและก๊าซอย่างรวดเร็วจนลุกติดไฟได้เองหรือระเบิดรุนแรง โดยเฉพาะในภาชนะปิด`,
      chemicalEquation: `Oxidizer (${chem1.formula}) + Organic Fuel (${chem2.formula}) → CO₂ + H₂O + NOₓ/Gas ↑ + Extreme Heat`,
      generatedHazards: ['การระเบิดจากแรงดันก๊าซและความร้อน', 'ลุกติดไฟเองโดยไม่ต้องมีประกายไฟ', 'ไอระเหยพิษกัดกร่อน'],
      ppeRequirements: ['กระบังหน้าป้องกันแรงกระแทก (Face Shield)', 'เสื้อกาวน์ทนไฟ/สารเคมี', 'ถุงมือกันสารเคมีหนา', 'ห้ามผสมในขวดปิดสนิทเด็ดขาด'],
      emergencyAction: '🚨 หยุดการผสมทันที ตัดแหล่งความร้อน หากเกิดเพลิงไหม้ใช้ถังดับเพลิง CO₂ หรือผงเคมีแห้ง และอพยพออกจากระยะอันตราย'
    };
  }

  // 5. กรดแก่ + ด่างแก่ -> ปฏิกิริยาสะเทินคายความร้อนรุนแรง เดือดกระเด็น
  if (hasPair('strong_acid', 'strong_base')) {
    return {
      isCompatible: false,
      dangerLevel: 'อันตรายร้ายแรง',
      hazardTitle: '⚡ ปฏิกิริยาสะเทินคายความร้อนรุนแรง (Violent Exothermic Neutralization)',
      reactionType: 'Violent Neutralization & Boiling Splatter',
      hazardDescription: `เมื่อกรดแก่และด่างแก่สัมผัสกันโดยตรงจะคายความร้อนสูงอย่างฉับพลัน ทำให้น้ำในสารละลายเดือดพล่านและพ่นละอองกรด-ด่างกัดกร่อนกระเด็นใส่ใบหน้าและดวงตา รวมถึงอาจทำให้ภาชนะแก้วแตกร้าว`,
      chemicalEquation: `${chem1.formula} + ${chem2.formula} → Salt + H₂O + Heat (ΔH ≪ 0)`,
      generatedHazards: ['ความร้อนสูงเฉียบพลันจนสารเดือดพุ่ง', 'สารกัดกร่อนกระเด็นเข้าตาและผิวหนัง', 'ภาชนะแก้วแตกจาก Thermal Shock'],
      ppeRequirements: ['กระบังหน้า (Face Shield) + แว่นครอบตานิรภัย', 'ถุงมือ Neoprene หนา', 'เสื้อกาวน์กันสารเคมี', 'ปฏิบัติในตู้ดูดควัน'],
      emergencyAction: 'หากกระเด็นถูกผิวหนังหรือดวงตา ให้ล้างด้วยน้ำสะอาดไหลผ่านต่อเนื่องอย่างน้อย 15–20 นาทีทันที ห้ามใช้กรดหรือด่างล้างสะเทินบนร่างกาย'
    };
  }

  // 6. กรดแก่ + สารออกซิไดซ์ หรือ สารออกซิไดซ์ + ไซยาไนด์/ซัลไฟด์
  if (
    hasPair('strong_acid', 'oxidizer') ||
    hasPair('oxidizer', 'cyanide') ||
    hasPair('oxidizer', 'sulfide')
  ) {
    return {
      isCompatible: false,
      dangerLevel: 'อันตรายร้ายแรง',
      hazardTitle: '⚠️ เกิดก๊าซพิษกัดกร่อนรุนแรงหรือสารประกอบไวระเบิด (Toxic Oxidizing Fumes)',
      reactionType: 'Hazardous Redox & Toxic Halide/Oxide Gas Evolution',
      hazardDescription: `การผสมกรดแก่ (เช่น HCl หรือ H₂SO₄) เข้ากับสารออกซิไดซ์แรง (เช่น KMnO₄) หรือเกลือว่องไว จะก่อให้เกิดก๊าซคลอรีน (Cl₂) ที่มีพิษกัดกร่อนปอดรุนแรง หรือสารออกไซด์ที่ไม่เสถียรและระเบิดได้`,
      generatedHazards: ['ก๊าซพิษกัดกร่อนทางเดินหายใจ (เช่น Cl₂)', 'ปฏิกิริยารีดอกซ์คายความร้อนสูง', 'ความเสี่ยงการระเบิด'],
      ppeRequirements: ['ทำงานในตู้ดูดควันประสิทธิภาพสูงเท่านั้น', 'หน้ากากกรองก๊าซกรด/คลอรีน', 'ถุงมือ Neoprene หนา', 'แว่นครอบตา'],
      emergencyAction: 'ปิดกระจกตู้ดูดควันลงทันที อพยพออกจากบริเวณที่มีกลิ่นฉุนแสบจมูก และระบายอากาศออกจากห้องปฏิบัติการ'
    };
  }

  // 7. กรดแก่ + ตัวทำละลายไวไฟ / สารอินทรีย์ -> คายความร้อนและสะสมไอไวไฟ
  if ((g1 === 'strong_acid' && isCombustibleOrganic(g2)) || (g2 === 'strong_acid' && isCombustibleOrganic(g1))) {
    return {
      isCompatible: false,
      dangerLevel: 'เฝ้าระวัง',
      hazardTitle: '⚡ ปฏิกิริยาคายความร้อนและไอระเหยไวไฟ (Exothermic Dehydration & Flammable Vapor)',
      reactionType: 'Exothermic Reaction & Vapor Hazard',
      hazardDescription: `กรดแร่เข้มข้นทำปฏิกิริยาดึงน้ำและคายความร้อนเมื่อผสมกับแอลกอฮอล์หรือตัวทำละลายอินทรีย์ อาจทำให้ตัวทำละลายจุดเดือดต่ำระเหยเป็นไอไวไฟเข้มข้น ห้ามจัดเก็บไว้ในตู้เดียวกัน`,
      generatedHazards: ['ความร้อนสะสมทำให้ตัวทำละลายเดือด', 'ไอระเหยไวไฟสะสม', 'การย่อยสลายสารอินทรีย์'],
      ppeRequirements: ['แว่นครอบตานิรภัย (Goggles)', 'ถุงมือกันสารเคมี', 'หล่อเย็นในอ่างน้ำแข็ง (Ice Bath) หากจำเป็นต้องทำปฏิกิริยา'],
      emergencyAction: 'แยกตู้จัดเก็บออกจากกัน (ตู้กรดแยกจากตู้สารไวไฟ) หากต้องผสมในการทดลองต้องค่อยๆ หยดช้าๆ ภายใต้ตู้ดูดควันและควบคุมอุณหภูมิ'
    };
  }

  // 8. กรด + ด่างอ่อน/คาร์บอเนต หรือ กรดอ่อน + ด่างแก่ -> คายความร้อนปานกลาง / เกิดฟองก๊าซ CO2
  if (
    hasPair('strong_acid', 'weak_base') ||
    hasPair('weak_acid', 'strong_base') ||
    hasPair('weak_acid', 'weak_base') ||
    hasPair('weak_acid', 'oxidizer')
  ) {
    return {
      isCompatible: false,
      dangerLevel: 'เฝ้าระวัง',
      hazardTitle: '⚠️ ปฏิกิริยาสะเทินเกิดความร้อนหรือแรงดันก๊าซ (Neutralization & Gas Effervescence)',
      reactionType: 'Acid-Base Neutralization / Effervescence',
      hazardDescription: `เกิดปฏิกิริยาสะเทินระหว่างกรดและเบสทำให้เกิดความร้อน และหากเป็นเกลือคาร์บอเนต/ไบคาร์บอเนตจะเกิดฟองก๊าซคาร์บอนไดออกไซด์ (CO₂) ฟู่ล้นภาชนะหรือสร้างแรงดันในขวดปิด ห้ามวางเก็บในชั้นเดียวกัน`,
      generatedHazards: ['ความร้อนจากปฏิกิริยาสะเทิน', 'แรงดันก๊าซ CO₂ ในภาชนะปิดหรือการฟู่ล้น'],
      ppeRequirements: ['แว่นตานิรภัย', 'ถุงมือ Nitrile', 'เสื้อกาวน์ปฏิบัติการ'],
      emergencyAction: 'ใช้ภาชนะปากกว้างเพื่อป้องกันการฟู่ล้น ห้ามปิดฝาสนิทขณะยังเกิดฟองก๊าซ และแยกชั้นจัดเก็บระหว่างกรดกับเบส'
    };
  }

  // 9. สารเป็นกลาง / เกลือเสถียร / น้ำกลั่น
  if (g1 === 'salt_neutral' || g2 === 'salt_neutral') {
    return {
      isCompatible: true,
      dangerLevel: 'ปลอดภัย',
      hazardTitle: '✅ สารมีความเข้ากันได้ในสภาวะปกติ (Compatible)',
      reactionType: 'No Hazardous Reaction / Safe Dissolution',
      hazardDescription: `สารเคมีทั้ง 2 ชนิดมีความเสถียรและไม่เกิดปฏิกิริยาเคมีอันตรายต่อกันในอุณหภูมิห้อง สามารถละลายผสมหรือจัดเก็บบริเวณใกล้เคียงกันได้ตามมาตรฐานห้องปฏิบัติการ`,
      generatedHazards: ['ไม่มีปฏิกิริยาความร้อนหรือก๊าซพิษ'],
      ppeRequirements: ['แว่นตานิรภัยพื้นฐาน', 'ถุงมือยางห้องแล็บ', 'เสื้อกาวน์'],
      emergencyAction: 'ปฏิบัติงานตามระเบียบความปลอดภัยห้องปฏิบัติการทั่วไป'
    };
  }

  // Default Case (เช่น ตัวทำละลายอินทรีย์ด้วยกันเอง)
  return {
    isCompatible: true,
    dangerLevel: 'ปลอดภัย',
    hazardTitle: '✅ เข้ากันได้ภายใต้สภาวะควบคุมมาตรฐาน (Low-Risk Interaction)',
    reactionType: 'Miscible / Low-Reactivity Pair',
    hazardDescription: `ไม่พบปฏิกิริยารุนแรงเฉียบพลันระหว่าง ${chem1.name_th} และ ${chem2.name_th} แต่หากเป็นสารไวไฟหรือมีไอระเหยควรปฏิบัติงานในตู้ดูดควันและห่างจากแหล่งความร้อนเสมอ`,
    generatedHazards: ['ระวังคุณสมบัติเฉพาะตัวของสารแต่ละชนิด (เช่น ไอระเหยหรือความไวไฟ)'],
    ppeRequirements: ['แว่นตานิรภัย', 'ถุงมือ Nitrile', 'เสื้อกาวน์แล็บ'],
    emergencyAction: 'ปฏิบัติงานในพื้นที่ระบายอากาศดีหรือตู้ดูดควันตามข้อกำหนด SDS ของสารแต่ละตัว'
  };
}

// -------------------------------------------------------------
// Storage Incompatibility & Cabinet Checker Engine
// -------------------------------------------------------------

export interface StorageConflict {
  hasConflict: boolean;
  cabinetName: string;
  conflictingChemicals: { chemA: ChemicalItem; chemB: ChemicalItem; reason: string }[];
}

export function checkCabinetSafety(chemicals: ChemicalItem[]): StorageConflict[] {
  // จัดกลุ่มสารตามตู้จัดเก็บ
  const cabinets: { [key: string]: ChemicalItem[] } = {};
  chemicals.forEach(c => {
    const loc = c.storage_location || 'ไม่ระบุตำแหน่ง';
    if (!cabinets[loc]) cabinets[loc] = [];
    cabinets[loc].push(c);
  });

  const report: StorageConflict[] = [];

  for (const [cabinetName, items] of Object.entries(cabinets)) {
    const conflicts: { chemA: ChemicalItem; chemB: ChemicalItem; reason: string }[] = [];

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const evalRes = evaluateChemicalCompatibility(items[i], items[j]);
        if (!evalRes.isCompatible) {
          conflicts.push({
            chemA: items[i],
            chemB: items[j],
            reason: evalRes.hazardTitle
          });
        }
      }
    }

    if (conflicts.length > 0) {
      report.push({
        hasConflict: true,
        cabinetName,
        conflictingChemicals: conflicts
      });
    }
  }

  return report;
}
