"use client";

import { useState, useEffect } from 'react';
import { hybridDB, getPublicReferenceChemicals } from '@/lib/supabase';
import { Laboratory } from '@/lib/multi-lab-engine';
import ChemicalCard from '@/components/ChemicalCard';
import { Search, Loader2, Database, ChevronLeft, ChevronRight, Filter, Building, FileSpreadsheet, AlertTriangle } from 'lucide-react';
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
    async function initSearch() {
      setIsLoading(true);
      const userSession = localStorage.getItem('chemSafeUser');

      // 1. Public Guest: strictly show lab-agnostic Standard Chemical Reference ONLY (no lab names, rooms, shelves, or stock)
      if (!userSession) {
        setIsLoggedIn(false);
        setUserRole('guest');
        setLabs([]);
        setChemicals(getPublicReferenceChemicals());
        setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(userSession);
        const role = parsed.role || 'student';
        const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];
        setIsLoggedIn(true);
        setUserRole(role);

        const [labsData, items] = await Promise.all([
          hybridDB.getLabs(),
          hybridDB.getChemicals()
        ]);

        // 2. Superadmin sees all labs; Staff & Student strictly see ONLY their assigned lab(s)
        if (role === 'superadmin') {
          setLabs(labsData);
          setChemicals(items);
          const activeLab = hybridDB.getActiveLabId();
          setSelectedLabId(activeLab && labsData.some(l => l.id === activeLab) ? activeLab : 'all');
        } else {
          const myLabs = labsData.filter(l => assignedIds.includes(l.id));
          const myChems = items.filter(c => c.lab_id && assignedIds.includes(c.lab_id));
          setLabs(myLabs);
          setChemicals(myChems);

          const activeLab = hybridDB.getActiveLabId();
          if (myLabs.length === 1) {
            setSelectedLabId(myLabs[0].id);
          } else if (myLabs.some(l => l.id === activeLab)) {
            setSelectedLabId(activeLab);
          } else {
            setSelectedLabId('all');
          }
        }
      } catch (e) {
        setIsLoggedIn(false);
        setUserRole('guest');
        setLabs([]);
        setChemicals(getPublicReferenceChemicals());
      }

      setIsLoading(false);
    }

    initSearch();
  }, []);

  const filteredChemicals = chemicals.filter((chemical) => {
    const query = searchQuery.toLowerCase();
    const matchesQuery = (
      chemical.name_th.toLowerCase().includes(query) ||
      (chemical.name_en && chemical.name_en.toLowerCase().includes(query)) ||
      (chemical.cas_number && chemical.cas_number.toLowerCase().includes(query)) ||
      chemical.formula.toLowerCase().includes(query) ||
      (isLoggedIn && chemical.storage_location && chemical.storage_location.toLowerCase().includes(query))
    );

    const matchesRisk = selectedRisk === "all" || chemical.risk_level === selectedRisk;
    const matchesLab = !isLoggedIn || selectedLabId === "all" || chemical.lab_id === selectedLabId;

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
              <Database size={14} />
              {isLoggedIn ? '🔬 คลังสารเคมีประจำห้องปฏิบัติการของคุณ' : '🌐 ฐานข้อมูลอ้างอิงความปลอดภัยสารเคมีมาตรฐาน (SDS)'}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
              {isLoggedIn ? 'รายการสารเคมีและสต๊อกคงเหลือในแล็บ' : 'สืบค้นข้อมูลความปลอดภัยสารเคมีสากล'}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              {isLoggedIn
                ? 'แสดงเฉพาะสารเคมีและยอดคงเหลือในห้องปฏิบัติการที่คุณได้รับสิทธิ์เข้าใช้งานเท่านั้น'
                : 'ค้นหาสูตรโมเลกุล โครงสร้าง 2D มาตรฐาน GHS ป้าย NFPA 704 อุปกรณ์ PPE และการปฐมพยาบาล'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {isLoggedIn ? (
              <Link
                href="/requisitions"
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
              >
                <FileSpreadsheet size={15} /> {userRole === 'staff' ? 'จัดการใบเบิกสาร' : 'ขอเบิกสารเคมีในแล็บ'}
              </Link>
            ) : (
              <span className="text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-xs font-semibold flex items-center gap-1.5">
                👁️ ข้อมูลอ้างอิงสาธารณะ (ไม่แสดงคลังภายใน)
              </span>
            )}
          </div>
        </div>

        {/* Notice if logged-in member has 0 assigned labs */}
        {isLoggedIn && userRole !== 'superadmin' && labs.length === 0 && !isLoading && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2.5">
            <AlertTriangle size={18} className="shrink-0 text-amber-500" />
            <span>บัญชีของคุณยังไม่ได้ผูกกับห้องปฏิบัติการใด กรุณาติดต่อเจ้าของห้องแล็บหรือผู้ดูแลระบบเพื่อกำหนดสิทธิ์เข้าห้องแล็บ</span>
          </div>
        )}

        {/* Search & Filter Bar (Lab selector is completely hidden for Guests and single-lab users) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-8">
          
          {/* Search Input */}
          <div className={`${isLoggedIn && labs.length > 1 ? 'md:col-span-6' : 'md:col-span-8'} relative`}>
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

          {/* Lab Filter — ONLY rendered when logged-in user has access to 2+ labs */}
          {isLoggedIn && labs.length > 1 && (
            <div className="md:col-span-3 relative">
              <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
              <select
                value={selectedLabId}
                onChange={(e) => {
                  setSelectedLabId(e.target.value);
                  setCurrentPage(0);
                }}
                className="w-full bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-2xl py-3.5 pl-10 pr-4 text-slate-900 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:border-emerald-500 shadow-sm transition-colors appearance-none cursor-pointer"
              >
                <option value="all">{userRole === 'superadmin' ? 'ทุกห้องปฏิบัติการในระบบ' : 'ทุกแล็บในสังกัดของฉัน'}</option>
                {labs.map(l => (
                  <option key={l.id} value={l.id}>{l.name_th} ({l.room_number})</option>
                ))}
              </select>
            </div>
          )}

          {/* Risk Level Filter */}
          <div className={`${isLoggedIn && labs.length > 1 ? 'md:col-span-3' : 'md:col-span-4'} relative`}>
            <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={16} />
            <select
              value={selectedRisk}
              onChange={(e) => {
                setSelectedRisk(e.target.value);
                setCurrentPage(0);
              }}
              className="w-full bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-2xl py-3.5 pl-10 pr-4 text-slate-900 dark:text-slate-200 text-xs font-semibold focus:outline-none focus:border-emerald-500 shadow-sm transition-colors appearance-none cursor-pointer"
            >
              <option value="all">ทุกระดับความเสี่ยง</option>
              <option value="ความเสี่ยงสูง">🔴 ความเสี่ยงสูง</option>
              <option value="ความเสี่ยงปานกลาง">🟡 ความเสี่ยงปานกลาง</option>
              <option value="ความเสี่ยงต่ำ">🟢 ความเสี่ยงต่ำ</option>
            </select>
          </div>

        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-emerald-500 gap-3">
            <Loader2 className="animate-spin" size={40} />
            <p className="text-slate-500 text-sm">กำลังโหลดฐานข้อมูลสารเคมี...</p>
          </div>
        ) : filteredChemicals.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-[#0a0a0a] rounded-3xl border border-slate-200 dark:border-slate-800/80 shadow-sm">
            <p className="text-slate-500 text-base mb-2">ไม่พบข้อมูลสารเคมีที่ตรงกับการค้นหา</p>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedRisk("all");
              }}
              className="text-emerald-600 dark:text-emerald-400 text-xs underline hover:text-emerald-500 cursor-pointer"
            >
              ล้างตัวกรองการค้นหา
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedItems.map((chemical) => (
                <ChemicalCard 
                  key={chemical.id} 
                  chemical={chemical} 
                  isLoggedIn={isLoggedIn}
                  userRole={userRole}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-4">
                <button
                  onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  หน้าที่ {currentPage + 1} จาก {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                  disabled={currentPage >= totalPages - 1}
                  className="p-2.5 rounded-xl bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </main>
  );
}
