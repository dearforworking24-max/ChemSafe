"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { 
  Beaker, ShieldAlert, AlertTriangle, Search, 
  ArrowRight, Activity, TrendingUp, Package, Lock , BookOpen
} from 'lucide-react';
import Link from 'next/link';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend 
} from 'recharts';
import { Scan } from 'lucide-react';

 

export default function Home() {
  const [stats, setStats] = useState({ total: 0, highRisk: 0, mediumRisk: 0, lowRisk: 0, lowStock: 0 });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      setIsLoggedIn(true);
      fetchStats();
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchStats = async () => {
    const { data, error } = await supabase.from('chemicals').select('risk_level, quantity');
    if (!error && data) {
      setStats({
        total: data.length,
        highRisk: data.filter(c => c.risk_level === 'ความเสี่ยงสูง').length,
        mediumRisk: data.filter(c => c.risk_level === 'ความเสี่ยงปานกลาง').length,
        lowRisk: data.filter(c => c.risk_level === 'ความเสี่ยงต่ำ').length,
        lowStock: data.filter(c => (c.quantity || 0) <= 10).length
      });
    }
    setIsLoading(false);
  };

  const chartData = [
    { name: 'ความเสี่ยงสูง', value: stats.highRisk, color: '#ef4444' },
    { name: 'ความเสี่ยงปานกลาง', value: stats.mediumRisk, color: '#f59e0b' },
    { name: 'ความเสี่ยงต่ำ', value: stats.lowRisk, color: '#10b981' },
  ];

  //  ร 1: มุมมองของบุคคลทั่วไป (Guest Landing Page)
  if (!isLoading && !isLoggedIn) {
    return (
      <main className="min-h-screen bg-[#050505] relative overflow-hidden font-sans">
        
        {/* แสงออร่าพื้นหลัง */}
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-green-600/20 blur-[150px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-blue-600/10 blur-[150px] rounded-full pointer-events-none"></div>

        {/* --- Section 1: Hero (หน้าจอแรก) --- */}
        <div className="max-w-7xl mx-auto px-8 py-20 w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10 min-h-[80vh]">
          <div className="animate-in fade-in slide-in-from-left-10 duration-700">
            <div className="inline-flex items-center gap-2 bg-slate-900 text-slate-400 border border-slate-800 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
              <Lock size={14} /> โหมดบุคคลทั่วไป (Guest Mode)
            </div>
            <h1 className="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-6 leading-tight">
              ปลอดภัยทุกการทดลอง <br />ด้วย AI อัจฉริยะ
            </h1>
            <p className="text-lg text-slate-400 mb-10 max-w-xl leading-relaxed">
              ระบบฐานข้อมูลและผู้ช่วยตรวจสอบความปลอดภัยสารเคมี ค้นหาข้อมูล GHS, ประเมินความเสี่ยง, และตรวจสอบปฏิกิริยาการผสมได้แบบ Real-time
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/search" className="bg-green-600 hover:bg-green-500 text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-lg shadow-green-900/30 flex items-center gap-2">
                <Search size={20} /> ค้นหาสารเคมี
              </Link>
              <Link href="/check" className="bg-[#111] hover:bg-slate-800 border border-slate-800 text-white px-8 py-4 rounded-2xl font-bold transition-all flex items-center gap-2">
                <Activity size={20} /> ตรวจสอบการผสม
              </Link>
            </div>
          </div>

          <div className="hidden lg:block relative animate-in fade-in zoom-in duration-1000 delay-300">
            <div className="absolute inset-0 bg-gradient-to-tr from-green-500/20 to-transparent rounded-[3rem] blur-2xl transform rotate-6"></div>
            <img 
              src="https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80" 
              alt="Chemistry Lab" 
              className="relative z-10 w-full h-[500px] object-cover rounded-[3rem] border border-slate-800 shadow-2xl"
            />
            <div className="absolute -bottom-6 -left-6 bg-[#0a0a0a] border border-slate-800 p-4 rounded-2xl shadow-xl z-20 flex items-center gap-4">
              <div className="bg-green-950/50 p-3 rounded-xl border border-green-900/50 text-green-500"><ShieldAlert size={24} /></div>
              <div><p className="text-xs text-slate-400">ตรวจสอบโดยระบบ</p><p className="font-bold text-white">มาตรฐาน GHS</p></div>
            </div>
          </div>
        </div>

        {/* --- Section 2: ฟีเจอร์เด่น (เพิ่มใหม่) --- */}
        <div className="bg-[#0a0a0a] border-y border-slate-800/50 py-24 relative z-10">
          <div className="max-w-7xl mx-auto px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-bold text-white mb-4">ฟีเจอร์หลักของ ChemSafe</h2>
              <p className="text-slate-400">ยกระดับมาตรฐานความปลอดภัยในห้องปฏิบัติการด้วยเทคโนโลยีสมัยใหม่</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Card 1 */}
              <div className="bg-[#111] border border-slate-800 p-8 rounded-3xl hover:border-green-500/50 transition-colors group">
                <div className="bg-green-950/30 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border border-green-900/50 group-hover:bg-green-500/20 transition-colors">
                  <Scan size={28} className="text-green-500" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Smart QR Scanner</h3>
                <p className="text-slate-400 text-sm leading-relaxed">สแกนรหัส CAS หรือ QR Code ข้างขวดสารเคมีผ่านกล้องมือถือ เพื่อดึงข้อมูล GHS และข้อควรระวังในการใช้งานขึ้นมาทันที</p>
              </div>

              {/* Card 2 */}
              <div className="bg-[#111] border border-slate-800 p-8 rounded-3xl hover:border-blue-500/50 transition-colors group">
                <div className="bg-blue-950/30 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border border-blue-900/50 group-hover:bg-blue-500/20 transition-colors">
                  <Activity size={28} className="text-blue-500" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Compatibility Check</h3>
                <p className="text-slate-400 text-sm leading-relaxed">ระบบจำลองการผสมสารเคมี (Check Mix) ช่วยวิเคราะห์และแจ้งเตือนปฏิกิริยาอันตรายล่วงหน้า เพื่อป้องกันอุบัติเหตุในแล็บ</p>
              </div>

              {/* Card 3 */}
              <div className="bg-[#111] border border-slate-800 p-8 rounded-3xl hover:border-purple-500/50 transition-colors group">
                <div className="bg-purple-950/30 w-14 h-14 rounded-2xl flex items-center justify-center mb-6 border border-purple-900/50 group-hover:bg-purple-500/20 transition-colors">
                  <BookOpen size={28} className="text-purple-500" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Chemical Database</h3>
                <p className="text-slate-400 text-sm leading-relaxed">ฐานข้อมูลสารเคมีครบวงจร พร้อมรูปโครงสร้างโมเลกุล, วิธีปฐมพยาบาล, อุปกรณ์ PPE ที่จำเป็น และคำแนะนำการจัดเก็บที่ถูกต้อง</p>
              </div>
            </div>
          </div>
        </div>

      </main>
    );
  }

  //   2: มุมมองของ Admin (Dashboard กราฟวงกลม)
  return (
    <main className="min-h-screen bg-[#050505] text-slate-200 p-6 md:p-12 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-green-600/5 blur-[120px] rounded-full pointer-events-none"></div>
      
      <div className="max-w-7xl mx-auto relative z-10">
        <header className="mb-12">
          <div className="flex items-center gap-3 text-green-500 mb-2 font-mono text-sm tracking-widest">
            <Activity size={16} /> SYSTEM LIVE
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-white">Lab Command Center</h1>
          <p className="text-slate-500 mt-2">วิเคราะห์ภาพรวมคลังสารเคมีและความปลอดภัยแบบเรียลไทม์</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0a0a0a]/50 backdrop-blur-md border border-slate-800 p-8 rounded-[2.5rem] hover:border-slate-700 transition-all group">
              <div className="flex justify-between items-start mb-6">
                <div className="bg-slate-900 p-3 rounded-2xl text-slate-400 group-hover:text-white transition-colors">
                  <Package size={24} />
                </div>
                <TrendingUp size={20} className="text-green-500" />
              </div>
              <p className="text-slate-400 font-medium">คลังสารเคมีทั้งหมด</p>
              <div className="flex items-end gap-2 mt-2">
                <h2 className="text-5xl font-black text-white">{stats.total}</h2>
                <span className="text-slate-500 mb-2">SKUs</span>
              </div>
            </div>

            <div className="bg-[#0a0a0a]/50 backdrop-blur-md border border-red-900/20 p-8 rounded-[2.5rem] hover:border-red-900/40 transition-all group">
              <div className="flex justify-between items-start mb-6">
                <div className="bg-red-950/20 p-3 rounded-2xl text-red-500">
                  <ShieldAlert size={24} />
                </div>
              </div>
              <p className="text-red-400/70 font-medium">จุดเฝ้าระวังอันตราย</p>
              <div className="flex items-end gap-2 mt-2">
                <h2 className="text-5xl font-black text-red-500">{stats.highRisk}</h2>
                <span className="text-slate-500 mb-2">High Risk</span>
              </div>
            </div>

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link href="/search" className="bg-[#111] border border-slate-800 p-6 rounded-3xl flex flex-col items-center justify-center gap-3 hover:bg-slate-800 transition-all group">
                <Search className="text-slate-500 group-hover:text-green-400" />
                <span className="font-bold text-sm">ค้นหาข้อมูล</span>
              </Link>
              <Link href="/scanner" className="bg-[#111] border border-slate-800 p-6 rounded-3xl flex flex-col items-center justify-center gap-3 hover:bg-slate-800 transition-all group">
                <Beaker className="text-slate-500 group-hover:text-blue-400" />
                <span className="font-bold text-sm">สแกนรหัส</span>
              </Link>
              <Link href="/check" className="bg-[#111] border border-slate-800 p-6 rounded-3xl flex flex-col items-center justify-center gap-3 hover:bg-slate-800 transition-all group">
                <AlertTriangle className="text-slate-500 group-hover:text-yellow-400" />
                <span className="font-bold text-sm">ตรวจสอบผสม</span>
              </Link>
            </div>
          </div>

          <div className="bg-[#0a0a0a]/80 backdrop-blur-xl border border-slate-800 p-8 rounded-[2.5rem] flex flex-col h-full">
            <h3 className="text-xl font-bold text-white mb-6">สัดส่วนระดับความเสี่ยง</h3>
            <div className="flex-1 min-h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-800">
               <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>สถานะความสมบูรณ์ของสต๊อก</span>
                  <span className="text-green-500 font-bold">94%</span>
               </div>
               <div className="w-full bg-slate-900 h-1.5 rounded-full mt-2">
                  <div className="bg-green-500 h-full rounded-full w-[94%] shadow-[0_0_10px_#10b981]"></div>
               </div>
            </div>
          </div>

        </div>

        <div className="mt-12 bg-yellow-500/5 border border-yellow-500/20 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-yellow-500/20 p-3 rounded-2xl text-yellow-500 animate-pulse">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h4 className="font-bold text-white text-lg">รายการสต๊อกเร่งด่วน</h4>
              <p className="text-slate-400 text-sm">มีสารเคมี {stats.lowStock} รายการที่ใกล้หมดอายุหรือเหลือน้อยกว่า 10%</p>
            </div>
          </div>
          <Link href="/admin" className="bg-white text-black px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-slate-200 transition-all">
            จัดการสต๊อก <ArrowRight size={18} />
          </Link>
        </div>
        {/* แถบการแจ้งเตือนด่วนด้านล่าง */}
        <div className="mt-12 bg-yellow-500/5 border border-yellow-500/20 p-6 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-4">
        </div>

       
        <div className="mt-8 bg-gradient-to-r from-green-900/20 to-blue-900/20 border border-slate-800 p-6 md:p-8 rounded-3xl flex items-start gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><ShieldAlert size={150} /></div>
          
          <div className="bg-green-500/20 p-4 rounded-2xl text-green-400 shrink-0">
            <BookOpen size={32} />
          </div>
          <div className="relative z-10">
            <h3 className="text-xl font-bold text-white mb-2">💡 ChemSafe Tip of the Day</h3>
            <p className="text-slate-300 leading-relaxed max-w-3xl">
              "การจัดเก็บสารเคมี ไม่ควรเรียงตามตัวอักษร A-Z เด็ดขาด! เพราะสารเคมีที่เข้ากันไม่ได้ (Incompatible) เช่น กรดเข้มข้น และ สารไวไฟ อาจบังเอิญถูกวางไว้ใกล้กัน หากเกิดการรั่วไหลจะทำให้เกิดปฏิกิริยารุนแรง ควรจัดเก็บโดยแบ่งตาม **กลุ่มความเข้ากันได้ทางเคมี (Chemical Compatibility Group)** เสมอ"
            </p>
          </div>
        </div>

      </div>
    </main>
  );
}
