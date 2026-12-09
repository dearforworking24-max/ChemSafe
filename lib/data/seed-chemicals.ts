import { ChemicalItem } from '../chemical-engine';

// SEED DATA 3: สารเคมีขนาดใหญ่ (50+ รายการสมจริง)
// -------------------------------------------------------------
export const BIG_CHEMICAL_CATALOG: (ChemicalItem & { lab_id: string; expire_date?: string; lot_no?: string })[] = [
  // --- Lab 1: เคมีอินทรีย์ (Organic Lab) ---
  {
    id: 'chem-org-001',
    lab_id: 'lab-org-01',
    name_th: 'กรดซัลฟิวริก 98% (Sulfuric Acid)',
    name_en: 'Sulfuric Acid 98%',
    formula: 'H₂SO₄',
    cas_number: '7664-93-9',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_acid',
    quantity: 2500,
    unit: 'ml',
    storage_location: 'ตู้เก็บกรดทนการกัดกร่อน (Acid Cabinet AC-01)',
    shelf_code: 'ACID-A1',
    description: 'กรดแก่ที่มีคุณสมบัติกัดกร่อนสูงและดึงน้ำได้ดีมาก ใช้ในปฏิกิริยา Esterification และ Sulfonation',
    molecular_weight: '98.08 g/mol',
    density: '1.84 g/cm³',
    expire_date: '2028-12-31',
    lot_no: 'LOT-2025-H2SO4-01',
    ghs_pictograms: ['corrosive', 'skull'],
    nfpa: { health: 3, flammability: 0, instability: 2, special: 'W' },
    ppe: ['แว่นตานิรภัยแบบครอบ (Goggles)', 'ถุงมือ Neoprene หนา', 'เสื้อกาวน์แล็บ', 'ทำในตู้ดูดควัน'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่อากาศบริสุทธิ์ ให้ออกซิเจน รีบส่งแพทย์',
      skin: 'ล้างด้วยน้ำสะอาดต่อเนื่องอย่างน้อย 20 นาที ถอดเสื้อผ้าออก',
      eyes: 'ล้างตาทันทีอย่างน้อย 15 นาที นำส่งจักษุแพทย์',
      ingestion: 'ห้ามทำให้อาเจียนเด็ดขาด บ้วนปากและรีบพบแพทย์'
    },
    storage_rules: 'จัดเก็บในตู้เก็บกรดเฉพาะทาง ห้ามวางใกล้สารไวไฟ ด่างแก่ และไซยาไนด์',
    disposal_instructions: 'เจือจางด้วยน้ำเย็นอย่างช้าๆ ปรับค่า pH ด้วยด่างอ่อนก่อนส่งบำบัด'
  },
  {
    id: 'chem-org-002',
    lab_id: 'lab-org-01',
    name_th: 'เอทานอล สัมบูรณ์ 99.9% (Absolute Ethanol)',
    name_en: 'Ethanol Absolute 99.9%',
    formula: 'C₂H₅OH',
    cas_number: '64-17-5',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 5000,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet F-01)',
    shelf_code: 'FLAM-F1',
    description: 'ตัวทำละลายอินทรีย์บริสุทธิ์สูง ปราศจากน้ำ ใช้สกัดสารและเป็นตัวทำละลายปฏิกิริยา',
    molecular_weight: '46.07 g/mol',
    density: '0.789 g/cm³',
    expire_date: '2029-06-30',
    lot_no: 'LOT-2025-ETOH-99',
    ghs_pictograms: ['flame', 'exclamation'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Nitrile', 'เสื้อกาวน์ผ้าฝ้าย'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างด้วยน้ำและสบู่',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำตามมากๆ'
    },
    storage_rules: 'เก็บในตู้เซฟตี้สารไวไฟ อุณหภูมิห้อง ไม่โดนแสงแดดและห่างจากประกายไฟ',
    disposal_instructions: 'รวบรวมในถังของเสียตัวทำละลายอินทรีย์ไม่ฮาโลเจน'
  },
  {
    id: 'chem-org-003',
    lab_id: 'lab-org-01',
    name_th: 'อะซิโตน เกรดบริสุทธิ์ (Acetone AR)',
    name_en: 'Acetone AR Grade',
    formula: 'CH₃COCH₃',
    cas_number: '67-64-1',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 4000,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet F-01)',
    shelf_code: 'FLAM-F2',
    description: 'ตัวทำละลายระเหยเร็วมาก นิยมใช้ล้างเครื่องแก้วและสกัดสารอินทรีย์',
    molecular_weight: '58.08 g/mol',
    density: '0.784 g/cm³',
    expire_date: '2028-10-15',
    lot_no: 'LOT-2025-ACT-02',
    ghs_pictograms: ['flame', 'exclamation'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Butyl Rubber', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่อากาศบริสุทธิ์',
      skin: 'ล้างน้ำสบู่',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำสะอาด'
    },
    storage_rules: 'เก็บในตู้เก็บสารไวไฟ ห่างจากตัวออกซิไดซ์แรง',
    disposal_instructions: 'ทิ้งลงถังตัวทำละลายอินทรีย์ไม่ฮาโลเจน'
  },
  {
    id: 'chem-org-004',
    lab_id: 'lab-org-01',
    name_th: 'ไดคลอโรมีเทน (Dichloromethane / DCM)',
    name_en: 'Dichloromethane (Methylene Chloride)',
    formula: 'CH₂Cl₂',
    cas_number: '75-09-2',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'organic_solvent',
    quantity: 3500,
    unit: 'ml',
    storage_location: 'ตู้เก็บตัวทำละลายมีฮาโลเจน (Halogenated Solvent Cabinet)',
    shelf_code: 'HALO-H1',
    description: 'ตัวทำละลายฮาโลเจนระเหยง่าย ไอระเหยกดระบบประสาทและอาจก่อมะเร็ง',
    molecular_weight: '84.93 g/mol',
    density: '1.33 g/cm³',
    expire_date: '2027-11-20',
    lot_no: 'LOT-2024-DCM-88',
    ghs_pictograms: ['health_hazard', 'exclamation'],
    nfpa: { health: 2, flammability: 1, instability: 0 },
    ppe: ['ถุงมือ PVA หรือ Silver Shield', 'แว่นตาเซฟตี้', 'ทำงานในตู้ดูดควันเท่านั้น'],
    first_aid: {
      inhalation: 'รีบนำส่งพื้นที่โล่ง ให้ออกซิเจนทันที',
      skin: 'ล้างด้วยน้ำสบู่และน้ำสะอาด 15 นาที',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'พบแพทย์ด่วน ห้ามทำให้อาเจียน'
    },
    storage_rules: 'เก็บในที่เย็น ระบายอากาศดี และแยกจากโลหะอัลคาไล',
    disposal_instructions: 'แยกทิ้งลงถังของเสียตัวทำละลายมีฮาโลเจน (Halogenated Waste) โดยเฉพาะ'
  },
  {
    id: 'chem-org-005',
    lab_id: 'lab-org-01',
    name_th: 'เฮกเซน เกรดโครมาโตกราฟี (n-Hexane)',
    name_en: 'n-Hexane HPLC Grade',
    formula: 'C₆H₁₄',
    cas_number: '110-54-3',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'flammable_liquid',
    quantity: 3000,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet F-01)',
    shelf_code: 'FLAM-F3',
    description: 'ตัวทำละลายไม่มีขั้วสำหรับคอลัมน์โครมาโตกราฟี เป็นพิษต่อระบบประสาทส่วนปลาย',
    molecular_weight: '86.18 g/mol',
    density: '0.655 g/cm³',
    expire_date: '2029-01-10',
    lot_no: 'LOT-2025-HEX-12',
    ghs_pictograms: ['flame', 'health_hazard', 'environment'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['ถุงมือ Nitrile', 'แว่นครอบตา', 'ตู้ดูดควัน'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด',
      ingestion: 'พบแพทย์ด่วน'
    },
    storage_rules: 'เก็บในตู้สารไวไฟ ห้ามมีประกายไฟ',
    disposal_instructions: 'ถังของเสียตัวทำละลายอินทรีย์ไม่ฮาโลเจน'
  },
  {
    id: 'chem-org-006',
    lab_id: 'lab-org-01',
    name_th: 'เตตระไฮโดรฟิวแรน (Tetrahydrofuran / THF)',
    name_en: 'Tetrahydrofuran (THF)',
    formula: 'C₄H₈O',
    cas_number: '109-99-9',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'flammable_liquid',
    quantity: 1500,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet F-01)',
    shelf_code: 'FLAM-F4',
    description: 'อีเทอร์วงแหวน สามารถสร้างสารประกอบเปอร์ออกไซด์ที่ระเบิดได้เมื่อสัมผัสอากาศนาน',
    molecular_weight: '72.11 g/mol',
    density: '0.889 g/cm³',
    expire_date: '2026-10-30',
    lot_no: 'LOT-2024-THF-05',
    ghs_pictograms: ['flame', 'health_hazard', 'exclamation'],
    nfpa: { health: 2, flammability: 3, instability: 1 },
    ppe: ['ถุงมือ Butyl Rubber', 'แว่นตานิรภัย', 'ตู้ดูดควัน'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่อากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด 15 นาที',
      eyes: 'ล้างตา 15 นาที',
      ingestion: 'พบแพทย์ทันที'
    },
    storage_rules: 'เก็บภายใต้ก๊าซไนโตรเจนหรือเติมสารกันเปอร์ออกไซด์ (BHT)',
    disposal_instructions: 'ทดสอบเปอร์ออกไซด์ก่อนส่งกำจัดของเสียสารไวไฟ'
  },
  {
    id: 'chem-org-007',
    lab_id: 'lab-org-01',
    name_th: 'กรดอะซิติกกลาเชียล 99.8% (Glacial Acetic Acid)',
    name_en: 'Glacial Acetic Acid 99.8%',
    formula: 'CH₃COOH',
    cas_number: '64-19-7',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'weak_acid',
    quantity: 2500,
    unit: 'ml',
    storage_location: 'ตู้เก็บกรดอินทรีย์ (Organic Acid Cabinet)',
    shelf_code: 'ACID-ORG-1',
    description: 'กรดอินทรีย์เข้มข้น แข็งตัวที่อุณหภูมิต่ำกว่า 16.6°C กัดกร่อนและไวไฟปานกลาง',
    molecular_weight: '60.05 g/mol',
    density: '1.05 g/cm³',
    expire_date: '2028-05-15',
    lot_no: 'LOT-2025-HOAC-01',
    ghs_pictograms: ['flame', 'corrosive'],
    nfpa: { health: 3, flammability: 2, instability: 0 },
    ppe: ['แว่นตานิรภัยครอบตา', 'ถุงมือ Butyl/Nitrile', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด 20 นาที',
      eyes: 'ล้างตาต่อเนื่อง 20 นาที',
      ingestion: 'บ้วนปาก ดื่มน้ำตาม รีบพบแพทย์'
    },
    storage_rules: 'เก็บในตู้ทนกรด ห่างจากสารออกซิไดซ์แรงและด่างแก่',
    disposal_instructions: 'เจือจางและสะเทินด้วยเบสอ่อนก่อนส่งบำบัด'
  },
  {
    id: 'chem-org-008',
    lab_id: 'lab-org-01',
    name_th: 'เอทิลอะซิเตต (Ethyl Acetate)',
    name_en: 'Ethyl Acetate AR Grade',
    formula: 'CH₃COOCH₂CH₃',
    cas_number: '141-78-6',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 4500,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารไวไฟทนไฟ (Flammable Safety Cabinet F-01)',
    shelf_code: 'FLAM-F5',
    description: 'เอสเทอร์กลิ่นหอมผลไม้ ตัวทำละลายยอดนิยมสำหรับ TLC และคอลัมน์',
    molecular_weight: '88.11 g/mol',
    density: '0.902 g/cm³',
    expire_date: '2029-08-10',
    lot_no: 'LOT-2025-EA-09',
    ghs_pictograms: ['flame', 'exclamation'],
    nfpa: { health: 1, flammability: 3, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Butyl Rubber', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำและสบู่',
      eyes: 'ล้างตาน้ำสะอาด',
      ingestion: 'ดื่มน้ำสะอาด'
    },
    storage_rules: 'เก็บในตู้สารไวไฟ ปิดฝาให้สนิท',
    disposal_instructions: 'ทิ้งลงถังตัวทำละลายอินทรีย์ไม่ฮาโลเจน'
  },

  // --- Lab 2: เคมีวิเคราะห์ (Analytical Lab) ---
  {
    id: 'chem-ana-001',
    lab_id: 'lab-ana-02',
    name_th: 'กรดไฮโดรคลอริก 37% (Hydrochloric Acid)',
    name_en: 'Hydrochloric Acid 37% AR',
    formula: 'HCl',
    cas_number: '7647-01-0',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_acid',
    quantity: 3000,
    unit: 'ml',
    storage_location: 'ตู้ดูดควันเก็บกรดระเหย (Fume Hood Cabinet A-01)',
    shelf_code: 'ACID-ANA-1',
    description: 'กรดแร่ไอระเหยเข้มข้น ใช้เป็นสารมาตรฐานใน Titration และปรับ pH',
    molecular_weight: '36.46 g/mol',
    density: '1.19 g/cm³',
    expire_date: '2028-11-30',
    lot_no: 'LOT-2025-HCL-37',
    ghs_pictograms: ['corrosive', 'skull', 'health_hazard'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'ACID' },
    ppe: ['แว่นครอบตานิรภัย', 'ถุงมือ Neoprene หนา', 'ตู้ดูดควัน'],
    first_aid: {
      inhalation: 'ย้ายสู่ที่อากาศบริสุทธิ์ ให้ออกซิเจน',
      skin: 'ล้างน้ำสะอาด 15 นาที',
      eyes: 'ล้างตา 15 นาที พบแพทย์ด่วน',
      ingestion: 'ห้ามทำให้อาเจียน พบแพทย์ด่วน'
    },
    storage_rules: 'เก็บในตู้ดูดควันหรือตู้ทนกรด ห้ามเก็บรวมกับด่างและสารฟอกขาว',
    disposal_instructions: 'สะเทินด้วยโซเดียมไบคาร์บอเนตก่อนทิ้ง'
  },
  {
    id: 'chem-ana-002',
    lab_id: 'lab-ana-02',
    name_th: 'โซเดียมไฮดรอกไซด์ เม็ด (Sodium Hydroxide Pellets)',
    name_en: 'Sodium Hydroxide Pellets AR',
    formula: 'NaOH',
    cas_number: '1310-73-2',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'strong_base',
    quantity: 2000,
    unit: 'g',
    storage_location: 'ตู้เก็บสารด่าง (Base Cabinet B-01)',
    shelf_code: 'BASE-ANA-1',
    description: 'ด่างแก่มาตรฐานสำหรับเตรียมสารละลายไตเตรท ดูดความชื้นและ CO2 ในอากาศได้ดี',
    molecular_weight: '39.997 g/mol',
    density: '2.13 g/cm³',
    expire_date: '2029-12-31',
    lot_no: 'LOT-2025-NAOH-P',
    ghs_pictograms: ['corrosive'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'COR' },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Nitrile', 'กระบังหน้าเมื่อเตรียมสารเข้มข้น'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาดไหลผ่าน 20 นาที',
      eyes: 'ล้างตาต่อเนื่อง 20 นาที พบจักษุแพทย์',
      ingestion: 'ห้ามทำให้อาเจียน ดื่มน้ำตาม รีบส่ง รพ.'
    },
    storage_rules: 'เก็บในภาชนะพลาสติกปิดแน่น ห้ามใส่ขวดแก้วจุกฝ้า และห้ามเก็บใกล้กรด',
    disposal_instructions: 'ปรับสภาพความเป็นกลางด้วยกรดเจือจางก่อนส่งกำจัด'
  },
  {
    id: 'chem-ana-003',
    lab_id: 'lab-ana-02',
    name_th: 'โพแทสเซียมไฮโดรเจนพทาเลต (KHP Standard)',
    name_en: 'Potassium Hydrogen Phthalate (Primary Standard)',
    formula: 'C₈H₅KO₄',
    cas_number: '877-24-7',
    risk_level: 'ความเสี่ยงต่ำ',
    reactive_group: 'salt_neutral',
    quantity: 1000,
    unit: 'g',
    storage_location: 'โถดูดความชื้นสารมาตรฐานปฐมภูมิ (Desiccator D-01)',
    shelf_code: 'STD-01',
    description: 'สารมาตรฐานปฐมภูมิความบริสุทธิ์สูง ใช้เทียบมาตรฐานสารละลายด่าง NaOH',
    molecular_weight: '204.22 g/mol',
    density: '1.64 g/cm³',
    expire_date: '2030-01-01',
    lot_no: 'LOT-2025-KHP-999',
    ghs_pictograms: [],
    nfpa: { health: 1, flammability: 0, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือยาง'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด',
      ingestion: 'ดื่มน้ำสะอาด'
    },
    storage_rules: 'เก็บในโถดูดความชื้น (Desiccator) เพื่อป้องกันความชื้น',
    disposal_instructions: 'ละลายน้ำเจือจางทิ้งลงระบบบำบัดได้'
  },
  {
    id: 'chem-ana-004',
    lab_id: 'lab-ana-02',
    name_th: 'ซิลเวอร์ไนเตรต (Silver Nitrate 99.8%)',
    name_en: 'Silver Nitrate AR Grade',
    formula: 'AgNO₃',
    cas_number: '7761-88-8',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'oxidizer',
    quantity: 500,
    unit: 'g',
    storage_location: 'ตู้ล็อกสารเคมีมีค่าและสารออกซิไดซ์ (Precious Chemicals Lockbox)',
    shelf_code: 'OX-PREC-1',
    description: 'สารออกซิไดซ์และสารทำปฏิกิริยากับคลอไรด์ เกิดคราบดำบนผิวหนังเมื่อโดนแสง',
    molecular_weight: '169.87 g/mol',
    density: '4.35 g/cm³',
    expire_date: '2028-04-30',
    lot_no: 'LOT-2024-AGNO3-01',
    ghs_pictograms: ['oxidizer', 'corrosive', 'environment'],
    nfpa: { health: 3, flammability: 0, instability: 0, special: 'OX' },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Nitrile สองชั้น', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาดทันที (ผิวอาจดำชั่วคราว)',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที พบแพทย์',
      ingestion: 'ดื่มน้ำเกลือเจือจางเพื่อตกตะกอน AgCl และรีบพบแพทย์'
    },
    storage_rules: 'เก็บในขวดสีชาทึบแสง ห่างจากสารอินทรีย์และตัวรีดิวซ์',
    disposal_instructions: 'ต้องตกตะกอนเป็น AgCl และส่งรีไซเคิลโลหะเงิน ห้ามเททิ้งลงท่อเด็ดขาด'
  },
  {
    id: 'chem-ana-005',
    lab_id: 'lab-ana-02',
    name_th: 'โพแทสเซียมเปอร์แมงกาเนต (Potassium Permanganate)',
    name_en: 'Potassium Permanganate AR',
    formula: 'KMnO₄',
    cas_number: '7722-64-7',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'oxidizer',
    quantity: 1500,
    unit: 'g',
    storage_location: 'ตู้เก็บสารออกซิไดซ์ (Oxidizer Cabinet OX-01)',
    shelf_code: 'OX-ANA-1',
    description: 'สารออกซิไดซ์แรง สีม่วงเข้ม ใช้ใน Redox Titration และเป็นสารควบคุมตามกฎหมาย',
    molecular_weight: '158.03 g/mol',
    density: '2.70 g/cm³',
    expire_date: '2029-03-20',
    lot_no: 'LOT-2025-KMNO4',
    ghs_pictograms: ['oxidizer', 'health_hazard', 'environment'],
    nfpa: { health: 2, flammability: 0, instability: 0, special: 'OX' },
    ppe: ['แว่นตานิรภัย', 'ถุงมือ Nitrile', 'หน้ากากกันฝุ่นสารเคมี'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสบู่และน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำสะอาดปริมาณมาก พบแพทย์'
    },
    storage_rules: 'ห้ามสัมผัสสารอินทรีย์ กลีเซอรอล กรดแก่ และสารไวไฟ',
    disposal_instructions: 'รีดิวซ์ด้วยโซเดียมไบซัลไฟต์ในสภาวะกรดก่อนส่งบำบัด'
  },
  {
    id: 'chem-ana-006',
    lab_id: 'lab-ana-02',
    name_th: 'ฟีนอล์ฟทาลีน สารละลาย 1% (Phenolphthalein Indicator)',
    name_en: 'Phenolphthalein Indicator 1%',
    formula: 'C₂₀H₁₄O₄',
    cas_number: '77-09-8',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'flammable_liquid',
    quantity: 1000,
    unit: 'ml',
    storage_location: 'ชั้นวางสารอินดิเคเตอร์ (Indicator Shelf IND-01)',
    shelf_code: 'IND-01',
    description: 'อินดิเคเตอร์เปลี่ยนสีช่วง pH 8.2 (ไม่มีสี) ถึง 10.0 (สีชมพูบานเย็น)',
    molecular_weight: '318.32 g/mol',
    density: '0.85 g/cm³',
    expire_date: '2029-11-15',
    lot_no: 'LOT-2025-PHP-IND',
    ghs_pictograms: ['flame', 'health_hazard'],
    nfpa: { health: 2, flammability: 3, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือยาง'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด',
      ingestion: 'ดื่มน้ำตาม'
    },
    storage_rules: 'เก็บในที่มืด อุณหภูมิห้อง ห่างจากประกายไฟ',
    disposal_instructions: 'ทิ้งลงถังของเสียตัวทำละลายอินทรีย์'
  },

  // --- Lab 3: ชีวเคมีและพิษวิทยา (Biochem Lab) ---
  {
    id: 'chem-bio-001',
    lab_id: 'lab-bio-03',
    name_th: 'โพแทสเซียมไซยาไนด์ 98% (Potassium Cyanide)',
    name_en: 'Potassium Cyanide Pure',
    formula: 'KCN',
    cas_number: '151-50-8',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'cyanide',
    quantity: 200,
    unit: 'g',
    storage_location: 'ตู้เซฟล็อกนิรภัยสารพิษร้ายแรง (Poison Safe Lockbox)',
    shelf_code: 'TOXIC-SAFE-1',
    description: 'สารยับยั้ง Cytochrome c oxidase ในระบบหายใจระดับเซลล์ มีพิษสังหารเฉียบพลัน',
    molecular_weight: '65.12 g/mol',
    density: '1.52 g/cm³',
    expire_date: '2027-09-30',
    lot_no: 'LOT-2024-KCN-POISON',
    ghs_pictograms: ['skull', 'health_hazard', 'environment'],
    nfpa: { health: 4, flammability: 0, instability: 0 },
    ppe: ['ชุดคลุม Hazmat Level A/B', 'ถุงมือ Butyl 2 ชั้น', 'หน้ากาก Full-face Respirator พร้อมตลับกรองไซยาไนด์'],
    first_aid: {
      inhalation: 'ผู้ช่วยต้องสวมชุดป้องกัน นำผู้ป่วยออกทันที ให้ออกซิเจน 100% พร้อมใช้ Antidote Kit',
      skin: 'ล้างน้ำปริมาณมากทันที ถอดเสื้อผ้าออก นำส่งแพทย์ด่วน',
      eyes: 'ล้างตา 15 นาที นำส่งแพทย์ด่วน',
      ingestion: 'ให้ดื่มชุดแก้พิษ Cyanide Antidote ภายใต้คำสั่งแพทย์ทันที'
    },
    storage_rules: 'ต้องล็อกกุญแจตลอดเวลา ห้ามวางใกล้กรดทุกชนิดแม้แต่ไอกรดเจือจาง',
    disposal_instructions: 'ออกซิไดซ์ด้วยโซเดียมไฮโปคลอไรต์ในสภาวะด่างเข้มข้นเป็นเวลา 24 ชม.'
  },
  {
    id: 'chem-bio-002',
    lab_id: 'lab-bio-03',
    name_th: 'โซเดียมโดเดซิลซัลเฟต (SDS / Sodium Lauryl Sulfate)',
    name_en: 'Sodium Dodecyl Sulfate (SDS) for Electrophoresis',
    formula: 'C₁₂H₂₅NaO₄S',
    cas_number: '151-21-3',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'salt_neutral',
    quantity: 1500,
    unit: 'g',
    storage_location: 'ชั้นวางสารชีวเคมี (Biochemical Reagents Shelf BIO-01)',
    shelf_code: 'BIO-01',
    description: 'ดีเทอร์เจนท์ประจุลบ ใช้แปลงสภาพโปรตีนในการทำ SDS-PAGE Electrophoresis',
    molecular_weight: '288.38 g/mol',
    density: '1.01 g/cm³',
    expire_date: '2030-05-20',
    lot_no: 'LOT-2025-SDS-BIO',
    ghs_pictograms: ['flame', 'exclamation', 'health_hazard'],
    nfpa: { health: 2, flammability: 2, instability: 0 },
    ppe: ['หน้ากาก N95 กันฝุ่นระคายเคือง', 'ถุงมือยาง', 'แว่นตานิรภัย'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำตามมากๆ'
    },
    storage_rules: 'เก็บในที่แห้ง ป้องกันการเกิดฝุ่นฟุ้งกระจาย',
    disposal_instructions: 'เจือจางทิ้งลงระบบบำบัดน้ำเสียชีวภาพได้'
  },
  {
    id: 'chem-bio-003',
    lab_id: 'lab-bio-03',
    name_th: 'ไฮโดรเจนเปอร์ออกไซด์ 30% (Hydrogen Peroxide 30%)',
    name_en: 'Hydrogen Peroxide 30% Extra Pure',
    formula: 'H₂O₂',
    cas_number: '7722-84-1',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'oxidizer',
    quantity: 1500,
    unit: 'ml',
    storage_location: 'ตู้เก็บสารออกซิไดซ์เฉพาะ (Oxidizer Cabinet OX-02)',
    shelf_code: 'OX-BIO-1',
    description: 'สารออกซิไดซ์เข้มข้น ใช้ทดสอบเอนไซม์ Catalase และฟอกสี',
    molecular_weight: '34.01 g/mol',
    density: '1.11 g/cm³',
    expire_date: '2027-03-31',
    lot_no: 'LOT-2025-H2O2-30',
    ghs_pictograms: ['oxidizer', 'corrosive', 'health_hazard'],
    nfpa: { health: 3, flammability: 0, instability: 1, special: 'OX' },
    ppe: ['แว่นตานิรภัย', 'ถุงมือไวนิล/พีวีซี', 'เสื้อกาวน์'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาดทันที',
      eyes: 'ล้างตาต่อเนื่อง 15 นาที พบแพทย์',
      ingestion: 'ดื่มน้ำสะอาด ห้ามทำให้อาเจียน'
    },
    storage_rules: 'เก็บในที่เย็น มืด และมีรูระบายแรงดัน (Vented Cap) ห้ามสัมผัสสารอินทรีย์',
    disposal_instructions: 'เจือจางด้วยน้ำปริมาณมาก ปล่อยให้สลายตัวเป็นน้ำและออกซิเจน'
  },
  {
    id: 'chem-bio-004',
    lab_id: 'lab-bio-03',
    name_th: 'ทริสเบส บัฟเฟอร์ (Tris Base Buffer)',
    name_en: 'Tris(hydroxymethyl)aminomethane',
    formula: 'C₄H₁₁NO₃',
    cas_number: '77-86-1',
    risk_level: 'ความเสี่ยงต่ำ',
    reactive_group: 'weak_base',
    quantity: 3000,
    unit: 'g',
    storage_location: 'ชั้นวางสารบัฟเฟอร์ชีวภาพ (Buffer Shelf BUF-01)',
    shelf_code: 'BUF-01',
    description: 'สารบัฟเฟอร์มาตรฐานทางชีวเคมีและอณูชีววิทยา (TAE, TBE, Tris-HCl Buffer)',
    molecular_weight: '121.14 g/mol',
    density: '1.35 g/cm³',
    expire_date: '2030-12-31',
    lot_no: 'LOT-2025-TRIS-01',
    ghs_pictograms: [],
    nfpa: { health: 1, flammability: 0, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือยาง'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด',
      ingestion: 'ดื่มน้ำสะอาด'
    },
    storage_rules: 'เก็บที่อุณหภูมิห้อง ปิดฝาให้สนิท',
    disposal_instructions: 'ละลายน้ำทิ้งลงระบบบำบัดได้'
  },

  // --- Lab 4: เคมีฟิสิกส์และวัสดุศาสตร์ (Physical Chemistry Lab) ---
  {
    id: 'chem-phy-001',
    lab_id: 'lab-phy-04',
    name_th: 'โซเดียม โลหะบริสุทธิ์ในน้ำมัน (Sodium Metal in Mineral Oil)',
    name_en: 'Sodium Metal Ingot in Kerosene',
    formula: 'Na',
    cas_number: '7440-23-5',
    risk_level: 'ความเสี่ยงสูง',
    reactive_group: 'water_reactive',
    quantity: 500,
    unit: 'g',
    storage_location: 'ตู้เก็บสารไวต่อน้ำและโลหะอัลคาไล (Water Reactive Cabinet W-01)',
    shelf_code: 'WATER-W1',
    description: 'โลหะอัลคาไลทำปฏิกิริยารุนแรงมากกับน้ำ เกิดก๊าซไฮโดรเจนติดไฟและระเบิดทันที',
    molecular_weight: '22.99 g/mol',
    density: '0.97 g/cm³',
    expire_date: '2030-01-01',
    lot_no: 'LOT-2024-NA-MET',
    ghs_pictograms: ['flame', 'corrosive'],
    nfpa: { health: 3, flammability: 3, instability: 2, special: 'W' },
    ppe: ['แว่นตานิรภัยครอบมิดชิด', 'ถุงมือกันความร้อนและสารเคมี', 'แหนบ/มีดตัดแห้งสนิท', 'ถังดับเพลิง Class D หรือทรายแห้ง'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ปัดเศษโลหะออกด้วยผ้าแห้งก่อน แล้วล้างด้วยน้ำปริมาณมากทันที',
      eyes: 'ล้างตาต่อเนื่อง 20 นาที รีบพบแพทย์',
      ingestion: 'พบแพทย์ฉุกเฉินทันที'
    },
    storage_rules: 'ต้องแช่จมมิดในน้ำมันพาราฟิน/น้ำมันก๊าด ห้ามสัมผัสน้ำหรือความชื้นเด็ดขาด',
    disposal_instructions: 'ทำลายด้วยแอลกอฮอล์แห้ง (Isopropanol) อย่างช้าๆ ภายใต้การควบคุมของผู้เชี่ยวชาญ'
  },
  {
    id: 'chem-phy-002',
    lab_id: 'lab-phy-04',
    name_th: 'คอปเปอร์(II) ซัลเฟต เพนตะไฮเดรต (Copper(II) Sulfate)',
    name_en: 'Copper(II) Sulfate Pentahydrate',
    formula: 'CuSO₄·5H₂O',
    cas_number: '7758-99-8',
    risk_level: 'ความเสี่ยงปานกลาง',
    reactive_group: 'salt_neutral',
    quantity: 3500,
    unit: 'g',
    storage_location: 'ชั้นวางสารเกลืออนินทรีย์ (Inorganic Salts Shelf S-01)',
    shelf_code: 'SALT-01',
    description: 'ผลึกสีฟ้าสดใส ใช้ในการศึกษาสภาพนำไฟฟ้าและเคมีไฟฟ้า (Electrochemistry)',
    molecular_weight: '249.68 g/mol',
    density: '2.28 g/cm³',
    expire_date: '2030-06-30',
    lot_no: 'LOT-2025-CUSO4-BLUE',
    ghs_pictograms: ['exclamation', 'health_hazard', 'environment'],
    nfpa: { health: 2, flammability: 0, instability: 0 },
    ppe: ['แว่นตานิรภัย', 'ถุงมือยาง'],
    first_aid: {
      inhalation: 'รับอากาศบริสุทธิ์',
      skin: 'ล้างน้ำสะอาด',
      eyes: 'ล้างตาน้ำสะอาด 15 นาที',
      ingestion: 'ดื่มน้ำหรือนมตามมากๆ รีบพบแพทย์'
    },
    storage_rules: 'เก็บในภาชนะทึบแสงและแห้ง',
    disposal_instructions: 'ตกตะกอนเป็น Copper Hydroxide ก่อนส่งกำจัดของเสียโลหะหนัก'
  }
