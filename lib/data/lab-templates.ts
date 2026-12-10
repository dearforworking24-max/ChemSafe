import { ChemicalItem, getEffectiveMinQuantity } from '../chemical-engine';
import { LabTemplate } from './types';
import { BIG_CHEMICAL_CATALOG } from './seed-chemicals';

export const LAB_TEMPLATES: LabTemplate[] = [
  {
    id: 'tpl-organic',
    code_prefix: 'LAB-ORG',
    badge: 'เคมีอินทรีย์',
    name_th: 'ห้องปฏิบัติการเคมีอินทรีย์',
    name_en: 'Organic Chemistry Laboratory',
    default_building: 'อาคารวิทยาศาสตร์ (Science Complex)',
    default_department: 'สาขาวิชาเคมี คณะวิทยาศาสตร์',
    description: 'เทมเพลตมาตรฐานสำหรับงานสังเคราะห์สารอินทรีย์ การสกัด ตัวทำละลายไวไฟ และกรด-เบสเข้มข้น พร้อมจัดแยกตู้เก็บสารตามหลัก GHS',
    color_theme: 'emerald',
    source_lab_id: 'lab-org-01',
  },
  {
    id: 'tpl-analytical',
    code_prefix: 'LAB-ANA',
    badge: 'เคมีวิเคราะห์',
    name_th: 'ห้องปฏิบัติการเคมีวิเคราะห์และเครื่องมือ',
    name_en: 'Analytical & Instrumental Chemistry Lab',
    default_building: 'อาคารวิทยาศาสตร์ (Science Complex)',
    default_department: 'สาขาวิชาเคมีวิเคราะห์',
    description: 'เทมเพลตสำหรับงานไทเทรต สารละลายมาตรฐาน อินดิเคเตอร์ โครมาโทกราฟี และการวิเคราะห์เชิงปริมาณ',
    color_theme: 'blue',
    source_lab_id: 'lab-ana-02',
  },
  {
    id: 'tpl-biochem',
    code_prefix: 'LAB-BIO',
    badge: 'ชีวเคมี & สุขภาพ',
    name_th: 'ห้องปฏิบัติการชีวเคมีและวิทยาศาสตร์สุขภาพ',
    name_en: 'Biochemistry & Life Sciences Lab',
    default_building: 'อาคารวิทยาศาสตร์สุขภาพ',
    default_department: 'สาขาชีวเคมี / เทคนิคการแพทย์ / เภสัชศาสตร์',
    description: 'เทมเพลตสำหรับงานทดสอบชีวโมเลกุล เอนไซม์ สารบัฟเฟอร์ สารคงสภาพเนื้อเยื่อ และพิษวิทยา',
    color_theme: 'purple',
    source_lab_id: 'lab-bio-03',
  },
  {
    id: 'tpl-physical',
    code_prefix: 'LAB-PHY',
    badge: 'เคมีฟิสิกส์ & วัสดุ',
    name_th: 'ห้องปฏิบัติการเคมีฟิสิกส์และวัสดุศาสตร์',
    name_en: 'Physical Chemistry & Materials Lab',
    default_building: 'อาคารวิศวกรรมและเทคโนโลยี',
    default_department: 'สาขาเคมีฟิสิกส์และวัสดุศาสตร์',
    description: 'เทมเพลตสำหรับงานเคมีไฟฟ้า อุณหพลศาสตร์ เกลือโลหะ โลหะไวต่อน้ำ และพอลิเมอร์',
    color_theme: 'amber',
    source_lab_id: 'lab-phy-04',
  },
  {
    id: 'tpl-general',
    code_prefix: 'LAB-GEN',
    badge: 'เคมีพื้นฐาน',
    name_th: 'ห้องปฏิบัติการเคมีพื้นฐานทั่วไป',
    name_en: 'General Chemistry Teaching Lab',
    default_building: 'อาคารปฏิบัติการรวม',
    default_department: 'คณะวิทยาศาสตร์พื้นฐาน',
    description: 'ชุดสารเคมีพื้นฐานที่พบบ่อยสำหรับการเรียนการสอนระดับปริญญาตรีและโรงเรียน (กรด-เบส เกลือ ตัวทำละลายพื้นฐาน อินดิเคเตอร์ และน้ำกลั่น)',
    color_theme: 'teal',
    cas_whitelist: [
      '7664-93-9', // Sulfuric Acid
      '7697-37-2', // Nitric Acid
      '64-19-7',   // Acetic Acid
      '64-17-5',   // Ethanol
      '67-64-1',   // Acetone
      '7758-99-8', // Copper(II) Sulfate
      '7647-14-5', // Sodium Chloride
      '547-58-0',  // Methyl Orange
      '7732-18-5', // Distilled Water
      '1310-73-2', // Sodium Hydroxide (if present)
      '7647-01-0', // Hydrochloric Acid (if present)
    ],
  },
  {
    id: 'tpl-blank',
    code_prefix: 'LAB-NEW',
    badge: 'กำหนดเอง',
    name_th: '',
    name_en: '',
    default_building: '',
    default_department: '',
    description: 'สร้างห้องปฏิบัติการเปล่าโดยไม่ดึงรายการสารเคมีตั้งต้น (เจ้าของแล็บเลือกเพิ่มสารเคมีเองภายหลัง)',
    color_theme: 'slate',
  },
];

