// app/print/[id]/page.tsx
"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useParams } from 'next/navigation';
import { Flame, Skull, AlertTriangle, Printer } from 'lucide-react';

export default function PrintLabelPage() {
  const params = useParams();
  const [chemical, setChemical] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchChemical();
  }, [params.id]);

  const fetchChemical = async () => {
    const { data, error } = await supabase
      .from('chemicals')
      .select('*')
      .eq('id', params.id)
      .single();

    if (!error && data) {
      setChemical(data);
    }
    setIsLoading(false);
    
    // สั่งเปิดหน้าต่างปริ้นท์อัตโนมัติเมื่อโหลดข้อมูลเสร็จ (หน่วงเวลาให้รูปขึ้นก่อนนิดนึง)
    if (data) {
       setTimeout(() => window.print(), 800);
    }
  };

  if (isLoading) return <div className="p-10">กำลังโหลดข้อมูลสำหรับพิมพ์...</div>;
  if (!chemical) return <div className="p-10">ไม่พบข้อมูลสารเคมี</div>;

  return (
    // ใส่ bg-white และ text-black บังคับให้เป็นสีสว่างสำหรับการปริ้นท์
    <main className="min-h-screen bg-slate-100 p-8 flex flex-col items-center justify-start font-sans">
      
      {/* ซ่อนปุ่มนี้เวลาปริ้นท์จริงด้วยคลาส print:hidden */}
      <div className="print:hidden mb-8 flex gap-4">
        <button onClick={() => window.print()} className="bg-blue-600 text-white px-6 py-2 rounded-lg flex items-center gap-2 font-bold shadow-lg">
          <Printer size={20} /> พิมพ์ฉลากอีกครั้ง
        </button>
        <button onClick={() => window.close()} className="bg-slate-300 text-slate-800 px-6 py-2 rounded-lg font-bold">
          ปิดหน้านี้
        </button>
      </div>

      {/* --- เริ่มต้นพื้นที่ฉลาก (ขนาดประมาณ 10x15 cm) --- */}
      <div className="bg-white border-[3px] border-black p-6 w-[400px] h-[550px] relative shadow-2xl print:shadow-none print:border-black flex flex-col justify-between">
        
        {/* แถบด้านบน */}
        <div className="border-b-2 border-black pb-4 text-center">
           <h1 className="text-3xl font-black text-black leading-tight uppercase">{chemical.name_en || chemical.name_th}</h1>
           <h2 className="text-xl font-bold text-gray-700 mt-1">{chemical.name_th}</h2>
        </div>

        {/* ข้อมูลตรงกลาง */}
        <div className="py-4 space-y-3 flex-1">
           <div className="flex justify-between items-end border-b border-gray-300 pb-2">
             <span className="text-sm font-bold text-gray-600">สูตรโมเลกุล (Formula)</span>
             <span className="text-xl font-mono font-black text-black">{chemical.formula}</span>
           </div>
           <div className="flex justify-between items-end border-b border-gray-300 pb-2">
             <span className="text-sm font-bold text-gray-600">CAS Number</span>
             <span className="text-xl font-mono font-black text-black">{chemical.cas_number || '-'}</span>
           </div>
           <div className="flex justify-between items-end border-b border-gray-300 pb-2">
             <span className="text-sm font-bold text-gray-600">วันที่พิมพ์ฉลาก</span>
             <span className="text-md font-bold text-black">{new Date().toLocaleDateString('th-TH')}</span>
           </div>
        </div>

        {/* สัญลักษณ์เตือนภัย GHS (คำนวณตามความเสี่ยง) */}
        <div className="flex justify-center gap-4 py-4 border-t-2 border-black border-b-2">
           {chemical.risk_level === 'ความเสี่ยงสูง' && (
             <>
               <div className="w-16 h-16 border-4 border-red-600 rotate-45 flex items-center justify-center p-1 bg-white">
                 <Skull size={32} className="-rotate-45 text-black" />
               </div>
               <div className="w-16 h-16 border-4 border-red-600 rotate-45 flex items-center justify-center p-1 bg-white">
                 <Flame size={32} className="-rotate-45 text-black" />
               </div>
             </>
           )}
           {chemical.risk_level === 'ความเสี่ยงปานกลาง' && (
             <div className="w-16 h-16 border-4 border-red-600 rotate-45 flex items-center justify-center p-1 bg-white">
               <AlertTriangle size={32} className="-rotate-45 text-black" />
             </div>
           )}
           {chemical.risk_level === 'ความเสี่ยงต่ำ' && (
             <div className="flex items-center justify-center text-green-700 font-bold border-2 border-green-700 px-4 py-2">
               ปลอดภัย (ใช้งานทั่วไป)
             </div>
           )}
        </div>

        {/* ข้อควรระวังและผู้รับผิดชอบ */}
        <div className="pt-4 text-xs font-bold text-black text-center">
           <p className="uppercase text-red-600 text-sm mb-1">{chemical.risk_level}</p>
           <p className="mb-2 text-gray-700">สวมอุปกรณ์ป้องกันส่วนบุคคลทุกครั้งก่อนใช้งาน ห้ามรับประทาน และเก็บให้พ้นมือเด็ก</p>
           <p className="text-[10px] text-gray-500 mt-4">พิมพ์โดยระบบ ChemSafe Intelligence</p>
        </div>
        
      </div>
      {/* --- จบพื้นที่ฉลาก --- */}

    </main>
  );
}