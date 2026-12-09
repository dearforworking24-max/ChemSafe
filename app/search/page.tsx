"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import { ChemicalItem } from '@/lib/chemical-engine';
import { Laboratory } from '@/lib/multi-lab-engine';
import ChemicalCard from '@/components/ChemicalCard';
import { Search, Loader2, Database, ChevronLeft, ChevronRight, Filter, Building, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRisk, setSelectedRisk] = useState<string>("all");
  const [selectedLabId, setSelectedLabId] = useState<string>("all");
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [chemicals, setChemicals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string>('guest');
  
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 6;

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        setIsLoggedIn(true);
        setUserRole(parsed.role || 'guest');
      } catch (e) {}
    }
    const activeLab = hybridDB.getActiveLabId();
    if (activeLab) setSelectedLabId(activeLab);
    loadChemicalsAndLabs();
  }, []);

  const loadChemicalsAndLabs = async () => {
    setIsLoading(true);
    const [labsData, items] = await Promise.all([
      hybridDB.getLabs(),
      hybridDB.getChemicals()
    ]);
    setLabs(labsData);
    setChemicals(items);
    setIsLoading(false);
  };

  const filteredChemicals = chemicals.filter((chemical) => {
    const query = searchQuery.toLowerCase();
    const matchesQuery = (
      chemical.name_th.toLowerCase().includes(query) ||
      (chemical.name_en && chemical.name_en.toLowerCase().includes(query)) ||
      (chemical.cas_number && chemical.cas_number.toLowerCase().includes(query)) ||
      chemical.formula.toLowerCase().includes(query) ||
      (chemical.storage_location && chemical.storage_location.toLowerCase().includes(query))
    );

    const matchesRisk = selectedRisk === "all" || chemical.risk_level === selectedRisk;
    const matchesLab = selectedLabId === "all" || chemical.lab_id === selectedLabId;

    return matchesQuery && matchesRisk && matchesLab;
  });

  const totalPages = Math.ceil(filteredChemicals.length / itemsPerPage);
  const paginatedItems = filteredChemicals.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage
  );

  return (
    <main className="min-h-screen text-slate-800 dark:text-slate-200 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 pt-2">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-900/50 px-3 py-1 rounded-full text-xs font-semibold mb-2">
              <Database size={14} /> 🔬 ฐานข้อมูลสารเคมี & SDS Catalog
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">ค้นหาข้อมูลสารเคมีและความปลอดภัย</h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm">ค้นหาข้อมูลความปลอดภัย, โครงสร้างเคมี, CAS Number, ข้อควรระวังในการจัดเก็บ และอุปกรณ์ PPE</p>
          </div>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                href="/requisitions"
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
              >
                <FileSpreadsheet size={15} /> ขอเบิกสารเคมี
              </Link>
            ) : (
              <span className="text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-1.5">
                👁️ บุคคลทั่วไป (Guest Mode)
              </span>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-8">
          
          {/* Search Input */}
          <div className="md:col-span-6 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="ค้นหาชื่อสาร (ไทย/อังกฤษ), สูตรโมเลกุล, CAS Number..." 
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-2xl py-3.5 pl-12 pr-4 text-slate-900 dark:text-slate-200 text-sm focus:outline-none focus:border-emerald-500 shadow-sm transition-colors"
            />
          </div>

          {/* Lab Filter */}
          <div className="md:col-span-3 relative">
            <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <select
              value={selectedLabId}
              onChange={(e) => {
                setSelectedLabId(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-2xl py-3.5 pl-10 pr-4 text-slate-900 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:border-emerald-500 shadow-sm transition-colors appearance-none"
            >
              <option value="all">ทุกห้องปฏิบัติการ (All Labs)</option>
              {labs.map(l => (
                <option key={l.id} value={l.id}>{l.name_th} ({l.room_number})</option>
              ))}
            </select>
          </div>

          {/* Risk Level Filter */}
          <div className="md:col-span-3 relative">
            <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <select
              value={selectedRisk}
              onChange={(e) => {
                setSelectedRisk(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-2xl py-3.5 pl-10 pr-4 text-slate-900 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:border-emerald-500 shadow-sm transition-colors appearance-none"
            >
              <option value="all">ทุกระดับความเสี่ยง</option>
              <option value="ความเสี่ยงสูง">🔴 ความเสี่ยงสูง</option>
              <option value="ความเสี่ยงปานกลาง">🟡 ความเสี่ยงปานกลาง</option>
              <option value="ความเสี่ยงต่ำ">🟢 ความเสี่ยงต่ำ</option>
            </select>
          </div>

        </div>

        {/* Results Grid */}
        {isLoading ? (
          <div className="flex flex-col justify-center items-center py-24 text-emerald-600 dark:text-emerald-400 gap-3">
            <Loader2 size={36} className="animate-spin" />
            <p className="text-sm text-slate-600 dark:text-slate-400">กำลังสืบค้นฐานข้อมูลสารเคมี...</p>
          </div>
        ) : paginatedItems.length === 0 ? (
          <div className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-500 dark:text-slate-400 shadow-sm">
            <p className="text-lg font-bold text-slate-900 dark:text-white mb-1">ไม่พบสารเคมีที่ตรงกับการค้นหา</p>
            <p className="text-xs text-slate-500">ลองตรวจสอบคำสะกด หรือเปลี่ยนตัวกรองห้องแล็บ/ระดับความเสี่ยง</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedItems.map((chemical) => {
              const lab = labs.find(l => l.id === chemical.lab_id);
              return (
                <ChemicalCard 
                  key={chemical.id} 
                  chemical={{
                    id: chemical.id,
                    nameTH: chemical.name_th,
                    nameEN: chemical.name_en,
                    formula: chemical.formula,
                    cas: chemical.cas_number,
                    riskLevel: chemical.risk_level,
                    quantity: chemical.quantity,
                    unit: chemical.unit,
                    description: chemical.description,
                    storageLocation: `${chemical.storage_location} (${lab?.room_number || 'Lab'})`
                  }} 
                  isLoggedIn={isLoggedIn}
                  userRole={userRole}
                />
              );
            })}
          </div>
        )}

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-12 pb-8">
            <button
              onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
              disabled={currentPage === 0}
              className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 disabled:opacity-30 text-slate-800 dark:text-white p-2.5 rounded-xl transition-all shadow-sm"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              หน้า <strong className="text-slate-900 dark:text-white">{currentPage + 1}</strong> จาก {totalPages} ({filteredChemicals.length} รายการ)
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
              disabled={currentPage >= totalPages - 1}
              className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 disabled:opacity-30 text-slate-800 dark:text-white p-2.5 rounded-xl transition-all shadow-sm"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

      </div>
    </main>
  );
}