"use client";

import { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { supabase } from '@/lib/supabase';
import ChemicalCard from '@/components/ChemicalCard';
import { Camera, Loader2, AlertCircle, RefreshCw, Lock, LogIn, CheckCircle, Database } from 'lucide-react';
import Link from 'next/link';

export default function ScannerPage() {
  //   State สำหรับจัดการสิทธิ์ผู้ใช้งาน (RBAC)
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  // State เดิมของระบบสแกน
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [chemical, setChemical] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  //  State สำหรับตัดสต๊อก
  const [useAmount, setUseAmount] = useState<number | ''>('');
  const [isDeducting, setIsDeducting] = useState(false);
  const [deductSuccess, setDeductSuccess] = useState(false);

  //  ตรวจสอบสิทธิ์เมื่อโหลดหน้าเว็บ
  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      const parsedSession = JSON.parse(userSession);
      // 📌 แก้ตรงนี้: เปลี่ยน 'lab_user' เป็น 'member' ให้ตรงกับตอน Login
      if (parsedSession.role === 'admin' || parsedSession.role === 'member') {
        setIsAuthorized(true);
        setUserRole(parsedSession.role);
      }
    }
    setAuthChecking(false);
  }, []);

  //  เปิดกล้องเมื่อผู้ใช้มีสิทธิ์และยังไม่ได้สแกนเจออะไร
  useEffect(() => {
    if (!isAuthorized || scanResult) return;

    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      false
    );

    function onScanSuccess(decodedText: string) {
      scanner.clear();
      setScanResult(decodedText);
      fetchChemicalData(decodedText);
    }

    scanner.render(onScanSuccess, (err) => { /* Ignore errors */ });

    return () => {
      scanner.clear().catch(error => console.error("Failed to clear scanner", error));
    };
  }, [isAuthorized, scanResult]);

  const fetchChemicalData = async (scannedText: string) => {
    setIsLoading(true);
    setError(null);
    setDeductSuccess(false);
    setUseAmount('');
    
    // ค้นหาข้อมูลสารเคมี
    const { data, error } = await supabase
      .from('chemicals')
      .select('*')
      .or(`cas_number.eq.${scannedText},name_th.eq.${scannedText},name_en.ilike.${scannedText}`)
      .limit(1);

    if (data && data.length > 0) {
       const chem = data[0];
       setChemical({
         id: chem.id,
         nameTH: chem.name_th,
         nameEN: chem.name_en || '-',
         formula: chem.formula,
         cas: chem.cas_number || '-',
         riskLevel: chem.risk_level,
         quantity: chem.quantity || 0,
         unit: chem.unit || 'ml',
         description: chem.description || '' // ส่งต่อให้การ์ด
       });
    } else {
       setError(`ไม่พบสารเคมีที่ตรงกับข้อมูล: ${scannedText}`);
    }
    setIsLoading(false);
  };

  //  ฟังก์ชันบันทึกการเบิกใช้ ตัดสต๊อกจริง และเก็บประวัติลง Database
  const handleDeductStock = async () => {
    if (!useAmount || Number(useAmount) <= 0) {
      alert("กรุณาระบุจำนวนที่ต้องการเบิกใช้งานให้ถูกต้อง");
      return;
    }
    
    if (Number(useAmount) > chemical.quantity) {
      alert(`เบิกเกินจำนวน! สต๊อกมีเพียง ${chemical.quantity} ${chemical.unit}`);
  return;
}

    setIsDeducting(true);
    const newQuantity = Number((chemical.quantity - Number(useAmount)).toFixed(2));

    // 1. อัปเดตข้อมูลจำนวนคงเหลือขึ้น Supabase (ตาราง chemicals)
    const { error: updateError } = await supabase
      .from('chemicals')
      .update({ quantity: newQuantity })
      .eq('id', chemical.id);

    if (updateError) {
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล ไม่สามารถตัดสต๊อกได้");
    } else {
      
      // 📌 2. บันทึกประวัติลงตาราง usage_logs (สิ่งที่เราเพิ่มเข้ามาใหม่)
      await supabase.from('usage_logs').insert([{
        chemical_name: chemical.nameTH,
        amount: Number(useAmount),
        unit: chemical.unit,
        action_by: userRole || 'Lab User' // บันทึกว่าใครเป็นคนเบิก (Admin หรือ Lab User)
      }]);

      // 3. อัปเดตสำเร็จ โชว์ยอดใหม่บนหน้าจอ
      setChemical({ ...chemical, quantity: newQuantity });
      setDeductSuccess(true);
      setUseAmount('');
      
      // ปิดกล่องแจ้งเตือนความสำเร็จใน 3 วินาที
      setTimeout(() => setDeductSuccess(false), 3000);
    }
    setIsDeducting(false);
  };

  const resetScanner = () => {
     window.location.reload(); 
  };

  // ⏳ หน้าจอกำลังตรวจสอบสิทธิ์
  if (authChecking) {
    return <main className="min-h-screen bg-[#050505] flex items-center justify-center"><Loader2 className="animate-spin text-green-500" size={40} /></main>;
  }

  //  หน้าจอปฏิเสธการเข้าถึง (สำหรับ Guest)
  if (!isAuthorized) {
    return (
      <main className="min-h-screen flex flex-col relative z-10 p-6 items-center justify-center">
        <div className="bg-[#0a0a0a]/80 backdrop-blur-md border border-slate-800 p-10 rounded-[2rem] max-w-md w-full text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-orange-500"></div>
          <div className="w-20 h-20 bg-red-950/30 border border-red-900/50 rounded-2xl flex items-center justify-center mx-auto mb-6 text-red-500">
            <Lock size={32} />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">จำกัดการเข้าถึง</h2>
          <p className="text-slate-400 text-sm mb-8 leading-relaxed">
            ระบบสแกนและจัดการคลังสารเคมีนี้ สงวนสิทธิ์เฉพาะ <b>เจ้าหน้าที่แล็บ (Lab User)</b> และ <b>ผู้ดูแลระบบ (Admin)</b> เท่านั้น
          </p>
          <Link href="/admin/login" className="bg-slate-800 hover:bg-slate-700 text-white w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
            <LogIn size={18} /> เข้าสู่ระบบเพื่อใช้งาน
          </Link>
        </div>
      </main>
    );
  }

  //  หน้าจอสำหรับผู้มีสิทธิ์ใช้งานจริง
  return (
    <main className="min-h-screen text-slate-200 p-8 flex flex-col items-center relative z-10">
      <div className="max-w-2xl w-full">
        
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-950/30 rounded-full border border-blue-900/50 text-blue-500 mb-4 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <Camera size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">สแกนเบิกสารเคมี</h1>
          <p className="text-slate-400">สถานะผู้ใช้งาน: <span className="text-green-400 font-bold uppercase">{userRole}</span></p>
        </div>

        {/* พื้นที่สำหรับกล้อง */}
        {!scanResult && (
          <div className="bg-[#0a0a0a]/80 backdrop-blur-md border border-slate-800 rounded-3xl p-4 overflow-hidden shadow-2xl">
            <div id="reader" className="w-full rounded-2xl overflow-hidden [&_video]:rounded-2xl [&_#reader__dashboard_section_csr]:hidden"></div>
          </div>
        )}

        {/* พื้นที่แสดงผลลัพธ์ */}
        {scanResult && (
          <div className="animate-in fade-in zoom-in duration-500 mt-4">
            
            <div className="flex justify-between items-center mb-6 bg-[#111] border border-slate-800 p-4 rounded-xl">
              <div>
                <p className="text-xs text-slate-500 mb-1">ผลการสแกนรหัส</p>
                <p className="text-lg font-mono font-bold text-green-400">{scanResult}</p>
              </div>
              <button onClick={resetScanner} className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg transition-colors text-sm">
                <RefreshCw size={16} /> สแกนใหม่
              </button>
            </div>

            {isLoading && (
              <div className="flex flex-col items-center py-12 text-blue-500">
                <Loader2 size={40} className="animate-spin mb-4" />
                <p>กำลังค้นหาข้อมูลในคลัง...</p>
              </div>
            )}

            {!isLoading && chemical && (
               <div className="space-y-6">
                 {/* แสดงการ์ดข้อมูลสารเคมี */}
                 <ChemicalCard chemical={chemical} isLoggedIn={true} />

                 {/*  ส่วนตัดยอดสต๊อก */}
                 <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl p-6 shadow-xl">
                   <div className="flex items-center gap-2 mb-4 text-emerald-500">
                     <Database size={20} />
                     <h3 className="text-lg font-bold text-white">บันทึกการเบิกใช้งาน</h3>
                   </div>
                   
                   <div className="flex flex-col sm:flex-row gap-4 items-end">
                     <div className="w-full">
                       <label className="block text-sm text-slate-400 mb-2">จำนวนที่ต้องการเบิก ({chemical.unit})</label>
                       <input 
                         type="number" 
                         min="0"
                         step="0.1"
                         value={useAmount}
                         onChange={(e) => setUseAmount(e.target.value ? Number(e.target.value) : '')}
                         placeholder="ระบุจำนวน..."
                         className="w-full bg-[#111] border border-slate-700 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-emerald-600 transition-colors"
                       />
                     </div>
                     <button 
                       onClick={handleDeductStock}
                       disabled={isDeducting || !useAmount}
                       className="w-full sm:w-auto shrink-0 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white py-3 px-6 rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                     >
                       {isDeducting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                       ยืนยันการเบิก
                     </button>
                   </div>

                   {/* แจ้งเตือนเมื่อตัดสต๊อกสำเร็จ */}
                   {deductSuccess && (
                     <div className="mt-4 bg-emerald-950/30 border border-emerald-900/50 text-emerald-400 px-4 py-3 rounded-lg text-sm flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                       <CheckCircle size={16} /> ตัดยอดสต๊อกเรียบร้อยแล้ว ยอดคงเหลือล่าสุดคือ {chemical.quantity} {chemical.unit}
                     </div>
                   )}
                 </div>
               </div>
            )}

            {!isLoading && error && (
               <div className="bg-red-950/30 border border-red-900/50 rounded-2xl p-8 text-center text-red-400 flex flex-col items-center">
                 <AlertCircle size={48} className="mb-4 text-red-500 opacity-50" />
                 <h3 className="text-xl font-bold mb-2">ไม่พบข้อมูล</h3>
                 <p className="text-sm">{error}</p>
                 <p className="text-xs text-slate-500 mt-4">รหัสที่สแกนอาจไม่มีในคลัง หรือพิมพ์ฉลากผิดพลาด</p>
               </div>
            )}

          </div>
        )}

      </div>
    </main>
  );
}