,
  // --- Additional Laboratory Chemicals (Expansion for 50+ Full Inventory) ---
  {
    "id": "chem-org-016",
    "lab_id": "lab-org-01",
    "name_th": "กรดไนตริกเข้มข้น 68% (Nitric Acid)",
    "name_en": "Nitric Acid 68% AR Grade",
    "formula": "HNO₃",
    "cas_number": "7697-37-2",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "oxidizer",
    "quantity": 2500,
    "unit": "ml",
    "storage_location": "ตู้เก็บกรดออกซิไดซ์แยกเฉพาะ (Nitric Acid Compartment AC-03)",
    "shelf_code": "ACID-HNO3",
    "description": "กรดแร่แก่ที่มีสมบัติเป็นสารออกซิไดซ์รุนแรง ทำปฏิกิริยาไวระเบิดกับแอลกอฮอล์และตัวทำละลายอินทรีย์ ใช้ในปฏิกิริยา Nitration",
    "molecular_weight": "63.01 g/mol",
    "density": "1.41 g/cm³",
    "expire_date": "2028-09-30",
    "lot_no": "LOT-2025-HNO3-68",
    "ghs_pictograms": [
      "oxidizer",
      "corrosive",
      "skull"
    ],
    "nfpa": {
      "health": 4,
      "flammability": 0,
      "instability": 1,
      "special": "OX"
    },
    "ppe": [
      "กระบังหน้าป้องกันสารเคมี (Face Shield)",
      "แว่นครอบตานิรภัย",
      "ถุงมือ Neoprene/Butyl หนา",
      "ทำในตู้ดูดควันเท่านั้น"
    ],
    "first_aid": {
      "inhalation": "ย้ายสู่ที่อากาศบริสุทธิ์ทันที ให้ออกซิเจน และรีบส่งแพทย์ (ระวังปอดบวมน้ำล่าช้าจากไอ NOx)",
      "skin": "ล้างด้วยน้ำสะอาดไหลผ่านอย่างน้อย 20 นาที ถอดเสื้อผ้าที่เปื้อนออกและพบแพทย์",
      "eyes": "ล้างตาต่อเนื่องอย่างน้อย 20 นาที นำส่งจักษุแพทย์ด่วน",
      "ingestion": "ห้ามทำให้อาเจียนเด็ดขาด บ้วนปากด้วยน้ำสะอาดและนำส่งโรงพยาบาลทันที"
    },
    "storage_rules": "เก็บในช่องแยกเฉพาะของตู้กรด ห้ามวางใกล้เอทานอล อะซิโตน ตัวทำละลายอินทรีย์ ด่าง และไซยาไนด์เด็ดขาด",
    "disposal_instructions": "เจือจางในน้ำเย็นอย่างระมัดระวังและสะเทินด้วยโซเดียมคาร์บอเนตภายใต้ตู้ดูดควันก่อนส่งบำบัด"
  },
  {
    "id": "chem-org-009",
    "lab_id": "lab-org-01",
    "name_th": "ฟีนอล ผลึกบริสุทธิ์ 99% (Phenol Crystals)",
    "name_en": "Phenol Crystals 99%",
    "formula": "C₆H₅OH",
    "cas_number": "108-95-2",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "weak_acid",
    "quantity": 1000,
    "unit": "g",
    "storage_location": "ตู้เก็บสารพิษและสารกัดกร่อน (Toxic Cabinet T-01)",
    "shelf_code": "TOX-P1",
    "description": "ผลึกสีขาวเปลี่ยนเป็นชมพูเมื่อโดนแสง ดูดซึมผ่านผิวหนังได้อย่างรวดเร็วและทำลายระบบประสาท",
    "molecular_weight": "94.11 g/mol",
    "density": "1.07 g/cm³",
    "expire_date": "2027-11-15",
    "lot_no": "LOT-2024-PHENOL-99",
    "ghs_pictograms": [
      "skull",
      "corrosive",
      "health_hazard"
    ],
    "nfpa": {
      "health": 4,
      "flammability": 2,
      "instability": 0
    },
    "ppe": [
      "ถุงมือ Neoprene สองชั้น",
      "แว่นครอบตาและกระบังหน้า",
      "เสื้อกาวน์กันสารเคมี"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์ทันที ให้ออกซิเจน รีบพบแพทย์",
      "skin": "เช็ดด้วย Polyethylene Glycol (PEG 300/400) ทันที ล้างน้ำสะอาด 20 นาที",
      "eyes": "ล้างตาต่อเนื่อง 20 นาที นำส่งจักษุแพทย์",
      "ingestion": "ห้ามทำให้อาเจียน ดื่มน้ำมากๆ นำส่งโรงพยาบาลด่วนที่สุด"
    },
    "storage_rules": "เก็บในตู้เก็บสารพิษล็อกกุญแจ ทึบแสง และอุณหภูมิไม่เกิน 25°C",
    "disposal_instructions": "แยกทิ้งในถังของเสียฟีนอลโดยเฉพาะ ห้ามรวมกับขยะทั่วไป"
  },
  {
    "id": "chem-org-010",
    "lab_id": "lab-org-01",
    "name_th": "ไดเมทิลซัลฟอกไซด์ (DMSO)",
    "name_en": "Dimethyl Sulfoxide (DMSO) AR Grade",
    "formula": "C₂H₆OS",
    "cas_number": "67-68-5",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "organic_solvent",
    "quantity": 2000,
    "unit": "ml",
    "storage_location": "ตู้เก็บสารอินทรีย์ทั่วไป (General Shelf G-02)",
    "shelf_code": "GEN-D1",
    "description": "ตัวทำละลายมีขั้วยิ่งยวด (Aprotic Polar Solvent) ละลายสารได้กว้างขวาง สามารถซึมผ่านผิวหนังได้เร็ว",
    "molecular_weight": "78.13 g/mol",
    "density": "1.10 g/cm³",
    "expire_date": "2028-09-30",
    "lot_no": "LOT-2025-DMSO-01",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 1,
      "flammability": 1,
      "instability": 0
    },
    "ppe": [
      "ถุงมือ Nitrile หนา",
      "แว่นตานิรภัย"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างด้วยน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำสะอาด"
    },
    "storage_rules": "เก็บที่อุณหภูมิห้อง ไม่ชื้น แข็งตัวที่ 18.5°C",
    "disposal_instructions": "รวบรวมส่งบำบัดของเสียอินทรีย์"
  },
  {
    "id": "chem-org-011",
    "lab_id": "lab-org-01",
    "name_th": "ไดเมทิลฟอร์มาไมด์ (DMF)",
    "name_en": "N,N-Dimethylformamide (DMF)",
    "formula": "C₃H₇NO",
    "cas_number": "68-12-2",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "organic_solvent",
    "quantity": 2500,
    "unit": "ml",
    "storage_location": "ตู้เก็บสารพิษและตัวทำละลาย (Toxic Cabinet T-02)",
    "shelf_code": "TOX-DMF",
    "description": "ตัวทำละลายที่ใช้ในปฏิกิริยาสังเคราะห์เพปไทด์ เป็นสารก่อมะเร็งและเป็นพิษต่อระบบสืบพันธุ์",
    "molecular_weight": "73.09 g/mol",
    "density": "0.944 g/cm³",
    "expire_date": "2028-03-31",
    "lot_no": "LOT-2025-DMF-03",
    "ghs_pictograms": [
      "flame",
      "health_hazard",
      "exclamation"
    ],
    "nfpa": {
      "health": 2,
      "flammability": 2,
      "instability": 0
    },
    "ppe": [
      "ถุงมือ Butyl Rubber",
      "แว่นตานิรภัย",
      "ตู้ดูดควัน"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์ รีบพบแพทย์",
      "skin": "ล้างน้ำสะอาด 15 นาที",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "พบแพทย์ด่วน"
    },
    "storage_rules": "เก็บในตู้มีพัดลมระบายอากาศ ห่างจากเปลวไฟ",
    "disposal_instructions": "ถังของเสียตัวทำละลายอินทรีย์มีไนโตรเจน"
  },
  {
    "id": "chem-org-012",
    "lab_id": "lab-org-01",
    "name_th": "ไตรเอทิลเอมีน (Triethylamine / TEA)",
    "name_en": "Triethylamine (TEA) 99%",
    "formula": "C₆H₁₅N",
    "cas_number": "121-44-8",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "strong_base",
    "quantity": 1500,
    "unit": "ml",
    "storage_location": "ตู้เก็บสารเบสและสารไวไฟ (Base Cabinet B-01)",
    "shelf_code": "BASE-TEA",
    "description": "เบสอินทรีย์กลิ่นคาวปลาคล้ายแอมโมเนีย ไวไฟสูงมากและไอระเหยระคายเคืองตาอย่างรุนแรง",
    "molecular_weight": "101.19 g/mol",
    "density": "0.726 g/cm³",
    "expire_date": "2027-12-31",
    "lot_no": "LOT-2024-TEA-12",
    "ghs_pictograms": [
      "flame",
      "corrosive",
      "skull"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 3,
      "instability": 0
    },
    "ppe": [
      "ถุงมือ Neoprene",
      "แว่นครอบตา",
      "หน้ากากกรองไอระเหยอินทรีย์"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์ ให้ออกซิเจน รีบพบแพทย์",
      "skin": "ล้างด้วยน้ำไหลผ่าน 20 นาที",
      "eyes": "ล้างตาต่อเนื่อง 20 นาที",
      "ingestion": "ห้ามทำให้อาเจียน บ้วนปากและนำส่งโรงพยาบาล"
    },
    "storage_rules": "เก็บแยกจากกรดทุกชนิดและสารออกซิไดซ์",
    "disposal_instructions": "สะเทินด้วยกรดเจือจางก่อนส่งกำจัดของเสียสารอินทรีย์"
  },
  {
    "id": "chem-ana-015",
    "lab_id": "lab-ana-02",
    "name_th": "กรดฟอสฟอริก 85% (Phosphoric Acid)",
    "name_en": "Phosphoric Acid 85% AR Grade",
    "formula": "H₃PO₄",
    "cas_number": "7664-38-2",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "weak_acid",
    "quantity": 2500,
    "unit": "ml",
    "storage_location": "ตู้เก็บกรดทนการกัดกร่อน (Acid Cabinet AC-02)",
    "shelf_code": "ACID-P1",
    "description": "ของเหลวข้นหนืดไม่มีสี กัดกร่อนโลหะ ใช้ปรับสภาพ pH ในการวิเคราะห์ HPLC และเตรียมบัฟเฟอร์",
    "molecular_weight": "98.00 g/mol",
    "density": "1.685 g/cm³",
    "expire_date": "2029-10-31",
    "lot_no": "LOT-2025-H3PO4-85",
    "ghs_pictograms": [
      "corrosive"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นครอบตานิรภัย",
      "ถุงมือ Nitrile หนา",
      "เสื้อกาวน์"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด 15 นาที",
      "eyes": "ล้างตาน้ำสะอาด 15 นาที",
      "ingestion": "บ้วนปาก ดื่มน้ำตาม รีบพบแพทย์"
    },
    "storage_rules": "เก็บในตู้ทนกรด ห้ามวางร่วมกับเบสแก่และไซยาไนด์",
    "disposal_instructions": "สะเทินด้วยโซเดียมคาร์บอเนตก่อนทิ้งบำบัด"
  },
  {
    "id": "chem-ana-007",
    "lab_id": "lab-ana-02",
    "name_th": "โพแทสเซียมไฮดรอกไซด์ เกล็ด (Potassium Hydroxide)",
    "name_en": "Potassium Hydroxide Pellets 85%",
    "formula": "KOH",
    "cas_number": "1310-58-3",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "strong_base",
    "quantity": 2000,
    "unit": "g",
    "storage_location": "ตู้เก็บสารด่างแก่ทนการกัดกร่อน (Base Cabinet BC-01)",
    "shelf_code": "BASE-K1",
    "description": "ด่างแก่สีขาว ดูดความชื้นและ CO2 ในอากาศได้ดีมาก คายความร้อนสูงเมื่อละลายน้ำ",
    "molecular_weight": "56.11 g/mol",
    "density": "2.04 g/cm³",
    "expire_date": "2029-05-15",
    "lot_no": "LOT-2025-KOH-PEL",
    "ghs_pictograms": [
      "corrosive",
      "skull"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 0,
      "instability": 1
    },
    "ppe": [
      "แว่นครอบตากันสารเคมี",
      "ถุงมือ Nitrile หนา",
      "เสื้อกาวน์"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด 20 นาที",
      "eyes": "ล้างตาทันที 20 นาที พบจักษุแพทย์",
      "ingestion": "ห้ามทำให้อาเจียน ดื่มน้ำมากๆ นำส่งโรงพยาบาล"
    },
    "storage_rules": "ปิดฝาให้สนิท เก็บในที่แห้ง ห้ามวางร่วมกับกรดแก่",
    "disposal_instructions": "ละลายน้ำช้าๆ สะเทินด้วยกรดเจือจางก่อนส่งบำบัด"
  },
  {
    "id": "chem-ana-008",
    "lab_id": "lab-ana-02",
    "name_th": "แคลเซียมคลอไรด์ แอนไฮดรัส (Calcium Chloride)",
    "name_en": "Calcium Chloride Anhydrous",
    "formula": "CaCl₂",
    "cas_number": "10043-52-4",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 5000,
    "unit": "g",
    "storage_location": "ชั้นวางสารดูดความชื้น (Desiccant Shelf D-01)",
    "shelf_code": "DES-01",
    "description": "สารดูดความชื้นประสิทธิภาพสูง ใช้ในโถดูดความชื้น (Desiccator) และการสกัดสาร",
    "molecular_weight": "110.98 g/mol",
    "density": "2.15 g/cm³",
    "expire_date": "2031-12-31",
    "lot_no": "LOT-2025-CACL2-ANH",
    "ghs_pictograms": [
      "exclamation"
    ],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 1
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "ปิดฝาให้สนิท ป้องกันความชื้น",
    "disposal_instructions": "เจือจางทิ้งลงระบบบำบัดน้ำเสียเคมี"
  },
  {
    "id": "chem-ana-009",
    "lab_id": "lab-ana-02",
    "name_th": "น้ำกลั่นบริสุทธิ์ (Distilled / Deionized Water)",
    "name_en": "Deionized Distilled Water (Type II)",
    "formula": "H₂O",
    "cas_number": "7732-18-5",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 10000,
    "unit": "ml",
    "storage_location": "ชั้นวางตัวทำละลายพื้นฐาน (General Reagent Shelf G-01)",
    "shelf_code": "GEN-H2O",
    "description": "น้ำปราศจากไอออนความบริสุทธิ์สูงสำหรับเตรียมสารละลายมาตรฐาน ล้างเครื่องแก้ว และเจือจางสารเคมี",
    "molecular_weight": "18.015 g/mol",
    "density": "1.00 g/cm³",
    "expire_date": "2030-12-31",
    "lot_no": "LOT-2026-DIW-01",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 0,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "เสื้อกาวน์ปฏิบัติการพื้นฐาน"
    ],
    "first_aid": {
      "inhalation": "ไม่มีอันตราย",
      "skin": "ไม่มีอันตราย",
      "eyes": "ไม่มีอันตราย",
      "ingestion": "ปลอดภัย"
    },
    "storage_rules": "เก็บในภาชนะพลาสติกหรือแก้วสะอาดที่ปิดสนิทเพื่อป้องกันการปนเปื้อนไอออน ห้ามวางติดกับโลหะโซเดียม",
    "disposal_instructions": "สามารถเททิ้งลงท่อระบายน้ำปกติได้หากไม่มีสารเคมีอื่นปนเปื้อน"
  },
  {
    "id": "chem-ana-010",
    "lab_id": "lab-ana-02",
    "name_th": "เมทิลออเรนจ์ อินดิเคเตอร์ (Methyl Orange)",
    "name_en": "Methyl Orange Indicator Solution 0.1%",
    "formula": "C₁₄H₁₄N₃NaO₃S",
    "cas_number": "547-58-0",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 500,
    "unit": "ml",
    "storage_location": "ชั้นวางอินดิเคเตอร์วิเคราะห์ (Indicator Shelf IND-01)",
    "shelf_code": "IND-M1",
    "description": "อินดิเคเตอร์สำหรับไทเทรตกรดแก่กับเบสอ่อน เปลี่ยนจากสีแดงเป็นสีส้ม-เหลืองที่ pH 3.1 - 4.4",
    "molecular_weight": "327.33 g/mol",
    "density": "1.00 g/cm³",
    "expire_date": "2029-06-30",
    "lot_no": "LOT-2025-MO-01",
    "ghs_pictograms": [
      "exclamation"
    ],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บที่อุณหภูมิห้อง ไม่โดนแสงแดดจัด",
    "disposal_instructions": "ทิ้งลงระบบบำบัดน้ำเสียเคมีเจือจาง"
  },
  {
    "id": "chem-bio-006",
    "lab_id": "lab-bio-03",
    "name_th": "ฟอร์มาลดีไฮด์ 37% (Formaldehyde Solution / Formalin)",
    "name_en": "Formaldehyde Solution 37% (Formalin)",
    "formula": "CH₂O",
    "cas_number": "50-00-0",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "organic_solvent",
    "quantity": 2500,
    "unit": "ml",
    "storage_location": "ตู้เก็บสารก่อมะเร็งและสารพิษ (Carcinogen Safety Cabinet C-01)",
    "shelf_code": "CARC-F1",
    "description": "สารคงสภาพเนื้อเยื่อ (Tissue Fixative) กลิ่นฉุนรุนแรง ก่อมะเร็งในมนุษย์และทำให้แพ้ง่าย",
    "molecular_weight": "30.03 g/mol",
    "density": "1.08 g/cm³",
    "expire_date": "2027-08-31",
    "lot_no": "LOT-2024-FORM-37",
    "ghs_pictograms": [
      "skull",
      "corrosive",
      "health_hazard"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 2,
      "instability": 0
    },
    "ppe": [
      "หน้ากากกรองไอระเหยฟอร์มาลดีไฮด์",
      "ถุงมือ Nitrile หนาสองชั้น",
      "กระบังหน้า",
      "ตู้ดูดควัน"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์ทันที รีบส่งแพทย์",
      "skin": "ล้างน้ำสะอาดต่อเนื่อง 20 นาที",
      "eyes": "ล้างตา 20 นาที พบจักษุแพทย์ทันที",
      "ingestion": "ห้ามทำให้อาเจียน ดื่มน้ำมากๆ นำส่งโรงพยาบาลด่วน"
    },
    "storage_rules": "เก็บที่ 15-25°C ห้ามแช่เย็นเพราะจะเกิดตะกอน Paraformaldehyde",
    "disposal_instructions": "แยกทิ้งถังของเสียฟอร์มาลินโดยเฉพาะเพื่อเผาทำลาย"
  },
  {
    "id": "chem-bio-007",
    "lab_id": "lab-ana-02",
    "name_th": "โซเดียมคลอไรด์ บริสุทธิ์ (Sodium Chloride / เกลือแกง)",
    "name_en": "Sodium Chloride AR Grade",
    "formula": "NaCl",
    "cas_number": "7647-14-5",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 5000,
    "unit": "g",
    "storage_location": "ชั้นวางสารเกลือมาตรฐาน (General Reagent Shelf G-01)",
    "shelf_code": "SALT-NACL",
    "description": "เกลือไอออนิกความบริสุทธิ์สูง มีความเสถียรสูง ใช้เตรียมน้ำเกลือสรีรวิทยา (0.9% Normal Saline) และบัฟเฟอร์ PBS",
    "molecular_weight": "58.44 g/mol",
    "density": "2.16 g/cm³",
    "expire_date": "2032-12-31",
    "lot_no": "LOT-2025-NACL-AR",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 0,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัยพื้นฐาน",
      "ถุงมือยางทั่วไป"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์หากสูดฝุ่นผง",
      "skin": "ล้างด้วยน้ำสะอาด",
      "eyes": "ล้างตาด้วยน้ำสะอาดหากผงเข้าตา",
      "ingestion": "ดื่มน้ำสะอาดตาม"
    },
    "storage_rules": "เก็บในภาชนะปิดสนิทในที่แห้งเพื่อป้องกันการจับตัวเป็นก้อนจากความชื้น",
    "disposal_instructions": "สามารถละลายน้ำเจือจางทิ้งลงระบบบำบัดน้ำเสียทั่วไปได้"
  },
  {
    "id": "chem-bio-008",
    "lab_id": "lab-bio-03",
    "name_th": "โซเดียมซัลไฟด์ โนนะไฮเดรต (Sodium Sulfide)",
    "name_en": "Sodium Sulfide Nonahydrate",
    "formula": "Na₂S·9H₂O",
    "cas_number": "1313-84-4",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "sulfide",
    "quantity": 500,
    "unit": "g",
    "storage_location": "ตู้ล็อกสารพิษแยกห่างจากกรด (Toxic Lockbox T-03)",
    "shelf_code": "TOX-SULF",
    "description": "เกลือซัลไฟด์มีฤทธิ์กัดกร่อนรุนแรง เมื่อสัมผัสกรดจะปลดปล่อยก๊าซพิษไฮโดรเจนซัลไฟด์ (H2S) กลิ่นไข่เน่าที่เป็นอันตรายถึงชีวิต",
    "molecular_weight": "240.18 g/mol",
    "density": "1.43 g/cm³",
    "expire_date": "2028-06-30",
    "lot_no": "LOT-2025-NA2S-09",
    "ghs_pictograms": [
      "corrosive",
      "skull",
      "environment"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 1,
      "instability": 1
    },
    "ppe": [
      "แว่นครอบตานิรภัย",
      "ถุงมือ Neoprene หนา",
      "หน้ากากกรองก๊าซพิษ H2S",
      "ทำในตู้ดูดควันเท่านั้น"
    ],
    "first_aid": {
      "inhalation": "รีบย้ายสู่ที่อากาศบริสุทธิ์ทันที ให้ออกซิเจน และนำส่งแพทย์ฉุกเฉิน",
      "skin": "ล้างด้วยน้ำสะอาดปริมาณมากอย่างน้อย 20 นาที ถอดเสื้อผ้าที่เปื้อนออก",
      "eyes": "ล้างตาต่อเนื่องอย่างน้อย 20 นาที พบจักษุแพทย์ด่วน",
      "ingestion": "ห้ามทำให้อาเจียน บ้วนปากและนำส่งโรงพยาบาลทันที"
    },
    "storage_rules": "เก็บในตู้สารพิษที่แห้งและเย็น ห้ามจัดเก็บใกล้กรดทุกชนิดหรือสารออกซิไดซ์โดยเด็ดขาด",
    "disposal_instructions": "ออกซิไดซ์ในสภาวะด่างภายใต้ตู้ดูดควันโดยผู้เชี่ยวชาญก่อนส่งกำจัดของเสียอันตราย"
  },
  {
    "id": "chem-bio-009",
    "lab_id": "lab-bio-03",
    "name_th": "ยูเรีย เกรดชีวเคมี (Urea AR Grade)",
    "name_en": "Urea AR Grade 99.5%",
    "formula": "CH₄N₂O",
    "cas_number": "57-13-6",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 4000,
    "unit": "g",
    "storage_location": "ชั้นวางสารชีวเคมีผง (Biochemical Reagents Shelf B-02)",
    "shelf_code": "BIO-U1",
    "description": "สารทำลายโครงสร้างโปรตีน (Protein Denaturant) สำหรับงาน 2D Electrophoresis",
    "molecular_weight": "60.06 g/mol",
    "density": "1.32 g/cm³",
    "expire_date": "2030-10-31",
    "lot_no": "LOT-2025-UREA-AR",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บในที่แห้ง ปิดฝาให้สนิท",
    "disposal_instructions": "ทิ้งลงระบบบำบัดของเสียชีวเคมี"
  },
  {
    "id": "chem-bio-010",
    "lab_id": "lab-bio-03",
    "name_th": "บอไวน์ซีรัมอัลบูมิน (Bovine Serum Albumin / BSA)",
    "name_en": "Bovine Serum Albumin (BSA) Fraction V",
    "formula": "Protein Complex",
    "cas_number": "9048-46-8",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 250,
    "unit": "g",
    "storage_location": "ตู้เย็นเก็บสารชีวภาพ 4°C (Bio Refrigerator R-01)",
    "shelf_code": "REF-B1",
    "description": "โปรตีนมาตรฐานสำหรับหาความเข้มข้นโปรตีน (Bradford Assay) และการบล็อกเยื่อ Western Blot",
    "molecular_weight": "~66.5 kDa",
    "density": "1.0 g/cm³",
    "expire_date": "2027-04-30",
    "lot_no": "LOT-2025-BSA-FRACV",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 0,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "ถุงมือยาง",
      "เสื้อกาวน์"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บที่อุณหภูมิ 2-8°C ในตู้เย็น ห้ามแช่แข็งซ้ำซาก",
    "disposal_instructions": "ขยะชีวภาพทั่วไป"
  },
  {
    "id": "chem-phy-003",
    "lab_id": "lab-phy-04",
    "name_th": "แถบแมกนีเซียมบริสุทธิ์ (Magnesium Ribbon)",
    "name_en": "Magnesium Ribbon 99.5%",
    "formula": "Mg",
    "cas_number": "7439-95-4",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "water_reactive",
    "quantity": 500,
    "unit": "g",
    "storage_location": "ตู้เก็บสารทำปฏิกิริยากับน้ำ (Water Reactive Cabinet W-01)",
    "shelf_code": "WTR-MG1",
    "description": "โลหะริบบิ้นสีเงิน ติดไฟให้แสงสีขาวสว่างจ้ามาก ปล่อยไฮโดรเจนเมื่อสัมผัสกรดหรือน้ำร้อน",
    "molecular_weight": "24.31 g/mol",
    "density": "1.74 g/cm³",
    "expire_date": "2032-12-31",
    "lot_no": "LOT-2025-MG-RIB",
    "ghs_pictograms": [
      "flame"
    ],
    "nfpa": {
      "health": 0,
      "flammability": 3,
      "instability": 1,
      "special": "W"
    },
    "ppe": [
      "แว่นตัดแสง UV",
      "ถุงมือหนังกันความร้อน",
      "คีมคีบโลหะ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "พบจักษุแพทย์หากโดนแสงจ้าหรือสะเก็ด",
      "ingestion": "ดื่มน้ำตาม รีบพบแพทย์"
    },
    "storage_rules": "เก็บในภาชนะกันความชื้น ห้ามใช้น้ำดับเพลิงเด็ดขาด (ต้องใช้ทรายแห้งหรือ Class D extinguisher)",
    "disposal_instructions": "ทำปฏิกิริยากับกรดเจือจางอย่างช้าๆ ภายใต้การดูแล"
  },
  {
    "id": "chem-phy-004",
    "lab_id": "lab-phy-04",
    "name_th": "ผงสังกะสีบริสุทธิ์ (Zinc Dust / Powder)",
    "name_en": "Zinc Powder AR Grade 99%",
    "formula": "Zn",
    "cas_number": "7440-66-6",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "water_reactive",
    "quantity": 1500,
    "unit": "g",
    "storage_location": "ตู้เก็บโลหะว่องไวต่อปฏิกิริยา (Reactive Metal Cabinet)",
    "shelf_code": "MET-ZN1",
    "description": "ผงโลหะสีเทา ทำปฏิกิริยากับกรดและเบสปล่อยก๊าซไฮโดรเจนที่ติดไฟได้ง่าย เป็นพิษต่อสิ่งแวดล้อมทางน้ำ",
    "molecular_weight": "65.38 g/mol",
    "density": "7.14 g/cm³",
    "expire_date": "2030-06-30",
    "lot_no": "LOT-2025-ZN-DUST",
    "ghs_pictograms": [
      "flame",
      "environment"
    ],
    "nfpa": {
      "health": 1,
      "flammability": 2,
      "instability": 1,
      "special": "W"
    },
    "ppe": [
      "หน้ากาก N95",
      "แว่นตานิรภัย",
      "ถุงมือ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำและสบู่",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม พบแพทย์"
    },
    "storage_rules": "เก็บในที่แห้ง ปราศจากความชื้นและประกายไฟ",
    "disposal_instructions": "รวบรวมส่งกำจัดของเสียโลหะหนัก"
  },
  {
    "id": "chem-phy-005",
    "lab_id": "lab-phy-04",
    "name_th": "เหล็ก(III) คลอไรด์ แอนไฮดรัส (Iron(III) Chloride)",
    "name_en": "Iron(III) Chloride Anhydrous (Ferric Chloride)",
    "formula": "FeCl₃",
    "cas_number": "7705-08-0",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "weak_acid",
    "quantity": 2000,
    "unit": "g",
    "storage_location": "ตู้เก็บสารกัดกร่อนและสารออกซิไดซ์ (Corrosive Shelf C-02)",
    "shelf_code": "CORR-FE1",
    "description": "ผงสีดำ-น้ำตาลเข้ม ดูดความชื้นสูงมาก คายความร้อนสูงเมื่อละลายน้ำและเกิดไอกรดเกลือ",
    "molecular_weight": "162.20 g/mol",
    "density": "2.90 g/cm³",
    "expire_date": "2028-11-30",
    "lot_no": "LOT-2025-FECL3-01",
    "ghs_pictograms": [
      "corrosive",
      "exclamation"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 0,
      "instability": 1
    },
    "ppe": [
      "แว่นครอบตากันสารเคมี",
      "ถุงมือ Nitrile",
      "หน้ากากกรองฝุ่น"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด 15 นาที",
      "eyes": "ล้างตาต่อเนื่อง 15 นาที พบแพทย์",
      "ingestion": "บ้วนปาก ดื่มน้ำตาม รีบพบแพทย์"
    },
    "storage_rules": "ปิดฝาให้สนิท เก็บในที่แห้งและเย็น ห้ามโดนความชื้น",
    "disposal_instructions": "ตกตะกอนด้วยด่างก่อนกรองแยกตะกอนโลหะหนัก"
  }
