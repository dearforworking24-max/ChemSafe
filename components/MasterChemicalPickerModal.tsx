"use client";

import { useState, useEffect } from 'react';
import { 
  X, Search, Sparkles, Check, ArrowLeft, Save, 
  Loader2, CheckCircle2, Beaker, ShieldAlert, AlertTriangle, 
  MapPin, Calendar, Hash, Package, Droplets, Info, Filter
} from 'lucide-react';
import { hybridDB } from '@/lib/supabase';
import { ChemicalItem, getEffectiveMinQuantity } from '@/lib/chemical-engine';

interface MasterChemicalPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeLabId: string;
  activeLabName: string;
  existingChemicals: any[];
  onChemicalAdded: () => Promise<void>;
}

export default function MasterChemicalPickerModal({
  isOpen,
  onClose,
  activeLabId,
  activeLabName,
  existingChemicals,
  onChemicalAdded
}: MasterChemicalPickerModalProps) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRisk, setSelectedRisk] = useState('all');
  const [selectedGroup, setSelectedGroup] = useState('all');

  // Stage: 'browse' = pick from catalog, 'configure' = set quantity & location
  const [stage, setStage] = useState<'browse' | 'configure'>('browse');
  const [selectedTemplate, setSelectedTemplate] = useState<any | null>(null);

  // Lab-specific form fields
  const [quantity, setQuantity] = useState<number | ''>(1000);
  const [minQuantity, setMinQuantity] = useState<number | ''>(500);
  const [unit, setUnit] = useState<string>('ml');
  const [storageLocation, setStorageLocation] = useState<string>('');
  const [shelfCode, setShelfCode] = useState<string>('');
  const [expireDate, setExpireDate] = useState<string>('2029-12-31');
  const [lotNo, setLotNo] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadTemplates();
      setStage('browse');
      setSelectedTemplate(null);
      setSaveSuccess(false);
    }
  }, [isOpen]);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const items = await hybridDB.getMasterChemicalTemplates();
      setTemplates(items);
    } catch (e) {
      console.error('Failed to load master templates:', e);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  // Filter templates
  const filteredTemplates = templates.filter(item => {
    const q = searchQuery.toLowerCase().trim();
    const matchSearch = !q || (
      item.name_th?.toLowerCase().includes(q) ||
      item.name_en?.toLowerCase().includes(q) ||
      item.formula?.toLowerCase().includes(q) ||
      item.cas_number?.toLowerCase().includes(q)
    );

    const matchRisk = selectedRisk === 'all' || item.risk_level === selectedRisk;
    const matchGroup = selectedGroup === 'all' || item.reactive_group === selectedGroup;

    return matchSearch && matchRisk && matchGroup;
  });

  const handleSelectTemplate = (template: any) => {
    setSelectedTemplate(template);
    setQuantity(template.quantity || 1000);
    setMinQuantity(getEffectiveMinQuantity(template));
    setUnit(template.unit || 'ml');
    setStorageLocation(template.storage_location || 'ตู้จัดเก็บสารเคมีประจำแล็บ');
    setShelfCode(template.shelf_code || 'SHELF-01');
    setExpireDate(template.expire_date || '2029-12-31');
    setLotNo(`LOT-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    setStage('configure');
  };

  const handleSaveToLab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate) return;

    setIsSaving(true);
    try {
      await hybridDB.addChemical({
        ...selectedTemplate,
        lab_id: activeLabId,
        quantity: Number(quantity) || 0,
        min_quantity: Number(minQuantity) || 100,
        unit,
        storage_location: storageLocation,
        shelf_code: shelfCode,
        expire_date: expireDate,
        lot_no: lotNo
      });

      setSaveSuccess(true);
      await onChemicalAdded();

      setTimeout(() => {
        setIsSaving(false);
        setSaveSuccess(false);
        onClose();
      }, 900);
    } catch (err: any) {
      alert(err.message || 'บันทึกสารเคมีไม่สำเร็จ');
      setIsSaving(false);
    }
  };

  // Check if chemical already in lab
  const getExistingInLab = (cas?: string, formula?: string) => {
    if (!existingChemicals || existingChemicals.length === 0) return null;
    return existingChemicals.find(c => 
      (cas && c.cas_number === cas) || 
      (formula && c.formula === formula)
    );
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-3 md:p-6 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0c0f17] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-slate-800 dark:text-slate-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-[#101420]/80">
          <div className="flex items-center gap-3">
            {stage === 'configure' ? (
              <button
                type="button"
                onClick={() => setStage('browse')}
                className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="ย้อนกลับไปค้นหาแคตตาล็อก"
              >
                <ArrowLeft size={18} />
              </button>
            ) : (
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-600/20">
                <Sparkles size={20} className="text-amber-300" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
                  {stage === 'browse' ? '🌟 แคตตาล็อกสารเคมีแม่แบบ (Master Catalog)' : '📦 กำหนดสต็อกและตำแหน่งจัดเก็บในแล็บ'}
                </h2>
                <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-300 dark:border-emerald-800">
                  ห้องแล็บ: {activeLabName}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {stage === 'browse' 
                  ? 'เลือกสารเคมีมาตรฐานที่มีสูตร, CAS, GHS และ NFPA ครบถ้วน เพื่อนำเข้าห้องแล็บของคุณ' 
                  : 'ระบุจำนวนคงเหลือและสถานที่จัดเก็บสารเคมีเฉพาะห้องแล็บนี้'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* STAGE 1: BROWSE & PICK */}
        {stage === 'browse' && (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search & Filter Bar */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c0f17] flex flex-wrap gap-3 items-center justify-between">
              <div className="relative flex-1 min-w-[240px]">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อสารเคมี (ไทย/อังกฤษ), สูตรเคมี (เช่น H2SO4), หรือ CAS No..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:border-emerald-500 text-slate-900 dark:text-white"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedRisk}
                  onChange={(e) => setSelectedRisk(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer"
                >
                  <option value="all">ระดับความเสี่ยง: ทั้งหมด</option>
                  <option value="ความเสี่ยงสูง">ความเสี่ยงสูง (High)</option>
                  <option value="ความเสี่ยงปานกลาง">ความเสี่ยงปานกลาง (Medium)</option>
                  <option value="ความเสี่ยงต่ำ">ความเสี่ยงต่ำ (Low)</option>
                </select>

                <select
                  value={selectedGroup}
                  onChange={(e) => setSelectedGroup(e.target.value)}
                  className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-700 dark:text-slate-300 focus:outline-none cursor-pointer hidden sm:block"
                >
                  <option value="all">กลุ่มปฏิกิริยา: ทั้งหมด</option>
                  <option value="strong_acid">กรดแก่ (Strong Acid)</option>
                  <option value="strong_base">ด่างแก่ (Strong Base)</option>
                  <option value="organic_solvent">ตัวทำละลายอินทรีย์</option>
                  <option value="flammable_liquid">สารไวไฟ (Flammable)</option>
                  <option value="oxidizer">สารออกซิไดซ์</option>
                  <option value="water_reactive">สารไวต่อน้ำ</option>
                </select>
              </div>
            </div>

            {/* Catalog List / Grid */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3">
              {isLoading ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                  <Loader2 size={32} className="animate-spin text-emerald-500 mb-3" />
                  <p className="text-xs">กำลังโหลดแคตตาล็อกสารเคมีมาตรฐาน...</p>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <Beaker size={40} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-bold text-slate-600 dark:text-slate-300">ไม่พบสารเคมีที่ตรงกับการค้นหา</p>
                  <p className="text-xs text-slate-400 mt-1">ลองเปลี่ยนคำค้นหา หรือใช้ตัวเลือก "คีย์สารเคมีเอง" ได้ครับ</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {filteredTemplates.map((item, idx) => {
                    const existing = getExistingInLab(item.cas_number, item.formula);
                    const isHighRisk = item.risk_level === 'ความเสี่ยงสูง';
                    const isMediumRisk = item.risk_level === 'ความเสี่ยงปานกลาง';

                    return (
                      <div
                        key={item.id || idx}
                        className="bg-white dark:bg-[#101420] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 hover:border-emerald-500/60 dark:hover:border-emerald-500/40 hover:shadow-md transition-all flex flex-col justify-between group"
                      >
                        <div>
                          {/* Top Row: Risk Badge & Formula */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                              isHighRisk 
                                ? 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900' 
                                : isMediumRisk 
                                ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-900' 
                                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
                            }`}>
                              {item.risk_level || 'ความเสี่ยงทั่วไป'}
                            </span>

                            <span className="font-mono text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-emerald-200 dark:border-emerald-800/40">
                              {item.formula || '-'}
                            </span>
                          </div>

                          {/* Name TH & EN */}
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {item.name_th}
                          </h3>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono line-clamp-1 mb-2">
                            {item.name_en || '-'}
                          </p>

                          {/* CAS & Reactive Group Meta */}
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/70">
                            <span>CAS: <strong className="text-slate-700 dark:text-slate-300 font-mono">{item.cas_number || '-'}</strong></span>
                            {item.molecular_weight && (
                              <span>MW: <strong className="text-slate-700 dark:text-slate-300 font-mono">{item.molecular_weight}</strong></span>
                            )}
                          </div>
                        </div>

                        {/* Bottom Row: Status & Action Button */}
                        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between gap-2">
                          {existing ? (
                            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1">
                              <CheckCircle2 size={12} /> มีในแล็บนี้แล้ว ({existing.quantity} {existing.unit})
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400">
                              ✓ พร้อมนำเข้าห้องแล็บ
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleSelectTemplate(item)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs shadow-emerald-600/20 cursor-pointer"
                          >
                            <Check size={13} />
                            <span>เลือกสารนี้</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: CONFIGURE LAB STOCK */}
        {stage === 'configure' && selectedTemplate && (
          <form onSubmit={handleSaveToLab} className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {/* Selected Chemical Summary Banner */}
            <div className="bg-gradient-to-br from-emerald-50/70 to-teal-50/70 dark:from-emerald-950/30 dark:to-[#0c121e] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 rounded-md">
                  ข้อมูลแม่แบบมาตรฐาน (Standard Template)
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {selectedTemplate.name_th}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                  {selectedTemplate.name_en}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">สูตรเคมี</span>
                  <strong className="font-mono text-emerald-600 dark:text-emerald-400">{selectedTemplate.formula}</strong>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">CAS Number</span>
                  <strong className="font-mono text-slate-700 dark:text-slate-300">{selectedTemplate.cas_number}</strong>
                </div>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl">
                  <span className="text-slate-400 block text-[10px]">ระดับอันตราย</span>
                  <strong className="text-slate-700 dark:text-slate-300">{selectedTemplate.risk_level}</strong>
                </div>
              </div>
            </div>

            {/* Lab-Specific Customization Form */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Package size={14} className="text-emerald-500" />
                <span>กำหนดสต็อกและตำแหน่งจัดเก็บเฉพาะห้องแล็บนี้</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Quantity */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    📦 ปริมาณคงเหลือในแล็บนี้ *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    placeholder="เช่น 2500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">สต็อกนี้จะถูกแยกเป็นของแล็บนี้เท่านั้น ไม่ปนกับแล็บอื่น</span>
                </div>

                {/* Min Stock Threshold */}
                <div>
                  <label className="block text-xs font-bold text-amber-700 dark:text-amber-400 mb-1">
                    ⚠️ จุดเตือนสต็อกขั้นต่ำ (Min Stock) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={minQuantity}
                    onChange={(e) => setMinQuantity(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                    placeholder="เช่น 500"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">แจ้งเตือนทันทีเมื่อคงเหลือต่ำกว่าหรือเท่ากับค่านี้</span>
                </div>

                {/* Unit */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    🏷️ หน่วยนับ *
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="ml">มิลลิลิตร (ml)</option>
                    <option value="L">ลิตร (L)</option>
                    <option value="g">กรัม (g)</option>
                    <option value="kg">กิโลกรัม (kg)</option>
                    <option value="bottles">ขวด (Bottles)</option>
                  </select>
                </div>

                {/* Storage Location */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    📍 ตำแหน่งจัดเก็บในห้องแล็บนี้ *
                  </label>
                  <input
                    type="text"
                    required
                    value={storageLocation}
                    onChange={(e) => setStorageLocation(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    placeholder="เช่น ตู้เก็บกรด AC-01 หรือ ตู้ดูดควัน Fume Hood 2"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {['ตู้เก็บกรดทนการกัดกร่อน (AC-01)', 'ตู้เก็บสารไวไฟ (FL-01)', 'ตู้ดูดควัน (Fume Hood 2)', 'ชั้นวางสารแห้งทั่วไป'].map((hint) => (
                      <button
                        key={hint}
                        type="button"
                        onClick={() => setStorageLocation(hint)}
                        className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-emerald-600 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                      >
                        + {hint}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Shelf Code */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    🔢 รหัสตู้ / ชั้นวาง (Shelf Code)
                  </label>
                  <input
                    type="text"
                    value={shelfCode}
                    onChange={(e) => setShelfCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    placeholder="เช่น ACID-A1 หรือ FLAM-02"
                  />
                </div>

                {/* Expire Date */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    📅 วันหมดอายุ (Expire Date)
                  </label>
                  <input
                    type="date"
                    value={expireDate}
                    onChange={(e) => setExpireDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Lot No */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    🏷️ หมายเลขรุ่นผลิต (Lot / Batch No.)
                  </label>
                  <input
                    type="text"
                    value={lotNo}
                    onChange={(e) => setLotNo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    placeholder="เช่น LOT-2026-001"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStage('browse')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                ย้อนกลับไปเลือกสารอื่น
              </button>

              <button
                type="submit"
                disabled={isSaving || saveSuccess}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-all shadow-md shadow-emerald-600/25 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>กำลังบันทึกเข้าห้องแล็บ...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <CheckCircle2 size={15} className="text-white" />
                    <span>นำเข้าสำเร็จเรียบร้อย!</span>
                  </>
                ) : (
                  <>
                    <Save size={15} />
                    <span>ยืนยันนำเข้าคลังห้องแล็บ (Add to Lab)</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
}
