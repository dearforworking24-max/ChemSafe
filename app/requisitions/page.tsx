"use client";

import { useEffect, useState } from 'react';
import { hybridDB } from '@/lib/supabase';
import { RequisitionItem, Laboratory, ChemicalItem } from '@/lib/multi-lab-engine';
import { 
  FileSpreadsheet, Plus, CheckCircle, XCircle, Clock, 
  Search, ShieldAlert, ArrowRight, X, Save, Loader2, AlertCircle, PackageCheck, Printer
} from 'lucide-react';
import Link from 'next/link';

export default function RequisitionsPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

  const [requisitions, setRequisitions] = useState<RequisitionItem[]>([]);
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [chemicals, setChemicals] = useState<any[]>([]);
  const [selectedLabFilter, setSelectedLabFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'dispensed' | 'rejected'>('all');
  const [perPage, setPerPage] = useState<number>(10);
  const [isLoading, setIsLoading] = useState(true);

  // New Requisition Modal (Students/Researchers only)
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedLabId, setSelectedLabId] = useState('');
  const [selectedChemId, setSelectedChemId] = useState('');
  const [amountRequested, setAmountRequested] = useState<number | ''>('');
  const [purpose, setPurpose] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        if (parsed.role === 'superadmin') {
          window.location.href = '/superadmin';
          return;
        }
        setCurrentUser(parsed);
        setIsAuthorized(true);
        loadData(parsed);
      } catch (e) {
        window.location.href = '/login';
      }
    } else {
      window.location.href = '/login';
    }
  }, []);

  const loadData = async (userOverride?: any) => {
    setIsLoading(true);
    const activeUser = userOverride || currentUser;
    const role = activeUser?.role || 'student';
    const assignedIds: string[] = Array.isArray(activeUser?.assigned_lab_ids) ? activeUser.assigned_lab_ids : [];

    const [reqs, labsData, chemsData] = await Promise.all([
      hybridDB.getRequisitions(),
      hybridDB.getLabs(),
      hybridDB.getChemicals()
    ]);

    const permittedLabs = role === 'superadmin'
      ? labsData
      : labsData.filter(l => assignedIds.includes(l.id));

    const permittedChems = role === 'superadmin'
      ? chemsData
      : chemsData.filter(c => c.lab_id && assignedIds.includes(c.lab_id));

    setRequisitions(reqs);
    setLabs(permittedLabs);
    setChemicals(permittedChems);
    if (permittedLabs.length > 0) {
      const activeLab = hybridDB.getActiveLabId();
      const defaultLab = permittedLabs.find(l => l.id === activeLab) || permittedLabs[0];
      setSelectedLabId(defaultLab.id);
    } else {
      setSelectedLabId('');
    }
    setIsLoading(false);
  };

  const availableChemicalsInLab = chemicals.filter(c => c.lab_id === selectedLabId);

  const handleCreateRequisition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChemId || !amountRequested || Number(amountRequested) <= 0) {
      alert("กรุณาเลือกสารเคมีและระบุจำนวนที่ต้องการเบิกให้ถูกต้อง");
      return;
    }

    const assignedIds: string[] = Array.isArray(currentUser?.assigned_lab_ids) ? currentUser.assigned_lab_ids : [];
    if (currentUser?.role !== 'superadmin' && !assignedIds.includes(selectedLabId)) {
      alert('คุณสามารถขอเบิกสารเคมีได้เฉพาะในห้องปฏิบัติการที่คุณสังกัดเท่านั้น');
      return;
    }

    const chem = chemicals.find(c => c.id === selectedChemId && c.lab_id === selectedLabId);
    const lab = labs.find(l => l.id === selectedLabId);
    if (!chem || !lab) return;

    setIsSubmitting(true);
    await hybridDB.createRequisition({
      requester_id: currentUser.id || 'user-01',
      requester_name: currentUser.full_name || 'ผู้ใช้งานในระบบ',
      requester_email: currentUser.email || 'user@example.com',
      lab_id: lab.id,
      lab_name: `${lab.name_th} (${lab.room_number})`,
      chemical_id: chem.id,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount_requested: Number(amountRequested),
      unit: chem.unit,
      purpose
    });

    setIsNewModalOpen(false);
    setAmountRequested('');
    setPurpose('');
    setIsSubmitting(false);
    await loadData();
  };

  const isStaff = currentUser?.role === 'staff';
  const isSuperadmin = currentUser?.role === 'superadmin';
  const staffLabIds: string[] = Array.isArray(currentUser?.assigned_lab_ids) ? currentUser.assigned_lab_ids : [];
  const canStaffManageReq = (req: RequisitionItem) => isStaff && staffLabIds.includes(req.lab_id);

  const handleApprove = async (reqId: string) => {
    const target = requisitions.find(r => r.id === reqId);
    if (!target || !canStaffManageReq(target)) {
      alert('คุณไม่มีสิทธิ์อนุมัติคำขอเบิกของห้องปฏิบัติการอื่น');
      return;
    }
    const staffName = currentUser?.full_name || 'เจ้าหน้าที่ประจำแล็บ';
    await hybridDB.updateRequisitionStatus(reqId, 'approved', staffName);
    await loadData();
  };

  const handleReject = async (reqId: string) => {
    const target = requisitions.find(r => r.id === reqId);
    if (!target || !canStaffManageReq(target)) {
      alert('คุณไม่มีสิทธิ์ปฏิเสธคำขอเบิกของห้องปฏิบัติการอื่น');
      return;
    }
    const reason = prompt("กรุณาระบุเหตุผลการปฏิเสธคำขอ:");
    if (reason !== null) {
      await hybridDB.updateRequisitionStatus(reqId, 'rejected', currentUser?.full_name, reason || 'ไม่อนุมัติการเบิก');
      await loadData();
    }
  };

  const handleDispense = async (reqId: string) => {
    const target = requisitions.find(r => r.id === reqId);
    if (!target || !canStaffManageReq(target)) {
      alert('คุณไม่มีสิทธิ์จ่ายสารเคมีของห้องปฏิบัติการอื่น');
      return;
    }
    if (confirm("ยืนยันการจ่ายสารเคมีและตัดยอดคงเหลือในคลังจริงหรือไม่?")) {
      await hybridDB.updateRequisitionStatus(reqId, 'dispensed', currentUser?.full_name);
      await loadData();
    }
  };

  const filterableLabs = labs;

  // Role-aware requisition scope:
  // - Superadmin: all labs
  // - Staff: strictly requisitions submitted to their assigned lab(s)
  // - Student: strictly their own submitted requisitions within their assigned lab(s)
  const userAssignedLabs: string[] = Array.isArray(currentUser?.assigned_lab_ids) ? currentUser.assigned_lab_ids : [];
  const userRelevantReqs = isSuperadmin
    ? requisitions
    : isStaff
    ? requisitions.filter(r => staffLabIds.includes(r.lab_id))
    : requisitions.filter(
        r =>
          userAssignedLabs.includes(r.lab_id) &&
          (r.requester_email === currentUser?.email || r.requester_id === currentUser?.id)
      );

  const filteredRequisitions = userRelevantReqs.filter(r => {
    const matchLab = selectedLabFilter === 'all' || r.lab_id === selectedLabFilter;
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = (
      r.requisition_no.toLowerCase().includes(q) ||
      r.chemical_name.toLowerCase().includes(q) ||
      r.requester_name.toLowerCase().includes(q) ||
      r.purpose.toLowerCase().includes(q)
    );
    return matchLab && matchStatus && matchSearch;
  });

  const totalCount = userRelevantReqs.length;
  const pendingCount = userRelevantReqs.filter(r => r.status === 'pending').length;
  const approvedCount = userRelevantReqs.filter(r => r.status === 'approved').length;
  const dispensedCount = userRelevantReqs.filter(r => r.status === 'dispensed').length;

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] flex items-center justify-center text-emerald-500">
        <Loader2 className="animate-spin" size={36} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-4 md:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
          <div>
            <div className="inline-flex items-center gap-2 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60 px-3.5 py-1 rounded-full text-xs font-bold mb-3 shadow-xs">
              <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
              {isStaff ? 'ศูนย์อนุมัติและจ่ายสารเคมี (Staff Dispensing Center)' : isSuperadmin ? 'ศูนย์ตรวจสอบบันทึกการเบิกสาร (Requisition Audit)' : 'ระบบขอเบิกสารเคมีออนไลน์ (Requisition Portal)'}
            </div>
            <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              {isStaff ? 'ศูนย์พิจารณา & จ่ายสารเคมี' : isSuperadmin ? 'ประวัติการเบิกจ่ายสารเคมีรวม' : 'คำขอเบิกสารเคมีของฉัน'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              {isStaff 
                ? 'พิจารณาอนุมัติคำขอจากนักวิจัย จ่ายสารเคมี และตัดยอดสต๊อกในคลังของแล็บคุณโดยอัตโนมัติ' 
                : isSuperadmin 
                ? 'ตรวจสอบประวัติคำขอเบิกสารเคมีของทุกห้องปฏิบัติการในระบบ'
                : 'ยื่นคำขอเบิกสารเคมีสำหรับใช้ในการทดลอง ติดตามสถานะการอนุมัติ และนัดรับสารที่ห้องแล็บ'}
            </p>
          </div>

          {/* Only Students/Researchers see Create Requisition button */}
          {!isStaff && !isSuperadmin && (
            <div>
              <button
                onClick={() => setIsNewModalOpen(true)}
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-5 py-3 rounded-2xl text-xs md:text-sm transition-all shadow-md shadow-emerald-600/25 flex items-center gap-2 cursor-pointer"
              >
                <Plus size={18} /> + สร้างคำขอเบิกสารใหม่
              </button>
            </div>
          )}
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                {isStaff ? 'คำขอในแล็บทั้งหมด' : isSuperadmin ? 'คำขอทั้งหมดในระบบ' : 'คำขอทั้งหมดของฉัน'}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{totalCount}</span>
                <span className="text-xs text-slate-500">รายการ</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {isStaff ? 'ที่ส่งมายังแล็บนี้' : 'ประวัติคำขอของฉัน'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 shadow-xs">
              <FileSpreadsheet size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">รอการพิจารณา</p>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black font-mono ${pendingCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
                  {pendingCount}
                </span>
                <span className="text-xs text-slate-500">คำขอ</span>
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                {isStaff ? '⚡ รอคุณอนุมัติ' : '⏳ รอ Staff อนุมัติ'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <Clock size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">อนุมัติแล้ว (รอรับสาร)</p>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black font-mono ${approvedCount > 0 ? 'text-blue-600 dark:text-blue-400' : 'text-slate-900 dark:text-white'}`}>
                  {approvedCount}
                </span>
                <span className="text-xs text-slate-500">คำขอ</span>
              </div>
              <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 font-medium">
                ✓ พร้อมจ่ายสารที่แล็บ
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs">
              <CheckCircle size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">จ่ายสารเสร็จสิ้น</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">{dispensedCount}</span>
                <span className="text-xs text-slate-500">คำขอ</span>
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                ✓ ตัดสต๊อกเรียบร้อย
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xs">
              <PackageCheck size={22} />
            </div>
          </div>
        </div>

        {/* Filters & Status Tabs (Horpark Style) */}
        <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="ค้นหาเลขที่คำขอ (REQ-...), ชื่อสารเคมี, ผู้ขอเบิก, วัตถุประสงค์..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700/80 rounded-xl py-2.5 pl-10 pr-4 text-xs md:text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Lab Filter (Only shown if user has access to 2+ labs) */}
            {filterableLabs.length > 1 && (
              <div className="shrink-0 w-full md:w-60">
                <select
                  value={selectedLabFilter}
                  onChange={(e) => setSelectedLabFilter(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700/80 rounded-xl py-2.5 px-3 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="all">{isSuperadmin ? 'ทุกห้องปฏิบัติการ (All Labs)' : 'ทุกแล็บในสังกัดของฉัน'}</option>
                  {filterableLabs.map(l => (
                    <option key={l.id} value={l.id}>{l.lab_code} - {l.name_th}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Rows Per Page (Horpark Style) */}
            <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
              <span>แสดงต่อหน้า:</span>
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-[#131722]">
                {[10, 50, 100].map((num) => (
                  <button
                    key={num}
                    onClick={() => setPerPage(num)}
                    className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-colors cursor-pointer ${
                      perPage === num
                        ? 'bg-[#149b5f] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Status Filter Pills (Scrollable on Mobile) */}
          <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs">
            <span className="text-slate-400 font-semibold mr-1 shrink-0">สถานะ:</span>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-1">
              {[
                { id: 'all', label: `ทั้งหมด (${totalCount})` },
                { id: 'pending', label: `⏳ รอพิจารณา (${pendingCount})` },
                { id: 'approved', label: `✓ อนุมัติแล้ว (${approvedCount})` },
                { id: 'dispensed', label: `📦 จ่ายสารแล้ว (${dispensedCount})` },
                { id: 'rejected', label: `✕ ปฏิเสธคำขอ` }
              ].map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStatusFilter(s.id as any)}
                  className={`px-3 py-1.5 rounded-full font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === s.id
                      ? 'bg-[#149b5f] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <span className="text-slate-400 text-xs font-medium shrink-0 hidden sm:inline">
              แสดง {Math.min(filteredRequisitions.length, perPage)} จาก {filteredRequisitions.length} รายการ
            </span>
          </div>
        </div>

        {/* 📱 MOBILE VIEW: Responsive Requisition Cards (md:hidden) */}
        <div className="block md:hidden space-y-3">
          {isLoading ? (
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-8 text-center text-[#149b5f]">
              <Loader2 className="animate-spin inline mr-2" size={20} /> กำลังโหลดคำขอเบิก...
            </div>
          ) : filteredRequisitions.length === 0 ? (
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-8 text-center text-slate-400 text-xs">
              ไม่พบรายการคำขอเบิกสารเคมีที่ตรงกับเงื่อนไข
            </div>
          ) : (
            filteredRequisitions.slice(0, perPage).map((req) => (
              <div 
                key={req.id} 
                className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400 block">
                      {req.requisition_no}
                    </span>
                    <strong className="text-slate-900 dark:text-white font-bold text-base block mt-0.5">
                      {req.chemical_name}
                    </strong>
                  </div>

                  <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border shrink-0 inline-flex items-center gap-1 ${
                    req.status === 'dispensed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700' :
                    req.status === 'approved' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-300 dark:border-blue-700' :
                    req.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-300 dark:border-red-700' :
                    'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                  }`}>
                    {req.status === 'dispensed' ? 'จ่ายสารแล้ว' :
                     req.status === 'approved' ? 'อนุมัติแล้ว' :
                     req.status === 'rejected' ? 'ปฏิเสธ' : 'รอการอนุมัติ'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                  <div>
                    <span className="text-slate-400 text-[10px] block">จำนวนที่ขอเบิก:</span>
                    <span className="text-[#149b5f] dark:text-emerald-400 font-bold font-mono text-xs">{req.amount_requested} {req.unit}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">วันที่ยื่นคำขอ:</span>
                    <span className="text-slate-700 dark:text-slate-300 text-xs">{new Date(req.created_at).toLocaleDateString('th-TH')}</span>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                    <span className="text-slate-400 text-[10px] block">ห้องแล็บ:</span>
                    <span className="text-slate-800 dark:text-slate-200 font-medium text-xs">{req.lab_name}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-400 text-[10px] block">ผู้ขอเบิก:</span>
                    <span className="text-slate-800 dark:text-slate-200 font-medium text-xs">{req.requester_name} ({req.requester_email})</span>
                  </div>
                  {req.purpose && (
                    <div className="col-span-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                      <span className="text-slate-400 text-[10px] block">วัตถุประสงค์:</span>
                      <span className="text-slate-600 dark:text-slate-400 text-xs">{req.purpose}</span>
                    </div>
                  )}
                </div>

                {/* Mobile Actions for Staff (Assigned Lab Only) */}
                {canStaffManageReq(req) && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-end gap-2">
                    {req.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(req.id)}
                          className="bg-[#149b5f] hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          ✓ อนุมัติคำขอ
                        </button>
                        <button
                          onClick={() => handleReject(req.id)}
                          className="bg-red-600 hover:bg-red-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          ✕ ปฏิเสธ
                        </button>
                      </>
                    )}

                    {req.status === 'approved' && (
                      <button
                        onClick={() => handleDispense(req.id)}
                        className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer w-full justify-center"
                      >
                        <PackageCheck size={15} /> จ่ายสารและตัดสต๊อกทันที
                      </button>
                    )}

                    {req.status === 'dispensed' && (
                      <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">✓ จ่ายสารเรียบร้อยแล้ว</span>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* 💻 DESKTOP VIEW: Table (hidden md:block) */}
        <div className="hidden md:block bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[850px]">
              <thead className="bg-slate-50 dark:bg-[#11141c] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 text-xs uppercase font-bold">
                <tr>
                  <th className="px-5 py-3.5">เลขที่คำขอ</th>
                  <th className="px-5 py-3.5">สารเคมี & จำนวน</th>
                  <th className="px-5 py-3.5">ห้องปฏิบัติการ</th>
                  <th className="px-5 py-3.5">ผู้ขอเบิก</th>
                  <th className="px-5 py-3.5">วัตถุประสงค์</th>
                  <th className="px-5 py-3.5">สถานะคำขอ</th>
                  <th className="px-5 py-3.5 text-right">การดำเนินการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-[#149b5f]">
                      <Loader2 className="animate-spin inline mr-2" size={24} /> กำลังโหลดคำขอเบิก...
                    </td>
                  </tr>
                ) : filteredRequisitions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12 text-slate-400 text-xs">
                      ไม่พบรายการคำขอเบิกสารเคมีที่ตรงกับเงื่อนไข
                    </td>
                  </tr>
                ) : (
                  filteredRequisitions.slice(0, perPage).map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800 dark:text-slate-300">
                        {req.requisition_no}
                        <span className="block text-[10px] text-slate-400 dark:text-slate-500 font-normal mt-0.5">
                          {new Date(req.created_at).toLocaleDateString('th-TH')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <strong className="text-slate-900 dark:text-white font-bold block">{req.chemical_name}</strong>
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                          {req.amount_requested} {req.unit}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-300">
                        {req.lab_name}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <strong className="text-slate-800 dark:text-slate-200 block">{req.requester_name}</strong>
                        <span className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">{req.requester_email}</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400 max-w-[180px] truncate" title={req.purpose}>
                        {req.purpose}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-[11px] px-3 py-1 rounded-full font-bold border inline-flex items-center gap-1.5 ${
                          req.status === 'dispensed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700' :
                          req.status === 'approved' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-300 dark:border-blue-700' :
                          req.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-300 dark:border-red-700' :
                          'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            req.status === 'dispensed' ? 'bg-emerald-500' :
                            req.status === 'approved' ? 'bg-blue-500' :
                            req.status === 'rejected' ? 'bg-red-500' : 'bg-amber-500'
                          }`}></span>
                          {req.status === 'dispensed' && <PackageCheck size={13} />}
                          {req.status === 'approved' && <CheckCircle size={13} />}
                          {req.status === 'rejected' && <XCircle size={13} />}
                          {req.status === 'pending' && <Clock size={13} />}
                          {req.status === 'dispensed' ? 'จ่ายสารแล้ว' :
                           req.status === 'approved' ? 'อนุมัติแล้ว' :
                           req.status === 'rejected' ? 'ปฏิเสธ' : 'รอการอนุมัติ'}
                        </span>
                        {req.approved_by && (
                          <span className="block text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                            โดย Staff: {req.approved_by}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link
                            href={`/print/requisition/${req.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-2.5 py-1 rounded-lg font-semibold transition-colors"
                            title="พิมพ์ใบเบิกสารเคมีขนาด A4"
                          >
                            <Printer size={12} className="text-[#149b5f]" /> ใบเบิก A4
                          </Link>

                          {canStaffManageReq(req) ? (
                            <>
                              {req.status === 'pending' && (
                                <>
                                  <button
                                    onClick={() => handleApprove(req.id)}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                                  >
                                    อนุมัติ
                                  </button>
                                  <button
                                    onClick={() => handleReject(req.id)}
                                    className="bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                                  >
                                    ปฏิเสธ
                                  </button>
                                </>
                              )}

                              {req.status === 'approved' && (
                                <button
                                  onClick={() => handleDispense(req.id)}
                                  className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                                >
                                  <PackageCheck size={14} /> จ่ายสารและตัดสต๊อก
                                </button>
                              )}

                              {req.status === 'dispensed' && (
                                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">✓ จ่ายสารแล้ว</span>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-slate-500">
                              {req.status === 'dispensed' ? 'รับสารแล้ว' : req.status === 'approved' ? '✓ นัดรับสารที่แล็บ' : 'รออนุมัติ'}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Create New Requisition (For Students/Researchers) */}
        {isNewModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl p-6 md:p-8 shadow-2xl animate-in zoom-in-95 transition-all">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4 mb-5">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="text-emerald-500" size={20} />
                  ส่งคำขอเบิกสารเคมี (New Requisition)
                </h3>
                <button 
                  onClick={() => setIsNewModalOpen(false)} 
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleCreateRequisition} className="space-y-4 text-xs md:text-sm">
                
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">เลือกห้องปฏิบัติการ *</label>
                  <select
                    value={selectedLabId}
                    onChange={(e) => {
                      setSelectedLabId(e.target.value);
                      setSelectedChemId('');
                    }}
                    className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {labs.map(l => (
                      <option key={l.id} value={l.id}>{l.name_th} ({l.lab_code} - ห้อง {l.room_number})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">เลือกสารเคมีที่มีในคลังของแล็บนี้ *</label>
                  <select
                    value={selectedChemId}
                    onChange={(e) => setSelectedChemId(e.target.value)}
                    required
                    className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    <option value="">-- กรุณาเลือกสารเคมี --</option>
                    {availableChemicalsInLab.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name_th} ({c.formula}) [คงเหลือ: {c.quantity} {c.unit}]
                      </option>
                    ))}
                  </select>
                </div>

                {/* Selected Chemical Preview Badge */}
                {selectedChemId && (() => {
                  const chemObj = chemicals.find(c => c.id === selectedChemId);
                  if (!chemObj) return null;
                  return (
                    <div className="bg-slate-50 dark:bg-[#11141c] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-xs text-slate-500 block">สูตร & ระดับความเสี่ยง</span>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{chemObj.formula}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-xs text-slate-700 dark:text-slate-300 font-semibold">{chemObj.risk_level}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">พร้อมเบิกในแล็บนี้</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{chemObj.quantity} {chemObj.unit}</span>
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">จำนวนที่ต้องการเบิก *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="เช่น 100"
                    value={amountRequested}
                    onChange={(e) => setAmountRequested(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">วัตถุประสงค์ในการเบิกใช้งาน *</label>
                  <textarea
                    rows={3}
                    required
                    placeholder="เช่น การทดลองปฏิกิริยาเคมีอินทรีย์ประจำสัปดาห์ที่ 4 วิชา CHM201"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsNewModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-all cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-md shadow-emerald-600/25 flex items-center gap-2 cursor-pointer"
                  >
                    {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    ยืนยันส่งคำขอ
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