,
  // --- Additional Laboratory Chemicals Batch 2 (Complete 50+ Catalog) ---
  {
    "id": "chem-org-013",
    "lab_id": "lab-org-01",
    "name_th": "เบนซาลดีไฮด์ 99% (Benzaldehyde)",
    "name_en": "Benzaldehyde AR Grade",
    "formula": "C₇H₆O",
    "cas_number": "100-52-7",
    "risk_level": "ความเสี่ยงปานกลาง",
    "reactive_group": "organic_solvent",
    "quantity": 1000,
    "unit": "ml",
    "storage_location": "ตู้เก็บสารอินทรีย์ทั่วไป (General Shelf G-02)",
    "shelf_code": "GEN-BZ1",
    "description": "แอลดีไฮด์กลิ่นหอมอัลมอนด์ ทำปฏิกิริยา Cannizzaro และ Aldol condensation",
    "molecular_weight": "106.12 g/mol",
    "density": "1.04 g/cm³",
    "expire_date": "2028-04-30",
    "lot_no": "LOT-2025-BZALD-01",
    "ghs_pictograms": [
      "exclamation"
    ],
    "nfpa": {
      "health": 2,
      "flammability": 2,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือ Nitrile"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บในภาชนะทึบแสง ปิดสนิท ป้องกันการเกิดปฏิกิริยา Auto-oxidation เป็นกรดเบนโซอิก",
    "disposal_instructions": "ทิ้งลงถังของเสียตัวทำละลายอินทรีย์ไม่ฮาโลเจน"
  },
  {
    "id": "chem-org-014",
    "lab_id": "lab-org-01",
    "name_th": "กรดเบนโซอิก ผลึกขาว (Benzoic Acid)",
    "name_en": "Benzoic Acid AR Grade",
    "formula": "C₇H₆O₂",
    "cas_number": "65-85-0",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "weak_acid",
    "quantity": 1500,
    "unit": "g",
    "storage_location": "ชั้นวางสารอินทรีย์ผง (Organic Powder Shelf)",
    "shelf_code": "ORG-BZA",
    "description": "ผลึกสีขาวรูปเข็ม ใช้ในงานสังเคราะห์และเป็นสารมาตรฐานสำหรับวัดค่าความร้อน (Bomb Calorimetry)",
    "molecular_weight": "122.12 g/mol",
    "density": "1.27 g/cm³",
    "expire_date": "2030-12-31",
    "lot_no": "LOT-2025-BZA-99",
    "ghs_pictograms": [
      "health_hazard",
      "corrosive"
    ],
    "nfpa": {
      "health": 2,
      "flammability": 1,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสบู่",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บที่อุณหภูมิห้อง ไม่ชื้น",
    "disposal_instructions": "สะเทินด้วยด่างอ่อนก่อนส่งบำบัด"
  },
  {
    "id": "chem-org-015",
    "lab_id": "lab-org-01",
    "name_th": "แนฟทาลีน เกรดบริสุทธิ์ (Naphthalene)",
    "name_en": "Naphthalene Scintillation Grade",
    "formula": "C₁₀H₈",
    "cas_number": "91-20-3",
    "risk_level": "ความเสี่ยงปานกลาง",
    "reactive_group": "flammable_solid",
    "quantity": 1000,
    "unit": "g",
    "storage_location": "ตู้เก็บสารอะโรมาติกไฮโดรคาร์บอน",
    "shelf_code": "AROM-N1",
    "description": "ผลึกสีขาวระเหิดได้ง่าย กลิ่นเฉพาะตัว ใช้ศึกษาจุดหลอมเหลวและปฏิกิริยาการแทนที่ด้วยอิเล็กโทรไฟล์",
    "molecular_weight": "128.17 g/mol",
    "density": "1.14 g/cm³",
    "expire_date": "2029-07-31",
    "lot_no": "LOT-2025-NAPH-02",
    "ghs_pictograms": [
      "flame",
      "health_hazard",
      "environment"
    ],
    "nfpa": {
      "health": 2,
      "flammability": 2,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือ Nitrile",
      "ทำในตู้ดูดควัน"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสบู่",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "พบแพทย์"
    },
    "storage_rules": "เก็บในภาชนะปิดแน่น ไม่ร้อน",
    "disposal_instructions": "เผาทำลายในเตาเผาของเสียเคมี"
  },
  {
    "id": "chem-ana-011",
    "lab_id": "lab-ana-02",
    "name_th": "โซเดียมไฮโดรเจนคาร์บอเนต (Sodium Bicarbonate)",
    "name_en": "Sodium Hydrogen Carbonate AR (Baking Soda)",
    "formula": "NaHCO₃",
    "cas_number": "144-55-8",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "weak_base",
    "quantity": 5000,
    "unit": "g",
    "storage_location": "ชั้นวางสารเกลือและสารสะเทินกรด",
    "shelf_code": "NEUT-01",
    "description": "ผงสีขาว ใช้สะเทินกรดฉุกเฉินในห้องปฏิบัติการและเตรียมสารละลายบัฟเฟอร์",
    "molecular_weight": "84.01 g/mol",
    "density": "2.20 g/cm³",
    "expire_date": "2031-12-31",
    "lot_no": "LOT-2025-NAHCO3",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 0,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บในที่แห้ง ปิดฝาแน่น",
    "disposal_instructions": "เจือจางทิ้งลงท่อน้ำทิ้งได้"
  },
  {
    "id": "chem-ana-012",
    "lab_id": "lab-ana-02",
    "name_th": "โซเดียมคาร์บอเนต แอนไฮดรัส (Sodium Carbonate)",
    "name_en": "Sodium Carbonate Anhydrous AR Grade",
    "formula": "Na₂CO₃",
    "cas_number": "497-19-8",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "weak_base",
    "quantity": 3000,
    "unit": "g",
    "storage_location": "ชั้นวางสารมาตรฐานปฐมภูมิ (Primary Standard Shelf)",
    "shelf_code": "STD-01",
    "description": "สารมาตรฐานปฐมภูมิ (Primary Standard) สำหรับหาความเข้มข้นที่แน่นอนของสารละลายกรด",
    "molecular_weight": "105.99 g/mol",
    "density": "2.54 g/cm³",
    "expire_date": "2030-10-31",
    "lot_no": "LOT-2025-NA2CO3",
    "ghs_pictograms": [
      "exclamation"
    ],
    "nfpa": {
      "health": 2,
      "flammability": 0,
      "instability": 1
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "อบแห้งที่ 250°C ก่อนใช้งาน เก็บในโถดูดความชื้น",
    "disposal_instructions": "เจือจางสะเทินก่อนทิ้ง"
  },
  {
    "id": "chem-ana-013",
    "lab_id": "lab-ana-02",
    "name_th": "แบเรียมคลอไรด์ ไดไฮเดรต (Barium Chloride)",
    "name_en": "Barium Chloride Dihydrate AR Grade",
    "formula": "BaCl₂·2H₂O",
    "cas_number": "10361-37-2",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "salt_neutral",
    "quantity": 1000,
    "unit": "g",
    "storage_location": "ตู้เก็บสารพิษโลหะหนัก (Heavy Metal Shelf HM-01)",
    "shelf_code": "TOX-BA1",
    "description": "เกลือแบเรียมละลายน้ำได้ดี ใช้ทดสอบไอออนซัลเฟต (เกิดตะกอนขาว BaSO4)",
    "molecular_weight": "244.26 g/mol",
    "density": "3.86 g/cm³",
    "expire_date": "2029-12-31",
    "lot_no": "LOT-2025-BACL2",
    "ghs_pictograms": [
      "skull",
      "exclamation"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "หน้ากาก N95",
      "แว่นตานิรภัย",
      "ถุงมือ Nitrile"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสะอาด",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ให้ดื่มสารละลายโซเดียมซัลเฟต ด่วนที่สุด พบแพทย์"
    },
    "storage_rules": "เก็บในตู้สารพิษล็อกกุญแจ",
    "disposal_instructions": "ตกตะกอนด้วยซัลเฟตเพื่อเป็น BaSO4 ที่ไม่ละลายน้ำก่อนส่งกำจัด"
  },
  {
    "id": "chem-ana-014",
    "lab_id": "lab-ana-02",
    "name_th": "เลด(II) ไนเตรต (Lead(II) Nitrate)",
    "name_en": "Lead(II) Nitrate AR Grade",
    "formula": "Pb(NO₃)₂",
    "cas_number": "10099-74-8",
    "risk_level": "ความเสี่ยงสูง",
    "reactive_group": "oxidizer",
    "quantity": 500,
    "unit": "g",
    "storage_location": "ตู้เก็บสารพิษโลหะหนักและสารออกซิไดซ์",
    "shelf_code": "TOX-PB1",
    "description": "เกลือตะกั่วละลายน้ำ เป็นพิษสะสมต่อระบบประสาท ก่อมะเร็งและเป็นอันตรายต่อทารกในครรภ์",
    "molecular_weight": "331.20 g/mol",
    "density": "4.53 g/cm³",
    "expire_date": "2028-12-31",
    "lot_no": "LOT-2024-PBNO3",
    "ghs_pictograms": [
      "oxidizer",
      "skull",
      "health_hazard",
      "environment"
    ],
    "nfpa": {
      "health": 3,
      "flammability": 0,
      "instability": 1,
      "special": "OX"
    },
    "ppe": [
      "หน้ากาก N95",
      "แว่นครอบตา",
      "ถุงมือยางสองชั้น"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์ รีบพบแพทย์",
      "skin": "ล้างน้ำสะอาด 20 นาที",
      "eyes": "ล้างตา 20 นาที",
      "ingestion": "พบแพทย์ด่วนที่สุด"
    },
    "storage_rules": "เก็บในตู้สารพิษ แยกจากสารไวไฟและสารอินทรีย์",
    "disposal_instructions": "แยกทิ้งถังของเสียโลหะหนักตะกั่วโดยเฉพาะ ห้ามปนเปื้อนแหล่งน้ำ"
  },
  {
    "id": "chem-bio-011",
    "lab_id": "lab-bio-03",
    "name_th": "ดี-กลูโคส แอนไฮดรัส (D-Glucose)",
    "name_en": "D-(+)-Glucose Anhydrous AR Grade",
    "formula": "C₆H₁₂O₆",
    "cas_number": "50-99-7",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 3000,
    "unit": "g",
    "storage_location": "ชั้นวางสารชีวเคมีและอาหารเพาะเลี้ยง",
    "shelf_code": "BIO-G1",
    "description": "น้ำตาลโมเลกุลเดี่ยว ใช้เตรียมอาหารเพาะเลี้ยงเซลล์จุลินทรีย์และการทดลองเมแทบอลิซึม",
    "molecular_weight": "180.16 g/mol",
    "density": "1.54 g/cm³",
    "expire_date": "2030-05-31",
    "lot_no": "LOT-2025-GLU-01",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 0,
      "flammability": 1,
      "instability": 0
    },
    "ppe": [
      "ถุงมือยาง",
      "เสื้อกาวน์"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำ",
      "eyes": "ล้างตา",
      "ingestion": "ปลอดภัย"
    },
    "storage_rules": "เก็บในที่แห้ง ปิดฝาแน่น ป้องกันมดและแมลง",
    "disposal_instructions": "ทิ้งลงระบบของเสียทั่วไปได้"
  },
  {
    "id": "chem-bio-012",
    "lab_id": "lab-bio-03",
    "name_th": "คูแมสซีบริลเลียนท์บลู G-250 (Coomassie Blue)",
    "name_en": "Coomassie Brilliant Blue G-250",
    "formula": "C₄₇H₄₈N₃NaO₇S₂",
    "cas_number": "6104-58-1",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 100,
    "unit": "g",
    "storage_location": "ตู้เก็บสีย้อมชีวภาพ (Biological Stains Cabinet)",
    "shelf_code": "STAIN-C1",
    "description": "สีย้อมโปรตีนสำหรับเตรียมสารละลาย Bradford Reagent และย้อมโปรตีนบนเจลโพลีอะคริลาไมด์",
    "molecular_weight": "854.02 g/mol",
    "density": "1.2 g/cm³",
    "expire_date": "2029-12-31",
    "lot_no": "LOT-2025-CBB-G250",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือ Nitrile เพื่อป้องกันสีติดมือ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำสบู่",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บในขวดสีชา อุณหภูมิห้อง ไม่ชื้น",
    "disposal_instructions": "ทิ้งลงระบบบำบัดของเสียสีย้อมเคมี"
  },
  {
    "id": "chem-phy-006",
    "lab_id": "lab-phy-04",
    "name_th": "โพแทสเซียมคลอไรด์ 99.5% (Potassium Chloride)",
    "name_en": "Potassium Chloride AR Grade (KCl)",
    "formula": "KCl",
    "cas_number": "7447-40-7",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 3000,
    "unit": "g",
    "storage_location": "ชั้นวางสารเคมีฟิสิกส์ (Physical Chemistry Shelf PC-01)",
    "shelf_code": "SALT-KCL",
    "description": "เกลือมาตรฐานสำหรับเตรียมสารละลายเก็บรักษาหัววัด pH Electrode (3M KCl) และวัดสภาพนำไฟฟ้า",
    "molecular_weight": "74.55 g/mol",
    "density": "1.98 g/cm³",
    "expire_date": "2032-12-31",
    "lot_no": "LOT-2025-KCL-AR",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำ",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บในภาชนะปิดสนิท ไม่ชื้น",
    "disposal_instructions": "เจือจางทิ้งลงระบบน้ำเสียได้"
  },
  {
    "id": "chem-phy-007",
    "lab_id": "lab-phy-04",
    "name_th": "ซิลิกาเจล สารดูดความชื้นมีอินดิเคเตอร์ (Silica Gel Blue)",
    "name_en": "Silica Gel with Indicator (Self-Indicating)",
    "formula": "SiO₂·xH₂O",
    "cas_number": "112926-00-8",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 5000,
    "unit": "g",
    "storage_location": "ชั้นวางสารดูดความชื้นอุปกรณ์ (Desiccant Storage)",
    "shelf_code": "SIL-01",
    "description": "เม็ดดูดความชื้นสำหรับเครื่องมือวัด สเปกโทรโฟโตมิเตอร์ และโถดูดความชื้น เปลี่ยนจากสีน้ำเงินเป็นสีชมพูเมื่อชื้น",
    "molecular_weight": "60.08 g/mol",
    "density": "0.70 g/cm³",
    "expire_date": "2035-12-31",
    "lot_no": "LOT-2025-SILICA-BLUE",
    "ghs_pictograms": [
      "health_hazard"
    ],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "หน้ากาก N95 กันฝุ่น",
      "ถุงมือ"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำ",
      "eyes": "ล้างตา",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "ปิดฝาให้แน่น สามารถนำไปอบไล่ความชื้นที่ 120°C เพื่อนำกลับมาใช้ใหม่ได้",
    "disposal_instructions": "ขยะเคมีทั่วไป"
  },
  {
    "id": "chem-phy-008",
    "lab_id": "lab-phy-04",
    "name_th": "โซเดียมไทโอซัลเฟต เพนตะไฮเดรต (Sodium Thiosulfate)",
    "name_en": "Sodium Thiosulfate Pentahydrate",
    "formula": "Na₂S₂O₃·5H₂O",
    "cas_number": "10102-17-7",
    "risk_level": "ความเสี่ยงต่ำ",
    "reactive_group": "salt_neutral",
    "quantity": 2500,
    "unit": "g",
    "storage_location": "ชั้นวางสารลดปฏิกิริยา (Reducing Agent Shelf)",
    "shelf_code": "RED-THIO",
    "description": "สารมาตรฐานสำหรับไทเทรตไอโอดีน (Iodometry) และกำจัดคลอรีนอิสระในน้ำ",
    "molecular_weight": "248.18 g/mol",
    "density": "1.73 g/cm³",
    "expire_date": "2031-06-30",
    "lot_no": "LOT-2025-THIO-01",
    "ghs_pictograms": [],
    "nfpa": {
      "health": 1,
      "flammability": 0,
      "instability": 0
    },
    "ppe": [
      "แว่นตานิรภัย",
      "ถุงมือยาง"
    ],
    "first_aid": {
      "inhalation": "รับอากาศบริสุทธิ์",
      "skin": "ล้างน้ำ",
      "eyes": "ล้างตา 15 นาที",
      "ingestion": "ดื่มน้ำตาม"
    },
    "storage_rules": "เก็บที่อุณหภูมิห้อง ไม่ชื้น",
    "disposal_instructions": "เจือจางทิ้งลงระบบบำบัดน้ำเสีย"
  }
];
