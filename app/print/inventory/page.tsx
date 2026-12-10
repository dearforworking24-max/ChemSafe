"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { hybridDB } from '@/lib/supabase';
import { Laboratory } from '@/lib/multi-lab-engine';
import {
  ChemicalItem,
  checkCabinetSafety,
  getEffectiveMinQuantity,
  isChemicalLowStock,
  getChemicalExpiryStatus,
} from '@/lib/chemical-engine';

export default function PrintInventoryReportPage() {
  const searchParams = useSearchParams();
  const labParam = searchParams.get('lab');

  const [lab, setLab] = useState<Laboratory | null>(null);
  const [chemicals, setChemicals] = useState<ChemicalItem[]>([]);
  const [preparerName, setPreparerName] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    async function loadReport() {
      const raw = localStorage.getItem('chemSafeUser');
      if (!raw) {
        setAccessDenied(true);
        setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(raw);
        if (parsed.role !== 'staff') {
          setAccessDenied(true);
          setIsLoading(false);
          return;
        }
        const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids)
          ? parsed.assigned_lab_ids
          : [];
        const targetLabId = labParam && assignedIds.includes(labParam)
          ? labParam
          : assignedIds[0] || '';

        if (!targetLabId) {
          setAccessDenied(true);
          setIsLoading(false);
          return;
        }

        setPreparerName(parsed.full_name || parsed.email || 'ผู้ดูแลห้องปฏิบัติการ');

        const [allLabs, labChems] = await Promise.all([
          hybridDB.getLabs(),
          hybridDB.getChemicals(targetLabId),
        ]);

        const foundLab = allLabs.find(l => l.id === targetLabId) || null;
        setLab(foundLab);
        setChemicals(labChems);
      } catch {
        setAccessDenied(true);
      } finally {
        setIsLoading(false);
      }
    }

    loadReport();
  }, [labParam]);

  if (isLoading) {
    return <div className="p-12 text-center text-sm font-bold">กำลังจัดเตรียมรายงานสรุปคลังสารเคมีขนาด A4...</div>;
  }

  if (accessDenied || !lab) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-red-600 font-bold">ไม่มีสิทธิ์เข้าถึงรายงานคลังสารเคมีของห้องปฏิบัติการนี้</p>
        <Link href="/login" className="text-emerald-700 underline text-xs font-bold">
          กลับหน้าหลัก
        </Link>
      </div>
    );
  }

  const highRiskCount = chemicals.filter(c => c.risk_level === 'ความเสี่ยงสูง').length;
  const lowStockCount = chemicals.filter(c => isChemicalLowStock(c)).length;
  const expiryCount = chemicals.filter(c => {
    const st = getChemicalExpiryStatus(c.expire_date, 30).status;
    return st === 'expired' || st === 'expiring_soon';
  }).length;
  const conflicts = checkCabinetSafety(chemicals);
  const printDateTh = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white py-6 print:py-0 px-4 print:px-0 text-black font-sans">
      {/* Screen-only Action Toolbar */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between bg-white border border-slate-300 rounded-xl p-3 shadow-xs print:hidden">
        <Link
          href="/admin"
          className="text-xs font-bold text-slate-700 hover:text-black flex items-center gap-1.5"
        >
          <ArrowLeft size={15} /> กลับหน้าจัดการคลังแล็บ
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-[#149b5f] hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
        >
          <Printer size={15} /> สั่งพิมพ์เอกสาร A4 / บันทึกเป็น PDF
        </button>
      </div>

      {/* A4 Official Document Sheet */}
      <div className="max-w-[210mm] mx-auto bg-white border border-slate-300 print:border-none shadow-md print:shadow-none p-8 md:p-10 print:p-6 space-y-6">
        {/* Official University / Organization Letterhead */}
        <div className="border-b-2 border-black pb-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-black" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                ChemSafe Laboratory Inventory &amp; Safety Report
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-black text-black">
              {lab.organization || 'หน่วยงานปฏิบัติการวิทยาศาสตร์'}
            </h1>
            <h2 className="text-sm font-bold text-slate-800">
              รายงานสรุปบัญชีคลังสารเคมีและความปลอดภัยประจำห้องปฏิบัติการ
            </h2>
          </div>

          <div className="text-right text-xs space-y-0.5 shrink-0">
            <p><strong>รหัสห้องแล็บ:</strong> <span className="font-mono">{lab.lab_code}</span></p>
            <p><strong>วันที่พิมพ์รายงาน:</strong> {printDateTh}</p>
            <p><strong>ผู้จัดทำรายงาน:</strong> {preparerName}</p>
          </div>
        </div>

        {/* Lab Metadata Box */}
        <div className="grid grid-cols-2 gap-3 border border-black p-3.5 text-xs bg-slate-50/50">
          <p><strong>ชื่อห้องปฏิบัติการ:</strong> {lab.name_th} ({lab.name_en})</p>
          <p><strong>คณะ / สาขา / หน่วยงาน:</strong> {lab.department || '-'}</p>
          <p><strong>อาคาร / สถานที่ตั้ง:</strong> {lab.building || '-'}</p>
          <p><strong>หมายเลขห้อง:</strong> {lab.room_number || '-'}</p>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-4 gap-2.5 text-center text-xs">
          <div className="border border-slate-400 p-2.5">
            <span className="block text-[11px] text-slate-600">รายการสารเคมีทั้งหมด</span>
            <strong className="text-base font-black font-mono">{chemicals.length} ชนิด</strong>
          </div>
          <div className="border border-slate-400 p-2.5">
            <span className="block text-[11px] text-slate-600">สารความเสี่ยงสูง</span>
            <strong className="text-base font-black font-mono">{highRiskCount} ชนิด</strong>
          </div>
          <div className="border border-slate-400 p-2.5">
            <span className="block text-[11px] text-slate-600">ต่ำกว่าเกณฑ์ขั้นต่ำ</span>
            <strong className="text-base font-black font-mono">{lowStockCount} ชนิด</strong>
          </div>
          <div className="border border-slate-400 p-2.5">
            <span className="block text-[11px] text-slate-600">หมดอายุ / ใกล้หมด (30 วัน)</span>
            <strong className="text-base font-black font-mono">{expiryCount} ชนิด</strong>
          </div>
        </div>

        {/* Storage Safety Check Line */}
        <div className="border border-slate-400 px-3 py-2 text-xs flex items-center justify-between">
          <span><strong>ผลการตรวจสอบความเข้ากันได้ของตู้จัดเก็บสารเคมี (NOAA CAMEO / GHS):</strong></span>
          <span className="font-bold">
            {conflicts.length === 0
              ? '✓ ผ่านเกณฑ์ความปลอดภัย ไม่พบสารอันตรายจัดเก็บขัดแย้งกันในตู้เดียว'
              : `⚠️ พบจุดเสี่ยงการจัดเก็บสารร่วมตู้ ${conflicts.length} จุด (ต้องดำเนินการแยกตู้)`}
          </span>
        </div>

        {/* Inventory Table */}
        <table className="w-full border-collapse border border-black text-[11px]">
          <thead>
            <tr className="bg-slate-100 border-b border-black">
              <th className="border border-black px-2 py-1.5 text-center w-9">ลำดับ</th>
              <th className="border border-black px-2 py-1.5 text-left">รายการสารเคมี</th>
              <th className="border border-black px-2 py-1.5 text-left">สูตร / CAS</th>
              <th className="border border-black px-2 py-1.5 text-center">ความเสี่ยง</th>
              <th className="border border-black px-2 py-1.5 text-right">คงเหลือ / ขั้นต่ำ</th>
              <th className="border border-black px-2 py-1.5 text-left">ตู้จัดเก็บ</th>
              <th className="border border-black px-2 py-1.5 text-center">วันหมดอายุ / สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {chemicals.length === 0 ? (
              <tr>
                <td colSpan={7} className="border border-black p-6 text-center text-slate-500">
                  ไม่มีรายการสารเคมีในห้องปฏิบัติการนี้
                </td>
              </tr>
            ) : (
              chemicals.map((chem, idx) => {
                const minQ = getEffectiveMinQuantity(chem);
                const isLow = isChemicalLowStock(chem);
                const exp = getChemicalExpiryStatus(chem.expire_date, 30);
                return (
                  <tr key={chem.id} className="break-inside-avoid">
                    <td className="border border-black px-2 py-1.5 text-center font-mono">{idx + 1}</td>
                    <td className="border border-black px-2 py-1.5">
                      <strong className="block">{chem.name_th}</strong>
                      <span className="text-[10px] text-slate-600">{chem.name_en}</span>
                    </td>
                    <td className="border border-black px-2 py-1.5 font-mono">
                      <span className="block font-bold">{chem.formula}</span>
                      <span className="text-[10px] text-slate-600">{chem.cas_number}</span>
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center">{chem.risk_level}</td>
                    <td className="border border-black px-2 py-1.5 text-right font-mono">
                      <strong className="block">
                        {chem.quantity.toLocaleString()} {chem.unit}
                      </strong>
                      <span className="text-[10px] text-slate-600">
                        (ขั้นต่ำ {minQ} {isLow ? '• ต่ำกว่าเกณฑ์' : ''})
                      </span>
                    </td>
                    <td className="border border-black px-2 py-1.5">{chem.storage_location || '-'}</td>
                    <td className="border border-black px-2 py-1.5 text-center font-mono text-[10px]">
                      {exp.status === 'expired'
                        ? `หมดอายุ (${chem.expire_date})`
                        : exp.status === 'expiring_soon'
                        ? `${exp.label}`
                        : chem.expire_date || '-'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Official Signature Block */}
        <div className="pt-8 grid grid-cols-2 gap-10 text-xs text-center break-inside-avoid">
          <div className="space-y-6">
            <p>ลงชื่อ .......................................................... ผู้จัดทำ / ผู้ดูแลห้องแล็บ</p>
            <p>({preparerName})</p>
            <p>วันที่ ........../........../..........</p>
          </div>
          <div className="space-y-6">
            <p>ลงชื่อ .......................................................... หัวหน้าภาควิชา / ผู้รับรอง</p>
            <p>(..........................................................)</p>
            <p>วันที่ ........../........../..........</p>
          </div>
        </div>
      </div>
    </div>
  );
}
