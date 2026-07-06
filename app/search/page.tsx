"use client";

import { useState, useEffect } from 'react';
import ChemicalCard from '@/components/ChemicalCard';
import { Search, Loader2, Database, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [chemicals, setChemicals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const itemsPerPage = 6; // จำกัดให้เห็นแค่หน้าละ 6 รายการ

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) setIsLoggedIn(true);
    fetchChemicals();
  }, [currentPage]); // เมื่อเปลี่ยนหน้าให้ดึงข้อมูลใหม่

  const fetchChemicals = async () => {
    setIsLoading(true);
    const from = currentPage * itemsPerPage;
    const to = from + itemsPerPage - 1;

    const { data, count, error } = await supabase
      .from('chemicals')
      .select('*', { count: 'exact' })
      .range(from, to)
      .order('name_th', { ascending: true });

    if (!error && data) {
      setChemicals(data);
      setTotalCount(count || 0);
    }
    setIsLoading(false);
  };

  const filteredChemicals = chemicals.filter((chemical) => {
    const query = searchQuery.toLowerCase();
    return (
      chemical.name_th.toLowerCase().includes(query) ||
      (chemical.name_en && chemical.name_en.toLowerCase().includes(query)) ||
      (chemical.cas_number && chemical.cas_number.toLowerCase().includes(query)) ||
      chemical.formula.toLowerCase().includes(query)
    );
  });

  return (
    <main className="min-h-screen bg-[#050505] text-slate-200 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">ค้นหาสารเคมี</h1>
            <p className="text-slate-400">ค้นหาข้อมูลสารเคมีจากคลังข้อมูลระบบ</p>
          </div>
          {isLoggedIn ? (
             <span className="text-green-500 bg-green-950/30 px-3 py-1 rounded-full border border-green-900/50 text-xs">🔒 แสดงสต๊อก</span>
          ) : (
             <span className="text-slate-500 bg-slate-900 px-3 py-1 rounded-full border border-slate-800 text-xs">👁️ บุคคลทั่วไป</span>
          )}
        </div>

        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
          <input 
            type="text" 
            placeholder="ค้นหาชื่อ, สูตร, CAS Number..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#111] border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-slate-200 focus:outline-none focus:border-green-600 transition-colors"
          />
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20 text-green-500"><Loader2 size={40} className="animate-spin" /></div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {filteredChemicals.map((chem) => (
                <ChemicalCard 
                  key={chem.id} 
                  chemical={{
                    ...chem,
                    nameTH: chem.name_th,
                    nameEN: chem.name_en,
                    cas: chem.cas_number,
                    riskLevel: chem.risk_level,
                    quantity: chem.quantity,
                    unit: chem.unit
                  }} 
                  isLoggedIn={isLoggedIn} 
                />
              ))}
            </div>

            {/* Pagination Controls */}
            <div className="flex justify-center items-center gap-4 mt-10">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                disabled={currentPage === 0}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-30 hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft />
              </button>
              <span className="text-sm font-medium text-slate-400">
                หน้า {currentPage + 1} จาก {Math.ceil(totalCount / itemsPerPage)}
              </span>
              <button 
                onClick={() => setCurrentPage(prev => prev + 1)}
                disabled={(currentPage + 1) * itemsPerPage >= totalCount}
                className="p-2 rounded-lg bg-slate-900 border border-slate-800 disabled:opacity-30 hover:bg-slate-800 transition-colors"
              >
                <ChevronRight />
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}