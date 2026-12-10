"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { hybridDB } from '@/lib/supabase';
import { Laboratory, RequisitionItem } from '@/lib/multi-lab-engine';
import { ChemicalItem } from '@/lib/chemical-engine';

export default function PrintRequisitionSheetPage() {
  const params = useParams();
  const reqId = String(params?.id || '');

  const [req, setReq] = useState<RequisitionItem | null>(null);
  const [lab, setLab] = useState<Laboratory | null>(null);
  const [chem, setChem] = useState<ChemicalItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    async function loadSheet() {
      const raw = localStorage.getItem('chemSafeUser');
      if (!raw) {
        setAccessDenied(true);
        setIsLoading(false);
        return;
      }

      try {
        const parsed = JSON.parse(raw);
        if (parsed.role === 'superadmin') {
          setAccessDenied(true);
          setIsLoading(false);
          return;
        }
        const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids)
          ? parsed.assigned_lab_ids
          : [];

        const [allReqs, allLabs, allChems] = await Promise.all([
          hybridDB.getRequisitions(),
          hybridDB.getLabs(),
          hybridDB.getChemicals(),
        ]);

        const foundReq = allReqs.find(r => r.id === reqId || r.requisition_no === reqId) || null;
        if (!foundReq) {
          setAccessDenied(true);
          setIsLoading(false);
          return;
        }

        const isStaffOfLab = parsed.role === 'staff' && assignedIds.includes(foundReq.lab_id);
        const isOwnRequest =
          parsed.role === 'student' &&
          assignedIds.includes(foundReq.lab_id) &&
          foundReq.requester_email.toLowerCase() === String(parsed.email || '').toLowerCase();

        if (!isStaffOfLab && !isOwnRequest) {
          setAccessDenied(true);
          setIsLoading(false);
          return;
        }

        setReq(foundReq);
        setLab(allLabs.find(l => l.id === foundReq.lab_id) || null);
        setChem(allChems.find(c => c.id === foundReq.chemical_id) || null);
      } catch {
        setAccessDenied(true);
      } finally {
        setIsLoading(false);
      }
    }

    loadSheet();
  }, [reqId]);

  if (isLoading) {
    return <div className="p-12 text-center text-sm font-bold">กำลังจัดเตรียมใบคำขอเบิกสารเคมีขนาด A4...</div>;
  }

  if (accessDenied || !req) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-red-600 font-bold">ไม่พบใบเบิกสารเคมี หรือคุณไม่มีสิทธิ์เข้าถึงเอกสารของห้องแล็บนี้</p>
        <Link href="/requisitions" className="text-emerald-700 underline text-xs font-bold">
          กลับหน้ารายการขอเบิกสารเคมี
        </Link>
      </div>
    );
  }

  const statusText =
    req.status === 'dispensed'
      ? 'อนุมัติและจ่ายสารเคมีเรียบร้อยแล้ว'
      : req.status === 'approved'
      ? 'อนุมัติแล้ว (รอรับสารที่ห้องปฏิบัติการ)'
      : req.status === 'rejected'
      ? `ไม่อนุมัติ (${req.rejection_reason || 'ไม่ระบุเหตุผล'})`
      : 'รอผู้ดูแลห้องปฏิบัติการพิจารณาอนุมัติ';

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white py-6 print:py-0 px-4 print:px-0 text-black font-sans">
      {/* Screen Toolbar */}
      <div className="max-w-[210mm] mx-auto mb-4 flex items-center justify-between bg-white border border-slate-300 rounded-xl p-3 shadow-xs print:hidden">
        <Link
          href="/requisitions"
          className="text-xs font-bold text-slate-700 hover:text-black flex items-center gap-1.5"
        >
          <ArrowLeft size={15} /> กลับหน้ารายการเบิกสารเคมี
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="bg-[#149b5f] hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
        >
          <Printer size={15} /> พิมพ์ใบเบิกสารเคมี A4 / บันทึก PDF
        </button>
      </div>

      {/* Official A4 Requisition Sheet */}
      <div className="max-w-[210mm] mx-auto bg-white border border-slate-300 print:border-none shadow-md print:shadow-none p-8 md:p-10 print:p-6 space-y-6">
        {/* Letterhead */}
        <div className="border-b-2 border-black pb-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-black" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                ChemSafe Official Chemical Requisition Form
              </span>
            </div>
            <h1 className="text-lg md:text-xl font-black text-black">
              {lab?.organization || 'หน่วยงานห้องปฏิบัติการวิทยาศาสตร์'}
            </h1>
            <h2 className="text-sm font-bold text-slate-800">
              แบบฟอร์มคำขอเบิกใช้และอนุมัติจ่ายสารเคมีประจำห้องปฏิบัติการ
            </h2>
          </div>

          <div className="border border-black px-4 py-2 text-right text-xs shrink-0">
            <p className="font-mono font-black text-sm">{req.requisition_no}</p>
            <p className="text-[11px] text-slate-700">
              วันที่ยื่นคำขอ: {new Date(req.created_at).toLocaleDateString('th-TH')}
            </p>
          </div>
        </div>

        {/* Requester & Laboratory Details */}
        <div className="grid grid-cols-2 gap-4 border border-black p-4 text-xs">
          <div className="space-y-1.5">
            <p><strong>ชื่อผู้ขอเบิกสารเคมี:</strong> {req.requester_name}</p>
            <p><strong>อีเมลผู้ขอเบิก:</strong> <span className="font-mono">{req.requester_email}</span></p>
            <p><strong>วัตถุประสงค์การนำไปใช้:</strong> {req.purpose || '-'}</p>
          </div>
          <div className="space-y-1.5">
            <p><strong>ห้องปฏิบัติการเจ้าของคลัง:</strong> {lab ? `${lab.lab_code} - ${lab.name_th}` : req.lab_name}</p>
            <p><strong>อาคาร / ห้อง:</strong> {lab ? `${lab.building} (${lab.room_number})` : '-'}</p>
            <p><strong>คณะ / สาขาวิชา:</strong> {lab?.department || '-'}</p>
          </div>
        </div>

        {/* Requested Chemical Table */}
        <table className="w-full border-collapse border border-black text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-black px-3 py-2 text-center w-12">ลำดับ</th>
              <th className="border border-black px-3 py-2 text-left">รายการสารเคมีที่ขอเบิก</th>
              <th className="border border-black px-3 py-2 text-center">สูตรเคมี / CAS</th>
              <th className="border border-black px-3 py-2 text-center">ระดับความเสี่ยง</th>
              <th className="border border-black px-3 py-2 text-right">ปริมาณที่ขอเบิก</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black px-3 py-3 text-center font-mono">1</td>
              <td className="border border-black px-3 py-3">
                <strong className="block">{req.chemical_name}</strong>
                {chem?.name_en && <span className="text-[11px] text-slate-600">{chem.name_en}</span>}
              </td>
              <td className="border border-black px-3 py-3 text-center font-mono">
                <strong className="block">{req.chemical_formula}</strong>
                {chem?.cas_number && <span className="text-[11px] text-slate-600">{chem.cas_number}</span>}
              </td>
              <td className="border border-black px-3 py-3 text-center">
                {chem?.risk_level || '-'}
              </td>
              <td className="border border-black px-3 py-3 text-right font-mono font-black text-sm">
                {req.amount_requested.toLocaleString()} {req.unit}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Safety & PPE Compliance Box */}
        <div className="border border-black p-4 text-xs space-y-2 bg-slate-50/60">
          <p className="font-bold">ข้อกำหนดความปลอดภัยและอุปกรณ์ป้องกันส่วนบุคคล (PPE) ที่ผู้เบิกต้องปฏิบัติตาม:</p>
          <p>
            <strong>อุปกรณ์ PPE บังคับ:</strong>{' '}
            {chem?.ppe && chem.ppe.length > 0
              ? chem.ppe.join(', ')
              : 'เสื้อกาวน์ปฏิบัติการ, แว่นตานิรภัย, ถุงมือป้องกันสารเคมี'}
          </p>
          <p>
            <strong>ข้อควรระวังในการจัดเก็บและการกำจัดของเสีย:</strong>{' '}
            {chem?.storage_rules || 'ปฏิบัติตามคู่มือความปลอดภัยห้องปฏิบัติการอย่างเคร่งครัด'}
          </p>
        </div>

        {/* Approval Status */}
        <div className="border border-black p-3.5 text-xs flex items-center justify-between">
          <div>
            <strong>สถานะใบคำขอเบิก:</strong> {statusText}
          </div>
          {req.approved_by && (
            <div>
              <strong>ผู้พิจารณาอนุมัติ:</strong> {req.approved_by}
            </div>
          )}
        </div>

        {/* 3-Column Official Signatures */}
        <div className="pt-8 grid grid-cols-3 gap-6 text-xs text-center break-inside-avoid">
          <div className="space-y-6">
            <p>ลงชื่อ ..........................................</p>
            <p>({req.requester_name})</p>
            <p className="font-bold">ผู้ขอเบิกสารเคมี</p>
            <p>วันที่ ......../......../........</p>
          </div>
          <div className="space-y-6">
            <p>ลงชื่อ ..........................................</p>
            <p>({req.approved_by || '..........................................'})</p>
            <p className="font-bold">ผู้ดูแลห้องปฏิบัติการ / ผู้อนุมัติ</p>
            <p>วันที่ ......../......../........</p>
          </div>
          <div className="space-y-6">
            <p>ลงชื่อ ..........................................</p>
            <p>(..........................................)</p>
            <p className="font-bold">ผู้รับมอบสารเคมี</p>
            <p>วันที่ ......../......../........</p>
          </div>
        </div>
      </div>
    </div>
  );
}
