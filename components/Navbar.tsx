"use client";

import Link from 'next/link';
import { Beaker, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Navbar() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) setIsLoggedIn(true);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('chemSafeUser');
    setIsLoggedIn(false);
    router.push('/');
    window.location.reload();
  };

  return (
    <nav className="bg-[#0a0a0a] border-b border-slate-800 py-4 px-8 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto flex justify-between items-center">
        
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-green-600 p-1.5 rounded-lg group-hover:bg-green-500 transition-colors">
            <Beaker size={20} className="text-white" />
          </div>
          <span className="text-xl font-bold text-white tracking-wide">ChemSafe</span>
        </Link>

        {/* อัปเดตลิงก์ตรงนี้ */}
        <div className="hidden md:flex gap-6 text-sm font-medium">
          <Link href="/" className="text-slate-400 hover:text-white transition-colors">หน้าหลัก</Link>
          <Link href="/search" className="text-slate-400 hover:text-white transition-colors">ค้นหาสารเคมี</Link>
          <Link href="/scanner" className="text-slate-400 hover:text-green-400 transition-colors flex items-center gap-1">📷 สแกนรหัส</Link>
          <Link href="/predict" className="text-slate-400 hover:text-white transition-colors">AI ทำนายอันตราย</Link>
          <Link href="/check" className="text-slate-400 hover:text-white transition-colors">ตรวจสอบการผสม</Link>
        </div>

        <div>
          {isLoggedIn ? (
            <button onClick={handleLogout} className="text-slate-400 hover:text-red-400 text-sm font-medium flex items-center gap-2 transition-colors">
              <LogOut size={16} /> ออกจากระบบ
            </button>
          ) : (
            <Link href="/admin/login" className="text-slate-400 hover:text-white text-sm font-medium flex items-center gap-2 transition-colors">
               เข้าสู่ระบบ
            </Link>
          )}
        </div>

      </div>
    </nav>
  );
}