export function getTemplateChemicals(templateId?: string): ChemicalItem[] {
  if (!templateId || templateId === 'tpl-blank') return [];
  const tpl = LAB_TEMPLATES.find(t => t.id === templateId);
  if (!tpl) return [];

  const seenCas = new Set<string>();
  const matched: ChemicalItem[] = [];

  for (const item of BIG_CHEMICAL_CATALOG) {
    const isMatch = tpl.source_lab_id
      ? item.lab_id === tpl.source_lab_id
      : Array.isArray(tpl.cas_whitelist) && tpl.cas_whitelist.includes(item.cas_number);

    if (!isMatch) continue;
    const key = item.cas_number || item.id;
    if (seenCas.has(key)) continue;
    seenCas.add(key);

    matched.push({
      id: item.id,
      name_th: item.name_th,
      name_en: item.name_en,
      formula: item.formula,
      cas_number: item.cas_number,
      risk_level: item.risk_level,
      reactive_group: item.reactive_group,
      quantity: 0,
      min_quantity: getEffectiveMinQuantity(item),
      unit: item.unit,
      storage_location: item.storage_location,
      shelf_code: item.shelf_code,
      description: item.description,
      molecular_weight: item.molecular_weight,
      density: item.density,
      flash_point: item.flash_point,
      ghs_pictograms: item.ghs_pictograms,
      nfpa: item.nfpa,
      ppe: item.ppe,
      first_aid: item.first_aid,
      storage_rules: item.storage_rules,
      disposal_instructions: item.disposal_instructions,
    });
  }

  return matched;
}

export function buildStarterChemicalsForLab(
  labId: string,
  templateId?: string,
  existingCasSet?: Set<string>
): (ChemicalItem & { lab_id: string; expire_date: string; lot_no: string })[] {
  const templates = getTemplateChemicals(templateId);
  const now = Date.now();

  return templates
    .filter(t => !existingCasSet || !existingCasSet.has(t.cas_number))
    .map((item, idx) => ({
      id: `chem-${now}-${String(idx + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 6)}`,
      lab_id: labId,
      name_th: item.name_th,
      name_en: item.name_en,
      formula: item.formula,
      cas_number: item.cas_number,
      risk_level: item.risk_level,
      reactive_group: item.reactive_group,
      quantity: 0,
      min_quantity: getEffectiveMinQuantity(item),
      unit: item.unit,
      storage_location: item.storage_location || 'ตู้จัดเก็บมาตรฐานตามหมวดหมู่ GHS',
      shelf_code: item.shelf_code || `SHELF-${String(idx + 1).padStart(2, '0')}`,
      description: item.description,
      molecular_weight: item.molecular_weight || '',
      density: item.density || '',
      flash_point: item.flash_point || '',
      expire_date: '',
      lot_no: '',
      ghs_pictograms: item.ghs_pictograms || [],
      nfpa: item.nfpa,
      ppe: item.ppe || [],
      first_aid: item.first_aid,
      storage_rules: item.storage_rules || '',
      disposal_instructions: item.disposal_instructions || '',
    }));
}
