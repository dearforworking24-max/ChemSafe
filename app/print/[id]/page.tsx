"use client";

import { useEffect, useState } from 'react';
import { hybridDB } from '@/lib/supabase';
import { ChemicalItem } from '@/lib/chemical-engine';
import { useParams } from 'next/navigation';
import { Flame, Skull, AlertTriangle, Printer, Droplets, HeartPulse, Trees, Sparkles, Cylinder } from 'lucide-react';
import Link from 'next/link';

export default function PrintLabelPage() {
  const params = useParams();
  const [chemical, setChemical] = useState<ChemicalItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadChem() {
      const userSession = localStorage.getItem('chemSafeUser');
      if (!userSession) {
        setIsLoading(false);
        return;
      }
      try {
        const parsed = JSON.parse(userSession);
        const role = parsed.role || 'guest';
        if (role !== 'staff' && role !== 'superadmin') {
          setIsLoading(false);
          return;
        }
        const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];
        const items = await hybridDB.getChemicals();
        const found = items.find(
          c =>
            (c.id === params.id || c.cas_number === params.id) &&
            (role === 'superadmin' || (c.lab_id && assignedIds.includes(c.lab_id)))
        );
        if (found) {
          setChemical(found);
        }
      } catch (e) {}
      setIsLoading(false);
    }
    loadChem();
  }, [params.id]);

  if (isLoading) {
    return <div className="p-10 text-center font-bold">กำลังโหลดข้อมูลฉลากสารเคมี...</div>;
  }

  if (!chemical) {
    return (
      <div className="p-10 text-center">
        <p className="text-red-600 font-bold mb-4">ไม่พบข้อมูลสารเคมีที่ระบุ</p>
        <Link href="/search" className="text-blue-600 underline text-sm">กลับหน้ารายการสารเคมี</Link>
      </div>
    );
  }

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    chemical.cas_number || chemical.id
  )}`;

  const renderGhsIcon = (code: string) => {
    switch (code) {
      case 'flame':
        return { icon: <Flame size={22} className="-rotate-45 text-black" />, label: 'ไวไฟ' };
      case 'corrosive':
        return { icon: <Droplets size={22} className="-rotate-45 text-black" />, label: 'กัดกร่อน' };
      case 'skull':
        return { icon: <Skull size={22} className="-rotate-45 text-black" />, label: 'พิษเฉียบพลัน' };
      case 'exclamation':
        return { icon: <AlertTriangle size={22} className="-rotate-45 text-black" />, label: 'ระคายเคือง' };
      case 'health_hazard':
        return { icon: <HeartPulse size={22} className="-rotate-45 text-black" />, label: 'ภัยสุขภาพ' };
      case 'environment':
        return { icon: <Trees size={22} className="-rotate-45 text-black" />, label: 'ภัยสิ่งแวดล้อม' };
      case 'oxidizer':
        return { icon: <Sparkles size={22} className="-rotate-45 text-black" />, label: 'ออกซิไดซ์' };
      case 'gas_cylinder':
        return { icon: <Cylinder size={22} className="-rotate-45 text-black" />, label: 'ก๊าซความดัน' };
      default:
        return { icon: <AlertTriangle size={22} className="-rotate-45 text-black" />, label: code };
    }
  };

  const ghsList = Array.isArray(chemical.ghs_pictograms) ? chemical.ghs_pictograms : [];

  return (
    <main className="min-h-screen bg-slate-100 p-4 md:p-8 flex flex-col items-center justify-start font-sans text-black">
      
      {/* Print Controls (Hidden when printing) */}
      <div className="print:hidden mb-6 flex gap-4">
        <button
          onClick={() => window.print()}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2.5 rounded-xl flex items-center gap-2 font-bold shadow-lg transition-all"
        >
          <Printer size={18} /> สั่งพิมพ์ฉลาก (Print GHS Label)
        </button>
        <button
          onClick={() => window.close()}
          className="bg-slate-300 hover:bg-slate-400 text-slate-800 px-5 py-2.5 rounded-xl font-bold transition-all"
        >
          ปิดหน้านี้
        </button>
      </div>

      {/* Printable GHS Standard Label (10cm x 15cm formatted box) */}
      <div className="bg-white border-[3px] border-black p-6 w-[420px] min-h-[580px] relative shadow-2xl print:shadow-none print:border-black flex flex-col justify-between">
        
        {/* Header Section */}
        <div className="border-b-2 border-black pb-3 text-center">
          <div className="text-[10px] uppercase tracking-widest font-black text-slate-600 mb-0.5">
            CHEMSAFE LAB SAFETY IDENTIFIER
          </div>
          <h1 className="text-2xl font-black text-black leading-tight uppercase">
            {chemical.name_en || chemical.name_th}
          </h1>
          <h2 className="text-lg font-bold text-slate-800 mt-0.5">
            {chemical.name_th}
          </h2>
        </div>

        {/* Middle Details & QR Code */}
        <div className="py-3 space-y-2.5 flex-1">
          
          <div className="flex justify-between items-center border-b border-gray-300 pb-1.5 text-xs">
            <span className="font-bold text-gray-700">สูตรโมเลกุล (Formula):</span>
            <span className="text-base font-mono font-black text-black">{chemical.formula}</span>
          </div>

          <div className="flex justify-between items-center border-b border-gray-300 pb-1.5 text-xs">
            <span className="font-bold text-gray-700">CAS Registry No.:</span>
            <span className="text-base font-mono font-black text-black">{chemical.cas_number || '-'}</span>
          </div>

          <div className="flex justify-between items-center border-b border-gray-300 pb-1.5 text-xs">
            <span className="font-bold text-gray-700">ตำแหน่งจัดเก็บ (Location):</span>
            <span className="font-bold text-black">{chemical.storage_location}</span>
          </div>

          {chemical.lot_no && (
            <div className="flex justify-between items-center border-b border-gray-300 pb-1.5 text-xs">
              <span className="font-bold text-gray-700">Lot No. / วันหมดอายุ:</span>
              <span className="font-mono font-bold text-black">{chemical.lot_no} {chemical.expire_date ? `(EXP: ${chemical.expire_date})` : ''}</span>
            </div>
          )}

          <div className="flex justify-between items-center border-b border-gray-300 pb-1.5 text-xs">
            <span className="font-bold text-gray-700">วันที่พิมพ์ฉลาก:</span>
            <span className="font-bold text-black">{new Date().toLocaleDateString('th-TH')}</span>
          </div>

          {/* QR Code + NFPA Box */}
          <div className="flex items-center justify-between pt-2">
            <div className="text-center">
              <img
                src={qrUrl}
                alt="Chemical QR Code"
                className="w-24 h-24 border border-black p-1 mx-auto"
              />
              <span className="text-[9px] font-mono text-gray-600 block mt-1">
                สแกนตัดสต๊อก / ดู SOP
              </span>
            </div>

            {/* Mini NFPA Diamond */}
            <div className="text-center">
              <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                <div className="w-14 h-14 rotate-45 border-2 border-black grid grid-cols-2 grid-rows-2 overflow-hidden bg-white">
                  <div className="bg-red-600 flex items-center justify-center text-white font-black text-xs">
                    <span className="-rotate-45">{chemical.nfpa?.flammability ?? 0}</span>
                  </div>
                  <div className="bg-yellow-400 flex items-center justify-center text-black font-black text-xs">
                    <span className="-rotate-45">{chemical.nfpa?.instability ?? 0}</span>
                  </div>
                  <div className="bg-blue-600 flex items-center justify-center text-white font-black text-xs">
                    <span className="-rotate-45">{chemical.nfpa?.health ?? 0}</span>
                  </div>
                  <div className="bg-white flex items-center justify-center text-black font-black text-[10px]">
                    <span className="-rotate-45">{chemical.nfpa?.special || '-'}</span>
                  </div>
                </div>
              </div>
              <span className="text-[9px] font-bold text-gray-600 block mt-1">
                NFPA 704
              </span>
            </div>
          </div>

        </div>

        {/* GHS Pictograms Banner (Dynamic per Chemical) */}
        <div className="flex flex-wrap justify-center gap-4 py-3.5 border-t-2 border-black border-b-2 bg-slate-50">
          {ghsList.length > 0 ? (
            ghsList.map((code, idx) => {
              const item = renderGhsIcon(code);
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <div className="w-11 h-11 border-[2.5px] border-red-600 rotate-45 flex items-center justify-center bg-white shadow-xs">
                    {item.icon}
                  </div>
                  <span className="text-[9px] font-bold text-slate-700 mt-1">{item.label}</span>
                </div>
              );
            })
          ) : (
            <div className="flex items-center justify-center text-emerald-800 font-black border border-emerald-700 px-3 py-1 text-xs">
              ✅ สารทั่วไปไม่จำแนกอันตรายตาม GHS (NON-HAZARDOUS)
            </div>
          )}
        </div>

        {/* Warning & Instructions Footer */}
        <div className="pt-3 text-[10px] font-bold text-black text-center space-y-1">
          <p className={`uppercase text-xs font-black ${
            chemical.risk_level === 'ความเสี่ยงสูง' ? 'text-red-600' :
            chemical.risk_level === 'ความเสี่ยงปานกลาง' ? 'text-amber-700' : 'text-emerald-700'
          }`}>
            ระดับอันตราย: {chemical.risk_level}
          </p>
          <p className="text-gray-800 leading-snug">
            <strong>PPE:</strong> {Array.isArray(chemical.ppe) && chemical.ppe.length > 0 ? chemical.ppe.join(', ') : 'แว่นตานิรภัย ถุงมือยาง และเสื้อกาวน์ปฏิบัติการ'}
          </p>
          {chemical.storage_rules && (
            <p className="text-gray-600 leading-snug font-normal">
              <strong>การจัดเก็บ:</strong> {chemical.storage_rules}
            </p>
          )}
          <p className="text-[8px] text-gray-400 pt-1">
            ChemSafe Lab Inventory & Safety System • RSU Senior Project
          </p>
        </div>
        
      </div>

    </main>
  );
}