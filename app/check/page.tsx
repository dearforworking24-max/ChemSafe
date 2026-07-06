"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Beaker, ArrowRight, AlertTriangle, CheckCircle, Info, Database, Loader2 } from 'lucide-react';

export default function CheckPage() {
  const [chemicals, setChemicals] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [chem1Id, setChem1Id] = useState("");
  const [chem2Id, setChem2Id] = useState("");
  const [result, setResult] = useState<any | null | 'NOT_FOUND'>(null);
  const [isChecking, setIsChecking] = useState(false);

  // ดึงข้อมูลสารเคมีจาก Database มาใส่ใน Dropdown
  useEffect(() => {
    const fetchChemicals = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('chemicals')
        .select('*')
        .order('name_th');
      
      if (!error && data) {
        setChemicals(data);
      }
      setIsLoading(false);
    };
    fetchChemicals();
  }, []);

  // ฟังก์ชันตรวจสอบความเข้ากัน
  const handleCheck = () => {
    if (!chem1Id || !chem2Id) return;
    setIsChecking(true);
    setResult(null);

    // หน่วงเวลา 1 วินาที ให้ดูเหมือนระบบกำลังประมวลผล
    setTimeout(() => {
      const chem1 = chemicals.find(c => c.id === chem1Id);
      const chem2 = chemicals.find(c => c.id === chem2Id);

      if (!chem1 || !chem2) {
        setResult('NOT_FOUND');
        setIsChecking(false);
        return;
      }

      // วิเคราะห์จากระดับความเสี่ยง (Risk Level)
      let dangerLevel = 'ปลอดภัย';
      let description = `สารเคมี ${chem1.name_th} (${chem1.formula}) และ ${chem2.name_th} (${chem2.formula}) คาดว่าสามารถจัดเก็บและใช้งานร่วมกันได้ในสภาวะปกติ`;

      if (chem1.risk_level === 'ความเสี่ยงสูง' && chem2.risk_level === 'ความเสี่ยงสูง') {
        dangerLevel = 'อันตรายร้ายแรง';
        description = `⚠️ ห้ามผสมหรือจัดเก็บใกล้กัน! สารเคมีที่มีความเสี่ยงสูง 2 ชนิด (${chem1.name_th} และ ${chem2.name_th}) อาจทำปฏิกิริยารุนแรง เกิดความร้อนสูง ระเบิด หรือปล่อยก๊าซพิษเฉียบพลันได้`;
      } else if (chem1.risk_level === 'ความเสี่ยงสูง' || chem2.risk_level === 'ความเสี่ยงสูง') {
        dangerLevel = 'เฝ้าระวัง';
        description = `ควรระมัดระวังเป็นพิเศษ เนื่องจากมีสารตั้งต้นที่มีความเสี่ยงสูงอย่างน้อย 1 ชนิด (${chem1.risk_level === 'ความเสี่ยงสูง' ? chem1.name_th : chem2.name_th}) ควรทำการทดลองในตู้ดูดควัน (Fume Hood) และสวมอุปกรณ์ป้องกัน`;
      }

      setResult({
        dangerLevel,
        resultDescription: description
      });
      setIsChecking(false);
    }, 1000);
  };

  return (
    <main className="min-h-screen bg-[#050505] text-slate-200 p-8 flex flex-col items-center">
      <div className="max-w-3xl w-full mt-10">
        
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-blue-950/50 text-blue-500 border border-blue-900/50 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
            <Database size={16} />
            Real-time Compatibility Engine
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">ตรวจสอบความเข้ากันของสารเคมี</h1>
          <p className="text-slate-400">เลือกลายชื่อสารเคมี 2 ชนิด แล้วระบบจะวิเคราะห์ความเสี่ยงเมื่อนำมาผสมกัน</p>
        </div>

        {/* กล่องเลือกสารเคมี */}
        <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 mb-6 shadow-xl">
          <div className="flex items-center gap-2 mb-6">
            <Beaker size={20} className="text-green-500" />
            <h2 className="text-lg font-semibold text-slate-200">เลือกสารเคมีจากฐานข้อมูล</h2>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
            {/* Dropdown 1 */}
            <div className="w-full">
              <label className="block text-sm text-slate-400 mb-2">สารเคมีที่ 1</label>
              <select 
                value={chem1Id}
                onChange={(e) => { setChem1Id(e.target.value); setResult(null); }}
                disabled={isLoading}
                className="w-full bg-[#111] border border-slate-700 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-green-600 appearance-none disabled:opacity-50"
              >
                <option value="">{isLoading ? "กำลังโหลดข้อมูล..." : "-- เลือกสารเคมี --"}</option>
                {chemicals.map(c => (
                  <option key={c.id} value={c.id} disabled={c.id === chem2Id}>
                    {c.name_th} ({c.formula})
                  </option>
                ))}
              </select>
            </div>

            {/* ลูกศร */}
            <div className="hidden md:flex mt-6 w-12 h-12 bg-slate-800/50 rounded-full items-center justify-center shrink-0">
              <ArrowRight size={20} className="text-slate-500" />
            </div>

            {/* Dropdown 2 */}
            <div className="w-full">
              <label className="block text-sm text-slate-400 mb-2">สารเคมีที่ 2</label>
              <select 
                value={chem2Id}
                onChange={(e) => { setChem2Id(e.target.value); setResult(null); }}
                disabled={isLoading}
                className="w-full bg-[#111] border border-slate-700 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-green-600 appearance-none disabled:opacity-50"
              >
                <option value="">{isLoading ? "กำลังโหลดข้อมูล..." : "-- เลือกสารเคมี --"}</option>
                {chemicals.map(c => (
                  <option key={c.id} value={c.id} disabled={c.id === chem1Id}>
                    {c.name_th} ({c.formula})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button 
            onClick={handleCheck}
            disabled={!chem1Id || !chem2Id || isChecking}
            className="w-full bg-slate-800 hover:bg-green-700 disabled:bg-slate-900 disabled:text-slate-600 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
          >
            {isChecking ? (
              <><Loader2 size={18} className="animate-spin" /> กำลังประมวลผล...</>
            ) : (
              <><Beaker size={18} /> ตรวจสอบความเข้ากัน</>
            )}
          </button>
        </div>

        {/* พื้นที่แสดงผลลัพธ์ */}
        <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl min-h-[200px] flex items-center justify-center p-8 text-center transition-all">
          
          {!result && !isChecking && (
            <div className="flex flex-col items-center text-slate-500">
              <div className="w-16 h-16 bg-slate-900 rounded-2xl flex items-center justify-center mb-4 border border-slate-800">
                <Beaker size={32} className="text-slate-700" />
              </div>
              <h3 className="text-lg font-medium text-slate-300 mb-1">เลือกสารเคมีเพื่อตรวจสอบ</h3>
              <p className="text-sm">ผลลัพธ์การวิเคราะห์จะแสดงที่นี่</p>
            </div>
          )}

          {result && result !== 'NOT_FOUND' && (
            <div className="w-full text-left animate-in fade-in duration-300">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border mb-6 ${
                result.dangerLevel === 'อันตรายร้ายแรง' ? 'bg-red-950/50 border-red-900 text-red-500' :
                result.dangerLevel === 'เฝ้าระวัง' ? 'bg-yellow-950/50 border-yellow-900 text-yellow-500' :
                'bg-green-950/50 border-green-900 text-green-500'
              }`}>
                {result.dangerLevel === 'ปลอดภัย' ? <CheckCircle size={20} /> : <AlertTriangle size={20} />}
                <span className="font-bold">{result.dangerLevel}</span>
              </div>
              
              <h3 className="text-xl font-bold text-white mb-2">ผลลัพธ์การวิเคราะห์:</h3>
              <p className="text-slate-300 leading-relaxed text-lg bg-[#111] p-6 rounded-xl border border-slate-800">
                {result.resultDescription}
              </p>
            </div>
          )}

        </div>

      </div>
    </main>
  );
}