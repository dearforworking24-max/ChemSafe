"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import { ChemicalItem } from '@/lib/chemical-engine';
import { 
  Beaker, ShieldAlert, AlertTriangle, Search, 
  ArrowRight, Activity, TrendingUp, Package, Lock, BookOpen,
  Camera, ShieldCheck, Printer, FileSpreadsheet, CheckCircle
} from 'lucide-react';
import Link from 'next/link';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend 
} from 'recharts';

export default function Home() {
  const [stats, setStats] = useState({ 
    total: 0, 
    highRisk: 0, 
    mediumRisk: 0, 
    lowRisk: 0, 
    lowStock: 0 
  });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string>('guest');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        setIsLoggedIn(true);
        const role = parsed.role || 'student';
        setUserRole(role);
        fetchStats(role, Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : []);
        return;
      } catch (e) {
        // ignore
      }
    }
    setIsLoading(false);
  }, []);

  const fetchStats = async (role: string, assignedLabIds: string[]) => {
    if (role === 'superadmin') {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const allItems = await hybridDB.getChemicals();
    const scoped = allItems.filter(c => c.lab_id && assignedLabIds.includes(c.lab_id));
    setStats({
      total: scoped.length,
      highRisk: scoped.filter(c => c.risk_level === 'ความเสี่ยงสูง').length,
      mediumRisk: scoped.filter(c => c.risk_level === 'ความเสี่ยงปานกลาง').length,
      lowRisk: scoped.filter(c => c.risk_level === 'ความเสี่ยงต่ำ').length,
      lowStock: scoped.filter(c => (c.quantity || 0) <= 500).length
    });
    setIsLoading(false);
  };

  const chartData = [
    { name: 'ความเสี่ยงสูง', value: stats.highRisk, color: '#ef4444' },
    { name: 'ความเสี่ยงปานกลาง', value: stats.mediumRisk, color: '#f59e0b' },
    { name: 'ความเสี่ยงต่ำ', value: stats.lowRisk, color: '#10b981' },
  ];

  return (
    <main className="min-h-screen text-slate-800 dark:text-slate-200 relative overflow-hidden font-sans pb-16">
      
      {/* Background Ambient Glows */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] bg-emerald-500/10 dark:bg-emerald-600/15 blur-[150px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[500px] h-[500px] bg-cyan-500/10 dark:bg-cyan-600/15 blur-[150px] rounded-full pointer-events-none"></div>

      {/* --- Section 1: Hero Section --- */}
      <div className="max-w-7xl mx-auto px-6 md:px-8 pt-12 pb-16 relative z-10">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-emerald-500/10 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20 dark:border-emerald-900/60 px-4 py-1.5 rounded-full text-xs md:text-sm font-semibold shadow-sm">
              <ShieldCheck size={16} />
              ระบบบริหารจัดการคลังสารเคมีและความปลอดภัยอัจฉริยะ (Enterprise Grade)
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white leading-tight">
              ปลอดภัยทุกการทดลอง <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 dark:from-emerald-400 dark:via-teal-400 dark:to-cyan-500">
                ด้วย ChemSafe Intelligence
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
              ระบบตรวจสอบความเข้ากันได้ของสารเคมีด้วยอัลกอริทึมมาตรฐาน NOAA CAMEO, ตรวจจับการจัดเก็บสารเคมีผิดตู้, สแกน QR Code ตรวจสอบสารและความปลอดภัย และพิมพ์ฉลาก GHS
            </p>

            <div className="flex flex-wrap gap-4 pt-2">
              <Link 
                href="/check" 
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-7 py-3.5 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-600/25 flex items-center gap-2"
              >
                <Activity size={20} /> ตรวจสอบการผสมสารเคมี
              </Link>
              <Link 
                href="/search" 
                className="bg-white dark:bg-[#111] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 px-7 py-3.5 rounded-2xl font-bold transition-all shadow-sm flex items-center gap-2"
              >
                <Search size={20} className="text-emerald-600 dark:text-emerald-400" /> ค้นหาข้อมูลสารเคมี & SDS
              </Link>
            </div>
          </div>

          {/* Quick Metrics & Visual Widget */}
          <div className="lg:col-span-5 bg-white/90 dark:bg-[#0a0a0a]/90 border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 md:p-8 shadow-xl dark:shadow-2xl relative backdrop-blur-md">
            {isLoggedIn && userRole !== 'superadmin' ? (
              // Logged-in Members: Real Lab Inventory Stats & Chart
              <>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp size={20} className="text-emerald-600 dark:text-emerald-400" />
                    สถิติสารเคมีและความปลอดภัยในแล็บ
                  </h3>
                  <span className="text-xs bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1 rounded-full text-slate-600 dark:text-slate-400 font-mono">
                    {stats.total} รายการ
                  </span>
                </div>

                {/* Metric Boxes */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                  <div className="bg-slate-50 dark:bg-[#111] p-4 rounded-2xl border border-slate-200 dark:border-slate-800/80">
                    <span className="text-xs text-slate-500 block">สารเคมีในแล็บ</span>
                    <strong className="text-2xl font-black font-mono text-slate-900 dark:text-white">{stats.total}</strong>
                    <span className="text-[10px] text-slate-500 ml-1">ชนิด</span>
                  </div>
                  <div className="bg-red-50 dark:bg-red-950/20 p-4 rounded-2xl border border-red-200 dark:border-red-900/40">
                    <span className="text-xs text-red-600 dark:text-red-400 block">สารอันตรายสูง</span>
                    <strong className="text-2xl font-black font-mono text-red-600 dark:text-red-400">{stats.highRisk}</strong>
                    <span className="text-[10px] text-red-600/70 dark:text-red-300 ml-1">ชนิด</span>
                  </div>
                  <div className="bg-amber-50 dark:bg-amber-950/20 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/40">
                    <span className="text-xs text-amber-600 dark:text-amber-400 block">สารความเสี่ยงปานกลาง</span>
                    <strong className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">{stats.mediumRisk}</strong>
                    <span className="text-[10px] text-amber-600/70 dark:text-amber-300 ml-1">ชนิด</span>
                  </div>
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-200 dark:border-emerald-900/40">
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 block">สารความเสี่ยงต่ำ</span>
                    <strong className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">{stats.lowRisk}</strong>
                    <span className="text-[10px] text-emerald-600/70 dark:text-emerald-300 ml-1">ชนิด</span>
                  </div>
                </div>

                {/* Recharts Pie Chart */}
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={45}
                        outerRadius={65}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                          borderColor: '#334155', 
                          borderRadius: '12px', 
                          fontSize: '12px',
                          color: '#fff'
                        }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend 
                        verticalAlign="bottom" 
                        height={36} 
                        formatter={(value) => <span className="text-xs text-slate-700 dark:text-slate-300">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </>
            ) : (
              // Public Guests: Chemical Safety Knowledge Hub & Capabilities
              <div className="space-y-5">
                <div className="flex justify-between items-center">
                  <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck size={20} className="text-emerald-500" />
                    มาตรฐานความปลอดภัย ChemSafe
                  </h3>
                  <span className="text-[11px] bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold px-2.5 py-0.5 rounded-full">
                    GHS & NOAA CAMEO
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 dark:bg-[#111] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 block">ฐานข้อมูลสารเคมี</span>
                    <strong className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">50+</strong>
                    <span className="text-[10px] text-slate-500 ml-1">ชนิดมาตรฐาน</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-[#111] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 block">กลุ่มปฏิกิริยาเคมี</span>
                    <strong className="text-2xl font-black font-mono text-cyan-600 dark:text-cyan-400">12</strong>
                    <span className="text-[10px] text-slate-500 ml-1">Reactive Groups</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-[#111] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 block">สัญลักษณ์เตือนภัย GHS</span>
                    <strong className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">9</strong>
                    <span className="text-[10px] text-slate-500 ml-1">Pictograms</span>
                  </div>
                  <div className="bg-slate-50 dark:bg-[#111] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 block">สถาปัตยกรรมระบบ</span>
                    <strong className="text-sm font-black text-purple-600 dark:text-purple-400 block pt-1">Multi-Lab</strong>
                    <span className="text-[10px] text-slate-500">แยกคลังตามแล็บจริง</span>
                  </div>
                </div>

                {/* Safety Feature Highlights */}
                <div className="bg-slate-50 dark:bg-[#111] border border-slate-200 dark:border-slate-800/80 rounded-2xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                    <span>ผู้ใช้ทั่วไปสืบค้น SDS สแกน QR ดูข้อมูล และตรวจคู่ผสมสารได้ทันที</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                    <span>คลังสารเคมีและการเบิกจ่ายจำกัดเฉพาะผู้ได้รับอนุมัติบัญชีจากเจ้าของแล็บ</span>
                  </div>
                </div>

                {/* Call to action */}
                <div className="pt-1 flex items-center gap-2.5">
                  <Link 
                    href="/login" 
                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-center py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm"
                  >
                    เข้าสู่ระบบสมาชิกแล็บ
                  </Link>
                  <Link 
                    href="/search" 
                    className="flex-1 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 text-center py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm"
                  >
                    ดูฐานข้อมูล SDS กลาง
                  </Link>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* --- Section 2: Core Computer Science Modules --- */}
      <div className="max-w-7xl mx-auto px-6 md:px-8 pt-8">
        
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            ระบบความปลอดภัยและบริหารจัดการคลังแบบครบวงจร
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm max-w-xl mx-auto">
            สถาปัตยกรรมระบบที่ออกแบบตามมาตรฐานห้องปฏิบัติการสากล ปราศจากความผิดพลาด
          </p>
        </div>

        {/* --- Section 2: Core Feature Cards (Tailored by Role) --- */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Card 1: Matrix Engine (For all) */}
          <Link 
            href="/check"
            className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-500/60 p-6 rounded-3xl transition-all hover:-translate-y-1 group flex flex-col justify-between shadow-sm hover:shadow-xl"
          >
            <div>
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
                <Activity size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                Chemical Reactivity Matrix
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                จำลองปฏิกิริยาการผสมสารเคมี อิงตามมาตรฐาน NOAA CAMEO วิเคราะห์ความร้อน ก๊าซพิษ และการระเบิด
              </p>
            </div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 mt-6">
              ทดลองผสมสาร <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          {/* Card 2: Requisitions (Logged-in) / QR Scanner (Guest) */}
          <Link 
            href={isLoggedIn ? '/requisitions' : '/scanner'}
            className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-cyan-500/60 dark:hover:border-cyan-500/60 p-6 rounded-3xl transition-all hover:-translate-y-1 group flex flex-col justify-between shadow-sm hover:shadow-xl"
          >
            <div>
              <div className="w-12 h-12 bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/60 rounded-2xl flex items-center justify-center text-cyan-600 dark:text-cyan-400 mb-4 group-hover:scale-110 transition-transform">
                {isLoggedIn ? <Package size={24} /> : <Camera size={24} />}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors">
                {!isLoggedIn ? 'สแกน QR ดูข้อมูลขวดสาร' : userRole === 'staff' ? 'ระบบอนุมัติและจ่ายสารเคมี' : 'ขอเบิกสารเคมีออนไลน์'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {!isLoggedIn
                  ? 'สแกน QR Code บนขวดสารเคมีผ่านกล้องหรือรูปภาพ เพื่อดูข้อควรระวัง PPE และการปฐมพยาบาลทันที'
                  : userRole === 'staff' 
                  ? 'ตรวจสอบคำขอเบิกจากผู้ใช้งานในแล็บที่ดูแล อนุมัติการจ่ายสาร และตัดสต๊อกอัตโนมัติ' 
                  : 'ส่งคำขอเบิกสารเคมีล่วงหน้า ระบุปริมาณและวัตถุประสงค์เพื่อรอรับสาร'}
              </p>
            </div>
            <span className="text-xs text-cyan-600 dark:text-cyan-400 font-bold flex items-center gap-1 mt-6">
              {!isLoggedIn ? 'เปิดสแกนเนอร์ QR' : userRole === 'staff' ? 'จัดการคำขอเบิก' : 'สร้างคำขอเบิกสาร'} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          {/* Card 3: Scanner or Search */}
          <Link 
            href={userRole === 'staff' || userRole === 'superadmin' ? '/scanner' : '/search'}
            className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-blue-500/60 dark:hover:border-blue-500/60 p-6 rounded-3xl transition-all hover:-translate-y-1 group flex flex-col justify-between shadow-sm hover:shadow-xl"
          >
            <div>
              <div className="w-12 h-12 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/60 rounded-2xl flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4 group-hover:scale-110 transition-transform">
                {userRole === 'staff' || userRole === 'superadmin' ? <Camera size={24} /> : <Search size={24} />}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-300 transition-colors">
                {userRole === 'staff' || userRole === 'superadmin' ? 'Smart QR Stock Deduction' : 'ค้นหาสารเคมี & SDS 50+ รายการ'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {userRole === 'staff' || userRole === 'superadmin'
                  ? 'สแกน QR Code ตัดสต๊อกสารเคมีแบบ Real-time พร้อมบันทึกผู้เบิกและวัตถุประสงค์ลง Audit Trail'
                  : 'สืบค้นสารเคมีในระบบ ดูโครงสร้างโมเลกุล จุดเดือด ความหนาแน่น และข้อควรระวัง GHS'}
              </p>
            </div>
            <span className="text-xs text-blue-600 dark:text-blue-400 font-bold flex items-center gap-1 mt-6">
              {userRole === 'staff' || userRole === 'superadmin' ? 'เปิดกล้องสแกน' : 'ค้นหาสารเคมี'} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

          {/* Card 4: Help & Support or Admin Console */}
          <Link 
            href={userRole === 'superadmin' ? '/superadmin' : (userRole === 'staff' ? '/admin' : '/help')}
            className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 hover:border-purple-500/60 dark:hover:border-purple-500/60 p-6 rounded-3xl transition-all hover:-translate-y-1 group flex flex-col justify-between shadow-sm hover:shadow-xl"
          >
            <div>
              <div className="w-12 h-12 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/60 rounded-2xl flex items-center justify-center text-purple-600 dark:text-purple-400 mb-4 group-hover:scale-110 transition-transform">
                {userRole === 'superadmin' ? <ShieldCheck size={24} /> : (userRole === 'staff' ? <ShieldAlert size={24} /> : <BookOpen size={24} />)}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-300 transition-colors">
                {userRole === 'superadmin' 
                  ? 'ศูนย์ควบคุมหลังบ้าน Superadmin' 
                  : (userRole === 'staff' ? 'คลังแล็บ & ตรวจตู้สารเคมี' : 'ศูนย์ช่วยเหลือ & ติดต่อเจ้าหน้าที่')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {userRole === 'superadmin'
                  ? 'ควบคุมและแก้ไขห้องแล็บทั้งหมด มอบหมายสิทธิ์เจ้าหน้าที่ และตอบรับคำร้องช่วยเหลือ'
                  : (userRole === 'staff' ? 'จัดการสารเคมีในแล็บที่รับผิดชอบ ตรวจจับสารขัดแย้งในตู้ และดูประวัติ Audit Trail' : 'คู่มือ SOP ความปลอดภัย, สายด่วนฉุกเฉิน, และแจ้งคำร้องต่อแอดมิน')}
              </p>
            </div>
            <span className="text-xs text-purple-600 dark:text-purple-400 font-bold flex items-center gap-1 mt-6">
              {userRole === 'superadmin' ? 'เข้าสู่ระบบหลังบ้าน' : (userRole === 'staff' ? 'เข้าสู่ศูนย์คลัง' : 'ไปยังศูนย์ช่วยเหลือ')} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>

        </div>

      </div>

    </main>
  );
}
