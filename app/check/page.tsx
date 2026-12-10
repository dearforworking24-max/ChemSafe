"use client";

import { useState, useEffect, useRef } from 'react';
import { hybridDB, getPublicReferenceChemicals } from '@/lib/supabase';
import { ChemicalItem, evaluateChemicalCompatibility, CompatibilityResult } from '@/lib/chemical-engine';
import { 
  Beaker, AlertTriangle, CheckCircle, ShieldAlert, 
  Flame, Skull, Info, RefreshCw, Activity, Shield,
  Search, ArrowRightLeft, Sparkles, X, ChevronDown, Check
} from 'lucide-react';

export default function CheckPage() {
  const [chemicals, setChemicals] = useState<ChemicalItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [chem1Id, setChem1Id] = useState("");
  const [chem2Id, setChem2Id] = useState("");
  const [result, setResult] = useState<CompatibilityResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Search Combobox State for Reagent A
  const [search1, setSearch1] = useState("");
  const [isDropdown1Open, setIsDropdown1Open] = useState(false);
  const dropdown1Ref = useRef<HTMLDivElement | null>(null);

  // Search Combobox State for Reagent B
  const [search2, setSearch2] = useState("");
  const [isDropdown2Open, setIsDropdown2Open] = useState(false);
  const dropdown2Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      const map = new Map<string, ChemicalItem>();
      for (const c of getPublicReferenceChemicals()) {
        map.set(c.id, c);
      }

      // หากล็อกอินแล้ว ให้รวมเฉพาะสารเคมีที่เพิ่มเองในแล็บที่ผู้ใช้สังกัดเท่านั้น (ไม่ดึงของแล็บอื่น)
      const userSession = localStorage.getItem('chemSafeUser');
      if (userSession) {
        try {
          const parsed = JSON.parse(userSession);
          const role = parsed.role || 'student';
          if (role !== 'superadmin') {
            const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];
            const items = await hybridDB.getChemicals();
            const permitted = items.filter(c => c.lab_id && assignedIds.includes(c.lab_id));
            for (const c of permitted) {
              map.set(c.id, c);
            }
          }
        } catch (e) {}
      }

      const allUnique = Array.from(map.values());
      setChemicals(allUnique);
      if (allUnique.length >= 2) {
        setChem1Id(allUnique[0].id);
        setChem2Id(allUnique[1].id);
      }
      setIsLoading(false);
    }
    loadData();
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdown1Ref.current && !dropdown1Ref.current.contains(event.target as Node)) {
        setIsDropdown1Open(false);
      }
      if (dropdown2Ref.current && !dropdown2Ref.current.contains(event.target as Node)) {
        setIsDropdown2Open(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSimulateReaction = () => {
    if (!chem1Id || !chem2Id) return;
    setIsSimulating(true);
    setResult(null);

    setTimeout(() => {
      const c1 = chemicals.find(c => c.id === chem1Id);
      const c2 = chemicals.find(c => c.id === chem2Id);
      if (c1 && c2) {
        const evalRes = evaluateChemicalCompatibility(c1, c2);
        setResult(evalRes);
      }
      setIsSimulating(false);
    }, 350);
  };

  const handleSwapChemicals = () => {
    const temp = chem1Id;
    setChem1Id(chem2Id);
    setChem2Id(temp);
    setResult(null);
  };

  const handleSelectPreset = (idA: string, idB: string) => {
    const foundA = chemicals.find(c => c.id === idA || c.cas_number === idA);
    const foundB = chemicals.find(c => c.id === idB || c.cas_number === idB);
    if (foundA) setChem1Id(foundA.id);
    if (foundB) setChem2Id(foundB.id);
    if (foundA && foundB) {
      setIsSimulating(true);
      setResult(null);
      setTimeout(() => {
        setResult(evaluateChemicalCompatibility(foundA, foundB));
        setIsSimulating(false);
      }, 250);
    } else {
      setResult(null);
    }
  };

  const selectedChem1 = chemicals.find(c => c.id === chem1Id);
  const selectedChem2 = chemicals.find(c => c.id === chem2Id);

  // Filtered lists for live search
  const filtered1 = chemicals.filter(c => {
    const q = search1.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name_th.toLowerCase().includes(q) ||
      (c.name_en && c.name_en.toLowerCase().includes(q)) ||
      c.formula.toLowerCase().includes(q) ||
      (c.cas_number && c.cas_number.includes(q))
    );
  });

  const filtered2 = chemicals.filter(c => {
    const q = search2.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name_th.toLowerCase().includes(q) ||
      (c.name_en && c.name_en.toLowerCase().includes(q)) ||
      c.formula.toLowerCase().includes(q) ||
      (c.cas_number && c.cas_number.includes(q))
    );
  });

  return (
    <main className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-3 sm:p-4 md:p-8 transition-colors pb-20">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="text-center pt-2 md:pt-4">
          <div className="inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60 px-3.5 py-1 rounded-full text-xs font-bold mb-3 shadow-xs">
            <Activity size={15} className="text-[#149b5f] dark:text-emerald-400" />
            NOAA CAMEO / EPA Chemical Reactivity Engine
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            จำลองปฏิกิริยาและความเข้ากันได้ของสารเคมี
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-xs sm:text-sm">
            ตรวจสอบความปลอดภัยเมื่อสารเคมี 2 ชนิดสัมผัสหรือจัดเก็บร่วมกัน ด้วยอัลกอริทึมวิเคราะห์กลุ่มปฏิกิริยาเคมีมาตรฐานสากล (ครอบคลุมสารทั้งหมด {chemicals.length} ชนิดในระบบ)
          </p>
        </div>

        {/* Quick Test Presets Carousel */}
        <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 p-3.5 rounded-2xl shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-500" /> คู่ทดสอบปฏิกิริยายอดนิยม (Quick Presets):
            </span>
            <span className="text-[10px] text-slate-400">แตะเพื่อทดสอบทันที</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { label: '🔥 กรดไนตริก + เอทานอล (เกิดความร้อน/ระเบิด)', idA: 'chem-org-016', idB: 'chem-org-002' },
              { label: '⚡ กรดซัลฟิวริก + โซเดียมไฮดรอกไซด์ (กรดแก่+เบสแก่)', idA: 'chem-org-001', idB: 'chem-ana-002' },
              { label: '☠️ กรดไฮโดรคลอริก + โพแทสเซียมไซยาไนด์ (แก๊สพิษ HCN)', idA: 'chem-ana-001', idB: 'chem-bio-001' },
              { label: '✓ น้ำกลั่น + โซเดียมคลอไรด์ (เกลือแกง - ปลอดภัย)', idA: 'chem-ana-009', idB: 'chem-bio-007' }
            ].map((preset, idx) => (
              <button
                key={idx}
                onClick={() => handleSelectPreset(preset.idA, preset.idB)}
                className="bg-slate-50 hover:bg-emerald-50 dark:bg-[#131722] dark:hover:bg-emerald-950/40 text-slate-700 dark:text-slate-300 hover:text-[#149b5f] text-xs font-medium px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 transition-all whitespace-nowrap cursor-pointer shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chemical Selector Panel with Searchable Comboboxes */}
        <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 sm:p-6 md:p-8 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start relative">
            
            {/* Reagent A (Searchable Combobox) */}
            <div className="md:col-span-5 bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl relative shadow-xs" ref={dropdown1Ref}>
              <span className="inline-block bg-[#149b5f] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs mb-2">
                สารตั้งต้นที่ 1 (Reagent A)
              </span>
              
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                ค้นหาและเลือกสารเคมีชนิดแรก:
              </label>

              {/* Combobox Input Trigger */}
              <div className="relative">
                <div 
                  onClick={() => setIsDropdown1Open(!isDropdown1Open)}
                  className="w-full bg-white dark:bg-[#0e121b] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-between cursor-pointer shadow-xs hover:border-emerald-500 transition-colors"
                >
                  <span className="truncate pr-2">
                    {selectedChem1 ? `${selectedChem1.name_th} (${selectedChem1.formula})` : '-- เลือกสารเคมี --'}
                  </span>
                  <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform ${isDropdown1Open ? 'rotate-180' : ''}`} />
                </div>

                {/* Dropdown Popover with Search Filter */}
                {isDropdown1Open && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-50 p-2 space-y-2 max-h-[320px] flex flex-col animate-in fade-in zoom-in-95">
                    {/* Live Search Input */}
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="พิมพ์ค้นหาชื่อสาร, สูตรเคมี, CAS No..."
                        value={search1}
                        onChange={(e) => setSearch1(e.target.value)}
                        autoFocus
                        className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl py-2 pl-8 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                      />
                      {search1 && (
                        <button 
                          onClick={() => setSearch1('')} 
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {/* Options List */}
                    <div className="overflow-y-auto max-h-[230px] space-y-1 pr-1">
                      {filtered1.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-400">
                          ไม่พบสารเคมีที่ตรงกับการค้นหา "{search1}"
                        </div>
                      ) : (
                        filtered1.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              setChem1Id(c.id);
                              setIsDropdown1Open(false);
                              setSearch1('');
                              setResult(null);
                            }}
                            className={`p-2.5 rounded-xl text-xs cursor-pointer flex items-center justify-between transition-colors ${
                              chem1Id === c.id 
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#149b5f] dark:text-emerald-400 font-bold border border-emerald-200 dark:border-emerald-800' 
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <span className="block truncate font-semibold">{c.name_th}</span>
                              <span className="block text-[10px] text-slate-400 font-mono">{c.formula} • CAS: {c.cas_number || '-'}</span>
                            </div>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                              c.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' :
                              c.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400' :
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                            }`}>
                              {c.risk_level}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Chemical Summary Card */}
              {selectedChem1 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                  <p className="flex justify-between">
                    <span className="text-slate-400">ชื่อภาษาอังกฤษ:</span> 
                    <strong className="text-slate-800 dark:text-slate-200 font-mono text-[11px] truncate max-w-[180px]">{selectedChem1.name_en || '-'}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">CAS Number:</span> 
                    <strong className="font-mono text-[#149b5f] dark:text-emerald-400">{selectedChem1.cas_number || '-'}</strong>
                  </p>
                  <p className="flex justify-between items-center">
                    <span className="text-slate-400">กลุ่มปฏิกิริยา:</span> 
                    <span className="bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-800 dark:text-slate-200 font-mono text-[10px] font-bold">
                      {selectedChem1.reactive_group || 'general'}
                    </span>
                  </p>
                </div>
              )}
            </div>

            {/* Swap Button (Middle) */}
            <div className="md:col-span-2 flex items-center justify-center my-auto py-2 md:py-0">
              <button
                onClick={handleSwapChemicals}
                title="สลับสารเคมี A ⇄ B"
                className="bg-slate-100 hover:bg-slate-200 dark:bg-[#131722] dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 p-3 rounded-2xl border border-slate-300 dark:border-slate-700 transition-all shadow-xs cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              >
                <ArrowRightLeft size={16} className="text-[#149b5f] dark:text-emerald-400" />
                <span className="md:hidden">สลับสาร A ⇄ B</span>
              </button>
            </div>

            {/* Reagent B (Searchable Combobox) */}
            <div className="md:col-span-5 bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-800 p-4 rounded-2xl relative shadow-xs" ref={dropdown2Ref}>
              <span className="inline-block bg-cyan-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs mb-2">
                สารตั้งต้นที่ 2 (Reagent B)
              </span>
              
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                ค้นหาและเลือกสารเคมีชนิดที่สอง:
              </label>

              {/* Combobox Input Trigger */}
              <div className="relative">
                <div 
                  onClick={() => setIsDropdown2Open(!isDropdown2Open)}
                  className="w-full bg-white dark:bg-[#0e121b] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white text-xs sm:text-sm font-semibold flex items-center justify-between cursor-pointer shadow-xs hover:border-cyan-500 transition-colors"
                >
                  <span className="truncate pr-2">
                    {selectedChem2 ? `${selectedChem2.name_th} (${selectedChem2.formula})` : '-- เลือกสารเคมี --'}
                  </span>
                  <ChevronDown size={16} className={`text-slate-400 shrink-0 transition-transform ${isDropdown2Open ? 'rotate-180' : ''}`} />
                </div>

                {/* Dropdown Popover with Search Filter */}
                {isDropdown2Open && (
                  <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl z-50 p-2 space-y-2 max-h-[320px] flex flex-col animate-in fade-in zoom-in-95">
                    {/* Live Search Input */}
                    <div className="relative">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="พิมพ์ค้นหาชื่อสาร, สูตรเคมี, CAS No..."
                        value={search2}
                        onChange={(e) => setSearch2(e.target.value)}
                        autoFocus
                        className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl py-2 pl-8 pr-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                      />
                      {search2 && (
                        <button 
                          onClick={() => setSearch2('')} 
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    {/* Options List */}
                    <div className="overflow-y-auto max-h-[230px] space-y-1 pr-1">
                      {filtered2.length === 0 ? (
                        <div className="p-3 text-center text-xs text-slate-400">
                          ไม่พบสารเคมีที่ตรงกับการค้นหา "{search2}"
                        </div>
                      ) : (
                        filtered2.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              setChem2Id(c.id);
                              setIsDropdown2Open(false);
                              setSearch2('');
                              setResult(null);
                            }}
                            className={`p-2.5 rounded-xl text-xs cursor-pointer flex items-center justify-between transition-colors ${
                              chem2Id === c.id 
                                ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-400 font-bold border border-cyan-200 dark:border-cyan-800' 
                                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <span className="block truncate font-semibold">{c.name_th}</span>
                              <span className="block text-[10px] text-slate-400 font-mono">{c.formula} • CAS: {c.cas_number || '-'}</span>
                            </div>
                            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                              c.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400' :
                              c.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400' :
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                            }`}>
                              {c.risk_level}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Selected Chemical Summary Card */}
              {selectedChem2 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs space-y-1.5 text-slate-600 dark:text-slate-400">
                  <p className="flex justify-between">
                    <span className="text-slate-400">ชื่อภาษาอังกฤษ:</span> 
                    <strong className="text-slate-800 dark:text-slate-200 font-mono text-[11px] truncate max-w-[180px]">{selectedChem2.name_en || '-'}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span className="text-slate-400">CAS Number:</span> 
                    <strong className="font-mono text-cyan-600 dark:text-cyan-400">{selectedChem2.cas_number || '-'}</strong>
                  </p>
                  <p className="flex justify-between items-center">
                    <span className="text-slate-400">กลุ่มปฏิกิริยา:</span> 
                    <span className="bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-md text-slate-800 dark:text-slate-200 font-mono text-[10px] font-bold">
                      {selectedChem2.reactive_group || 'general'}
                    </span>
                  </p>
                </div>
              )}
            </div>

          </div>

          {/* Action Button */}
          <div className="mt-6 text-center">
            <button
              onClick={handleSimulateReaction}
              disabled={isSimulating || !chem1Id || !chem2Id}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-2xl transition-all shadow-md shadow-emerald-600/30 flex items-center gap-2 mx-auto cursor-pointer text-sm"
            >
              {isSimulating ? (
                <>
                  <RefreshCw className="animate-spin" size={17} />
                  กำลังคำนวณปฏิกิริยาเคมี...
                </>
              ) : (
                <>
                  <Beaker size={18} />
                  วิเคราะห์ปฏิกิริยาและความเข้ากันได้
                </>
              )}
            </button>
          </div>
        </div>

        {/* Simulation Results Section */}
        {result && (
          <div className="animate-in fade-in slide-in-from-bottom-6 duration-500 space-y-6">
            
            {/* Main Result Card */}
            <div className={`p-5 sm:p-6 md:p-8 rounded-3xl border shadow-xl relative overflow-hidden transition-all ${
              result.dangerLevel === 'อันตรายร้ายแรง' 
                ? 'bg-red-50 dark:bg-red-950/30 border-red-300 dark:border-red-800/80 text-red-900 dark:text-red-100' 
                : result.dangerLevel === 'เฝ้าระวัง'
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80 text-amber-900 dark:text-amber-100'
                : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-100'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/60 pb-5 mb-5">
                <div>
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2 border ${
                    result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-red-100 dark:bg-black/50 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700' :
                    result.dangerLevel === 'เฝ้าระวัง' ? 'bg-amber-100 dark:bg-black/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700' :
                    'bg-emerald-100 dark:bg-black/50 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  }`}>
                    {result.dangerLevel === 'อันตรายร้ายแรง' && <Skull size={14} className="text-red-600 dark:text-red-400" />}
                    {result.dangerLevel === 'เฝ้าระวัง' && <AlertTriangle size={14} className="text-amber-600 dark:text-amber-400" />}
                    {result.dangerLevel === 'ปลอดภัย' && <CheckCircle size={14} className="text-emerald-600 dark:text-emerald-400" />}
                    ระดับความเสี่ยง: {result.dangerLevel}
                  </div>
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white leading-tight">{result.hazardTitle}</h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">กลไกปฏิกิริยา: <strong className="text-slate-800 dark:text-slate-200">{result.reactionType}</strong></p>
                </div>
              </div>

              {/* Chemical Equation */}
              {result.chemicalEquation && (
                <div className="bg-slate-100 dark:bg-black/60 border border-slate-200 dark:border-slate-800 p-3.5 rounded-2xl mb-5 font-mono text-xs sm:text-sm text-amber-700 dark:text-amber-300 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400 px-2 py-0.5 rounded font-sans font-semibold shrink-0">สมการปฏิกิริยา</span>
                  <strong className="break-all">{result.chemicalEquation}</strong>
                </div>
              )}

              {/* Hazard Severity Meter Gauge */}
              <div className="mb-5 bg-white dark:bg-black/40 border border-slate-200 dark:border-slate-800/80 p-4 sm:p-5 rounded-2xl shadow-xs">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[11px] sm:text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Activity size={15} className="text-[#149b5f] dark:text-emerald-400" /> มาตรวัดระดับความรุนแรง (Severity Meter):
                  </span>
                  <span className={`text-[10px] sm:text-xs font-black font-mono px-2.5 py-0.5 rounded-full ${
                    result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-red-600 text-white animate-pulse' :
                    result.dangerLevel === 'เฝ้าระวัง' ? 'bg-amber-500 text-white' :
                    'bg-[#149b5f] text-white'
                  }`}>
                    {result.dangerLevel === 'อันตรายร้ายแรง' ? 'LEVEL 4 / 4 (CRITICAL)' :
                     result.dangerLevel === 'เฝ้าระวัง' ? 'LEVEL 2 / 4 (CAUTION)' :
                     'LEVEL 1 / 4 (SAFE)'}
                  </span>
                </div>

                {/* 4 Segment Progress Bar */}
                <div className="grid grid-cols-4 gap-2 mt-3">
                  <div className={`h-2.5 rounded-full transition-all ${
                    result.dangerLevel === 'ปลอดภัย' ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 
                    result.dangerLevel === 'เฝ้าระวัง' || result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 block mt-2.5 font-semibold text-center truncate">1. ปลอดภัย</span>
                  </div>
                  <div className={`h-2.5 rounded-full transition-all ${
                    result.dangerLevel === 'เฝ้าระวัง' ? 'bg-amber-500 shadow-sm shadow-amber-500/50' : 
                    result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-amber-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 block mt-2.5 font-semibold text-center truncate">2. เฝ้าระวัง</span>
                  </div>
                  <div className={`h-2.5 rounded-full transition-all ${
                    result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-orange-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 block mt-2.5 font-semibold text-center truncate">3. รุนแรง</span>
                  </div>
                  <div className={`h-2.5 rounded-full transition-all ${
                    result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-red-600 shadow-md shadow-red-500/60 animate-pulse' : 'bg-slate-200 dark:bg-slate-800'
                  }`}>
                    <span className="text-[9px] sm:text-[10px] text-slate-500 block mt-2.5 font-semibold text-center truncate">4. อันตราย</span>
                  </div>
                </div>
              </div>

              {/* Hazard Description */}
              <div className="mb-5 pt-2">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">คำอธิบายและผลกระทบ</h4>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed bg-white dark:bg-[#111]/70 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs sm:text-sm">
                  {result.hazardDescription}
                </p>
              </div>

              {/* Grid: Hazards & PPE */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                
                {/* Generated Hazards */}
                <div className="bg-white dark:bg-black/40 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xs">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <Flame size={15} className="text-orange-500" /> อันตรายที่เกิดขึ้น (Hazard Outcomes):
                  </h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    {result.generatedHazards.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                        <span className="text-red-500 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* PPE Requirements */}
                <div className="bg-white dark:bg-black/40 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 rounded-2xl shadow-xs">
                  <h4 className="text-xs font-bold text-slate-700 dark:text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                    <Shield size={15} className="text-[#149b5f]" /> อุปกรณ์ PPE ที่จำเป็น:
                  </h4>
                  <ul className="space-y-1.5 text-xs sm:text-sm">
                    {result.ppeRequirements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                        <CheckCircle size={14} className="text-[#149b5f] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

              </div>

              {/* Emergency Action */}
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/60 bg-red-100/60 dark:bg-red-950/30 p-4 rounded-xl border border-red-200 dark:border-red-900/40">
                <h4 className="text-xs font-bold text-red-700 dark:text-red-400 uppercase tracking-wider mb-1 flex items-center gap-2">
                  <ShieldAlert size={15} /> มาตรการระงับเหตุฉุกเฉิน (Emergency Response Protocol):
                </h4>
                <p className="text-xs sm:text-sm text-red-900 dark:text-red-200 leading-relaxed font-medium">
                  {result.emergencyAction}
                </p>
              </div>

            </div>

          </div>
        )}

      </div>
    </main>
  );
}