"use client";

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { hybridDB } from '@/lib/supabase';
import {
  ChemicalItem,
  checkCabinetSafety,
  StorageConflict,
  RiskLevel,
  ReactiveGroup,
  getEffectiveMinQuantity,
  isChemicalLowStock,
  getChemicalExpiryStatus,
} from '@/lib/chemical-engine';
import { Laboratory, UserAccount } from '@/lib/multi-lab-engine';
import { 
  Beaker, ShieldAlert, Users, Search, Plus, Edit, 
  Trash2, X, Save, Loader2, AlertCircle, Printer, Download, AlertTriangle, ShieldCheck, Building, FileSpreadsheet,
  Clock, TrendingDown, PackageCheck, Layers, Package, Sparkles, AlertOctagon, Recycle
} from 'lucide-react';
import Link from 'next/link'; 
import UsageLogTable from '@/components/UsageLogTable';
import MasterChemicalPickerModal from '@/components/MasterChemicalPickerModal';
import LabMembersManager from '@/components/LabMembersManager';
import LabTemplateWizardModal from '@/components/LabTemplateWizardModal';
import LabIncidentsManager from '@/components/LabIncidentsManager';

export default function AdminDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [hasNoAssignedLab, setHasNoAssignedLab] = useState(false);

  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [allSystemLabs, setAllSystemLabs] = useState<Laboratory[]>([]);
  const [activeLabId, setActiveLabId] = useState<string>('lab-org-01');
  const [chemicals, setChemicals] = useState<any[]>([]);
  const [cabinetConflicts, setCabinetConflicts] = useState<StorageConflict[]>([]);
  const [pendingReqCount, setPendingReqCount] = useState<number>(0);
  const [openIncidentCount, setOpenIncidentCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<'inventory' | 'conflicts' | 'logs' | 'members' | 'incidents'>('inventory');

  // Chemical Waste Disposal Modal (ตัดจำหน่าย / ส่งกำจัดของเสียสารเคมี)
  const [selectedChemForDisposal, setSelectedChemForDisposal] = useState<any>(null);
  const [disposalReason, setDisposalReason] = useState<string>('หมดอายุเสื่อมสภาพ (Expired)');
  const [disposalNote, setDisposalNote] = useState<string>('');
  const [isDisposing, setIsDisposing] = useState<boolean>(false);

  // Quick Stock Adjustment Modal (เติมของ / ลดของ - Staff Quick Action)
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockActionType, setStockActionType] = useState<'restock' | 'deduct'>('restock');
  const [selectedChemForStock, setSelectedChemForStock] = useState<any>(null);
  const [stockAmount, setStockAmount] = useState<number | ''>('');
  const [stockNote, setStockNote] = useState('');
  const [isSubmittingStock, setIsSubmittingStock] = useState(false);
  const [filterRisk, setFilterRisk] = useState<string>('all');
  const [perPage, setPerPage] = useState<number>(10);

  // Master Chemical Catalog Modal State (เลือกสารมาตรฐานเข้าแล็บ)
  const [isCatalogModalOpen, setIsCatalogModalOpen] = useState(false);

  // Modal State for Chemical
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentEditId, setCurrentEditId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Modal State for Staff Creating / Editing Lab via Template Wizard
  const [isCreateLabOpen, setIsCreateLabOpen] = useState(false);
  const [labWizardMode, setLabWizardMode] = useState<'create' | 'edit'>('create');

  const [formData, setFormData] = useState({
    name_th: '',
    name_en: '',
    formula: '',
    cas_number: '',
    risk_level: 'ความเสี่ยงต่ำ' as RiskLevel,
    reactive_group: 'salt_neutral' as ReactiveGroup,
    quantity: 1000,
    min_quantity: 500,
    unit: 'ml',
    lab_id: 'lab-org-01',
    storage_location: 'ชั้นวางสารเคมีทั่วไป (General Reagent Shelf)',
    shelf_code: 'GEN-G1',
    description: '',
    molecular_weight: '',
    density: '',
    expire_date: '2029-12-31',
    lot_no: '',
    storage_rules: '',
    disposal_instructions: ''
  });

  // Sync activeTab with URL ?tab=conflicts|logs|members|incidents query parameter from Sidebar
  useEffect(() => {
    if (
      tabParam === 'conflicts' ||
      tabParam === 'logs' ||
      tabParam === 'members' ||
      tabParam === 'incidents' ||
      tabParam === 'inventory'
    ) {
      setActiveTab(tabParam);
    } else {
      setActiveTab('inventory');
    }
  }, [tabParam]);

  const handleSwitchTab = (tab: 'inventory' | 'conflicts' | 'logs' | 'members' | 'incidents') => {
    setActiveTab(tab);
    if (tab === 'inventory') {
      router.push('/admin');
    } else {
      router.push(`/admin?tab=${tab}`);
    }
  };

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        if (parsed.role === 'superadmin') {
          window.location.href = '/superadmin';
          return;
        }
        if (parsed.role === 'staff') {
          setCurrentUser(parsed);
          setIsAuthorized(true);
          let currentLab = hybridDB.getActiveLabId();

          if (parsed.role === 'staff') {
            const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];
            if (assignedIds.length === 0) {
              setHasNoAssignedLab(true);
              hybridDB.getLabs().then(setAllSystemLabs).catch(() => {});
              setIsLoading(false);
              return;
            }
            if (!assignedIds.includes(currentLab)) {
              currentLab = assignedIds[0];
              hybridDB.setActiveLabId(currentLab);
            }
          }

          setActiveLabId(currentLab);
          loadLabAndChemicals(currentLab, parsed);
        } else {
          window.location.href = '/';
        }
      } catch (e) {
        window.location.href = '/login';
      }
    } else {
      window.location.href = '/login';
    }
  }, []);

  const handleLabWizardCompleted = async (savedLab: Laboratory, seededCount: number) => {
    setIsCreateLabOpen(false);
    const raw = localStorage.getItem('chemSafeUser');
    let refreshedUser = currentUser;
    if (raw) {
      try {
        refreshedUser = JSON.parse(raw);
        setCurrentUser(refreshedUser);
      } catch (e) {}
    }
    setHasNoAssignedLab(false);
    hybridDB.setActiveLabId(savedLab.id);
    setActiveLabId(savedLab.id);
    await loadLabAndChemicals(savedLab.id, refreshedUser);
    if (labWizardMode === 'create') {
      alert(
        seededCount > 0
          ? `สร้างห้องปฏิบัติการ ${savedLab.name_th} (${savedLab.lab_code}) พร้อมเตรียมรายการสารเคมีมาตรฐาน ${seededCount} ชนิด (ยอดตั้งต้น 0) เรียบร้อยแล้ว!`
          : `สร้างห้องปฏิบัติการ ${savedLab.name_th} (${savedLab.lab_code}) เรียบร้อยแล้ว!`
      );
    } else if (seededCount > 0) {
      alert(`บันทึกข้อมูลห้องแล็บและนำเข้าสารเคมีตั้งต้นเพิ่ม ${seededCount} ชนิดเรียบร้อยแล้ว!`);
    }
  };

  const loadLabAndChemicals = async (labId: string, userOverride?: any) => {
    setIsLoading(true);
    const activeUser = userOverride || currentUser;
    const [labsData, items, reqs, incidents] = await Promise.all([
      hybridDB.getLabs(),
      hybridDB.getChemicals(labId),
      hybridDB.getRequisitions(labId),
      hybridDB.getIncidentReports(labId),
    ]);
    setAllSystemLabs(labsData);

    const permittedLabs = activeUser?.role === 'staff'
      ? labsData.filter(l => Array.isArray(activeUser.assigned_lab_ids) && activeUser.assigned_lab_ids.includes(l.id))
      : labsData;

    setLabs(permittedLabs);
    setChemicals(items);
    setPendingReqCount(reqs.filter(r => r.status === 'pending').length);
    setOpenIncidentCount(incidents.filter(i => i.status !== 'resolved').length);
    
    // Check Storage Incompatibilities in this Lab
    const conflicts = checkCabinetSafety(items);
    setCabinetConflicts(conflicts);
    setIsLoading(false);
  };

  const handleLabChange = (newLabId: string) => {
    setActiveLabId(newLabId);
    hybridDB.setActiveLabId(newLabId);
    loadLabAndChemicals(newLabId);
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setCurrentEditId(null);
    setFormData({
      name_th: '',
      name_en: '',
      formula: '',
      cas_number: '',
      risk_level: 'ความเสี่ยงต่ำ',
      reactive_group: 'salt_neutral',
      quantity: 1000,
      min_quantity: 500,
      unit: 'ml',
      lab_id: activeLabId,
      storage_location: 'ชั้นวางสารเคมีทั่วไป (General Reagent Shelf)',
      shelf_code: 'GEN-G1',
      description: '',
      molecular_weight: '',
      density: '',
      expire_date: '2029-12-31',
      lot_no: '',
      storage_rules: 'เก็บในที่แห้งและมีอากาศถ่ายเทสะดวก',
      disposal_instructions: 'บำบัดตามขั้นตอนมาตรฐาน'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (chem: any) => {
    setIsEditing(true);
    setCurrentEditId(chem.id);
    setFormData({
      name_th: chem.name_th,
      name_en: chem.name_en || '',
      formula: chem.formula,
      cas_number: chem.cas_number || '',
      risk_level: chem.risk_level,
      reactive_group: chem.reactive_group || 'salt_neutral',
      quantity: chem.quantity || 0,
      min_quantity: getEffectiveMinQuantity(chem),
      unit: chem.unit || 'ml',
      lab_id: chem.lab_id || activeLabId,
      storage_location: chem.storage_location || 'ชั้นวางสารเคมีทั่วไป',
      shelf_code: chem.shelf_code || 'GEN-01',
      description: chem.description || '',
      molecular_weight: chem.molecular_weight || '',
      density: chem.density || '',
      expire_date: chem.expire_date || '',
      lot_no: chem.lot_no || '',
      storage_rules: chem.storage_rules || '',
      disposal_instructions: chem.disposal_instructions || ''
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (isEditing && currentEditId) {
        await hybridDB.updateChemical(currentEditId, formData);
      } else {
        await hybridDB.addChemical({
          ...formData,
          ghs_pictograms: formData.risk_level === 'ความเสี่ยงสูง' ? ['corrosive', 'skull'] : ['exclamation'],
          nfpa: { health: formData.risk_level === 'ความเสี่ยงสูง' ? 3 : 1, flammability: 0, instability: 0 },
          ppe: ['แว่นตานิรภัย', 'ถุงมือยาง', 'เสื้อกาวน์'],
          first_aid: {
            inhalation: 'รับอากาศบริสุทธิ์',
            skin: 'ล้างน้ำสะอาด',
            eyes: 'ล้างตาน้ำสะอาด 15 นาที',
            ingestion: 'ดื่มน้ำสะอาด'
          }
        });
      }
      setIsModalOpen(false);
      await loadLabAndChemicals(activeLabId);
    } catch (err: any) {
      alert(err.message || 'บันทึกข้อมูลไม่สำเร็จ');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบสารเคมี "${name}" ออกจากห้องปฏิบัติการนี้?`)) {
      await hybridDB.deleteChemical(id);
      await loadLabAndChemicals(activeLabId);
    }
  };

  const handleOpenStockAdjust = (chem: any, type: 'restock' | 'deduct') => {
    setSelectedChemForStock(chem);
    setStockActionType(type);
    setStockAmount('');
    setStockNote(type === 'restock' ? 'เติมสารเคมีเข้าคลัง (Restock)' : 'เบิกใช้/ตัดสต็อกหน้าเคาน์เตอร์');
    setIsStockModalOpen(true);
  };

  const handleStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChemForStock || !stockAmount || Number(stockAmount) <= 0) {
      alert('กรุณาระบุจำนวนที่ถูกต้อง');
      return;
    }
    setIsSubmittingStock(true);
    try {
      if (stockActionType === 'restock') {
        await hybridDB.restockChemical(
          selectedChemForStock.id, 
          Number(stockAmount), 
          currentUser.email, 
          stockNote, 
          activeLabId
        );
      } else {
        await hybridDB.deductStock(
          selectedChemForStock.id, 
          Number(stockAmount), 
          currentUser.email, 
          stockNote, 
          activeLabId
        );
      }
      setIsStockModalOpen(false);
      await loadLabAndChemicals(activeLabId);
    } catch (err: any) {
      alert(err.message || 'ปรับปรุงสต็อกไม่สำเร็จ');
    } finally {
      setIsSubmittingStock(false);
    }
  };

  const handleOpenDisposal = (chem: any) => {
    const exp = getChemicalExpiryStatus(chem.expire_date, 30);
    setSelectedChemForDisposal(chem);
    setDisposalReason(
      exp.status === 'expired'
        ? 'หมดอายุเสื่อมสภาพ (Expired)'
        : 'เสื่อมสภาพ / ปนเปื้อน (Contaminated)'
    );
    setDisposalNote('');
  };

  const handleConfirmDisposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChemForDisposal) return;
    setIsDisposing(true);
    try {
      await hybridDB.disposeChemical(
        selectedChemForDisposal.id,
        disposalReason,
        disposalNote,
        currentUser?.email || 'ผู้ดูแลห้องปฏิบัติการ',
        activeLabId
      );
      setSelectedChemForDisposal(null);
      await loadLabAndChemicals(activeLabId);
    } catch (err: any) {
      alert(err?.message || 'ตัดจำหน่ายสารเคมีไม่สำเร็จ');
    } finally {
      setIsDisposing(false);
    }
  };

  const handleExportCSV = () => {
    if (chemicals.length === 0) {
      alert('ไม่มีข้อมูลสารเคมีสำหรับส่งออก');
      return;
    }
    const headers = ['ชื่อสาร (TH)', 'ชื่อสาร (EN)', 'สูตรเคมี', 'CAS Number', 'ระดับความเสี่ยง', 'จำนวนคงเหลือ', 'หน่วย', 'ตู้จัดเก็บ'];
    const rows = chemicals.map(c => [
      `"${c.name_th}"`,
      `"${c.name_en || ''}"`,
      `"${c.formula}"`,
      `"${c.cas_number || ''}"`,
      `"${c.risk_level}"`,
      c.quantity,
      `"${c.unit}"`,
      `"${c.storage_location || ''}"`
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `สารเคมี_${activeLab?.lab_code || 'inventory'}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredChemicals = chemicals.filter(c => {
    const matchesSearch = c.name_th.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.cas_number.includes(searchQuery) ||
      c.formula.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;
    if (filterRisk === 'low') return c.risk_level === 'ความเสี่ยงต่ำ';
    if (filterRisk === 'medium') return c.risk_level === 'ความเสี่ยงปานกลาง';
    if (filterRisk === 'high') return c.risk_level === 'ความเสี่ยงสูง';
    if (filterRisk === 'low_stock') return isChemicalLowStock(c);
    if (filterRisk === 'expiry_alert') {
      const st = getChemicalExpiryStatus(c.expire_date, 30).status;
      return st === 'expired' || st === 'expiring_soon';
    }
    return true;
  });

  const lowStockCount = chemicals.filter(c => isChemicalLowStock(c)).length;
  const expiryAlertCount = chemicals.filter(c => {
    const st = getChemicalExpiryStatus(c.expire_date, 30).status;
    return st === 'expired' || st === 'expiring_soon';
  }).length;

  const activeLab = labs.find(l => l.id === activeLabId);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] flex items-center justify-center text-emerald-400">
        <Loader2 className="animate-spin" size={36} />
      </div>
    );
  }

  if (hasNoAssignedLab) {
    return (
      <main className="min-h-[80vh] bg-[var(--bg-app)] text-[var(--text-primary)] p-4 md:p-8">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/60 rounded-2xl p-4 text-xs text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3">
            <div>
              <strong>👋 ยินดีต้อนรับเจ้าของห้องปฏิบัติการ ({currentUser?.full_name})</strong>
              <p className="text-emerald-700 dark:text-emerald-400 mt-0.5">
                คุณสามารถเลือกเทมเพลตห้องแล็บมาตรฐานเพื่อสร้างห้องปฏิบัติการของคุณพร้อมชุดสารเคมีตั้งต้นได้เองทันที โดยไม่ต้องรอแอดมินสร้างให้
              </p>
            </div>
          </div>

          <LabTemplateWizardModal
            isOpen={true}
            inline={true}
            mode="create"
            defaultOrganization={currentUser?.organization || ''}
            defaultDepartment={currentUser?.department || ''}
            ownerUserId={currentUser?.id}
            existingLabs={allSystemLabs}
            onCompleted={async (createdLab, seededCount) => {
              setLabWizardMode('create');
              await handleLabWizardCompleted(createdLab, seededCount);
            }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-4 md:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Top Context Banner */}
        <div className="bg-emerald-500/10 dark:bg-emerald-950/30 border border-emerald-300/80 dark:border-emerald-800/60 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Building size={20} />
            </div>
            <div className="text-xs space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                {activeLab?.organization && (
                  <span className="bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800/70 px-2 py-0.5 rounded-md font-bold text-[11px]">
                    🏛️ {activeLab.organization}
                  </span>
                )}
                <p className="font-bold text-emerald-900 dark:text-emerald-200">
                  {activeLab ? `${activeLab.lab_code} - ${activeLab.name_th} (${activeLab.room_number})` : 'กำลังโหลด...'}
                </p>
              </div>
              <p className="text-emerald-700/90 dark:text-emerald-400/90">
                {activeLab ? `${activeLab.building} • ${activeLab.department} • ` : ''}
                ผู้รับผิดชอบ: {currentUser?.full_name}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {labs.length > 1 && (
              <select
                value={activeLabId}
                onChange={(e) => handleLabChange(e.target.value)}
                className="bg-white dark:bg-[#0e121b] border border-emerald-300 dark:border-emerald-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {labs.map(l => (
                  <option key={l.id} value={l.id}>{l.lab_code} - {l.name_th}</option>
                ))}
              </select>
            )}

            {activeLab && (
              <button
                type="button"
                onClick={() => {
                  setLabWizardMode('edit');
                  setIsCreateLabOpen(true);
                }}
                className="bg-white dark:bg-[#0e121b] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-emerald-300 dark:border-emerald-800 px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Edit size={13} className="text-[#149b5f]" /> แก้ไขข้อมูลแล็บ
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setLabWizardMode('create');
                setIsCreateLabOpen(true);
              }}
              className="bg-[#149b5f] hover:bg-emerald-600 text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Sparkles size={13} /> + สร้างแล็บเพิ่ม (เทมเพลต)
            </button>
          </div>
        </div>

        {/* Section Header (Horpark Title & Action Style) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#149b5f] text-white flex items-center justify-center shadow-md shadow-emerald-600/20 shrink-0">
              <Package size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                  จัดการคลังสารเคมีในแล็บ
                </h1>
                <span className="bg-emerald-100 dark:bg-emerald-950/80 text-[#149b5f] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
                  ทั้งหมด {chemicals.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                ข้อมูลสารเคมีและสต็อกคงเหลือในห้องปฏิบัติการ สามารถเพิ่มของ-ลดของ และสแกน QR ได้ทันที
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/print/inventory?lab=${activeLabId}`}
              target="_blank"
              className="bg-white dark:bg-[#11141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Printer size={15} className="text-[#149b5f]" /> พิมพ์รายงานคลัง A4
            </Link>

            <button
              onClick={handleExportCSV}
              className="bg-white dark:bg-[#11141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              <Download size={15} className="text-blue-500" /> ส่งออก Excel
            </button>

            {/* 🌟 NEW: เลือกสารเคมีจากแคตตาล็อกกลาง (Standard Chemical Templates) */}
            <button
              onClick={() => setIsCatalogModalOpen(true)}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-emerald-600/25 cursor-pointer"
              title="เลือกสารเคมีมาตรฐาน 50+ ชนิด พร้อมสูตรและค่าความปลอดภัยอัตโนมัติ"
            >
              <Sparkles size={15} className="text-amber-300" />
              <span>🌟 เลือกจากแคตตาล็อกกลาง</span>
            </button>

            {/* คีย์สารเคมีใหม่เอง */}
            <button
              onClick={handleOpenAdd}
              className="bg-white dark:bg-[#11141c] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              title="สร้างสารเคมีใหม่ด้วยตนเองหากไม่มีในแคตตาล็อก"
            >
              <Plus size={15} /> + คีย์สารเคมีเอง
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Reagents */}
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs hover:border-emerald-500/40 transition-all flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">สารเคมีทั้งหมดในแล็บนี้</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{chemicals.length}</span>
                <span className="text-xs text-slate-500">รายการ</span>
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                ✓ พร้อมใช้งานในคลังแล็บ
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xs">
              <Beaker size={22} />
            </div>
          </div>

          {/* Card 2: Storage Conflicts */}
          <div 
            onClick={() => handleSwitchTab('conflicts')}
            className={`rounded-2xl p-5 shadow-xs transition-all cursor-pointer flex items-center justify-between border ${
              cabinetConflicts.length > 0 
                ? 'bg-red-50 dark:bg-red-950/25 border-red-200 dark:border-red-900/60 hover:border-red-500' 
                : 'bg-white dark:bg-[#0e121b] border-slate-200 dark:border-slate-800/90 hover:border-emerald-500/40'
            }`}
          >
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">ตรวจพบสารจัดเก็บผิดตู้</p>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black font-mono ${cabinetConflicts.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {cabinetConflicts.length}
                </span>
                <span className="text-xs text-slate-500">จุดเสี่ยง</span>
              </div>
              <p className={`text-[11px] mt-1 font-medium ${cabinetConflicts.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                {cabinetConflicts.length > 0 ? '⚠️ คลิกเพื่อตรวจสอบทันที' : '✓ ตู้จัดเก็บปลอดภัยทั้งหมด'}
              </p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border shadow-xs ${
              cabinetConflicts.length > 0 
                ? 'bg-red-100 dark:bg-red-950/60 border-red-300 dark:border-red-800/50 text-red-600 dark:text-red-400' 
                : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400'
            }`}>
              <AlertTriangle size={22} />
            </div>
          </div>

          {/* Card 3: Pending Requisitions */}
          <Link 
            href="/requisitions"
            className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs hover:border-amber-500/40 transition-all flex items-center justify-between group"
          >
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">คำขอเบิกรอพิจารณา</p>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black font-mono ${pendingReqCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}`}>
                  {pendingReqCount}
                </span>
                <span className="text-xs text-slate-500">คำขอ</span>
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1 font-medium group-hover:underline">
                → ไปยังหน้าอนุมัติเบิกสาร
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <Clock size={22} />
            </div>
          </Link>

          {/* Card 4: Min Stock & 30-Day Expiry Alert */}
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs hover:border-orange-500/40 transition-all flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">ต่ำกว่าเกณฑ์ขั้นต่ำ / หมดอายุ</p>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-3xl font-black font-mono ${lowStockCount + expiryAlertCount > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-slate-900 dark:text-white'}`}>
                  {lowStockCount}
                </span>
                <span className="text-xs text-slate-500">รายการสต็อกต่ำ</span>
              </div>
              <p className={`text-[11px] mt-1 font-medium ${expiryAlertCount > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}>
                {expiryAlertCount > 0 ? `⏰ หมดอายุ/ใกล้หมด (30 วัน): ${expiryAlertCount} รายการ` : '✓ ยังไม่พบขวดใกล้หมดอายุใน 30 วัน'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/50 flex items-center justify-center text-orange-600 dark:text-orange-400 shadow-xs">
              <TrendingDown size={22} />
            </div>
          </div>
        </div>

        {/* Tab Navigation Pill Switcher */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <button
            onClick={() => handleSwitchTab('inventory')}
            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'inventory' 
                ? 'bg-emerald-600 text-white shadow-sm' 
                : 'bg-white dark:bg-[#11141c] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Beaker size={16} /> สารเคมีในแล็บนี้ ({chemicals.length})
          </button>
          <button
            onClick={() => handleSwitchTab('conflicts')}
            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 relative cursor-pointer ${
              activeTab === 'conflicts' 
                ? 'bg-red-600 text-white shadow-sm' 
                : 'bg-white dark:bg-[#11141c] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <AlertTriangle size={16} /> ตรวจตู้จัดเก็บในแล็บนี้
            {cabinetConflicts.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full ml-1 animate-pulse">
                {cabinetConflicts.length}
              </span>
            )}
          </button>
          <button
            onClick={() => handleSwitchTab('logs')}
            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'logs' 
                ? 'bg-blue-600 text-white shadow-sm' 
                : 'bg-white dark:bg-[#11141c] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <FileSpreadsheet size={16} /> ประวัติ Audit Trail
          </button>
          <button
            onClick={() => handleSwitchTab('members')}
            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'members' 
                ? 'bg-teal-600 text-white shadow-sm' 
                : 'bg-white dark:bg-[#11141c] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Users size={16} /> สมาชิกในแล็บ & ออกรหัส
          </button>
          <button
            onClick={() => handleSwitchTab('incidents')}
            className={`px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'incidents' 
                ? 'bg-rose-600 text-white shadow-sm' 
                : 'bg-white dark:bg-[#11141c] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <AlertOctagon size={16} /> รายงานอุบัติเหตุในแล็บ
            {openIncidentCount > 0 && (
              <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full ml-0.5 animate-pulse">
                {openIncidentCount}
              </span>
            )}
          </button>
        </div>

        {/* Tab 1: Chemical Inventory (Horpark Filter Bar & Table) */}
        {activeTab === 'inventory' && (
          <div className="space-y-4">
            
            {/* Filter Bar & Controls (Horpark Style) */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="ค้นหาชื่อสารเคมี, สูตรเคมี, CAS Number, ตู้จัดเก็บ..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700/80 rounded-xl py-2.5 pl-10 pr-4 text-xs md:text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-emerald-500 transition-colors"
                  />
                </div>

                {/* Rows Per Page (Horpark Style: แสดงต่อหน้า 10 50 100) */}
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

              {/* Filter Pills (Horpark Status Pills - Scrollable on Mobile) */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs">
                <span className="text-slate-400 font-semibold mr-1 shrink-0">กรองความเสี่ยง:</span>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 flex-1">
                  {[
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: 'low', label: 'ความเสี่ยงต่ำ' },
                    { id: 'medium', label: 'ความเสี่ยงปานกลาง' },
                    { id: 'high', label: 'ความเสี่ยงสูง' },
                    { id: 'low_stock', label: `⚠️ ต่ำกว่าเกณฑ์ขั้นต่ำ (${lowStockCount})` },
                    { id: 'expiry_alert', label: `⏰ หมดอายุ / ใกล้หมด 30 วัน (${expiryAlertCount})` },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setFilterRisk(f.id)}
                      className={`px-3 py-1.5 rounded-full font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        filterRisk === f.id
                          ? 'bg-[#149b5f] text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <span className="text-slate-400 text-xs font-medium shrink-0 hidden sm:inline">
                  แสดง {Math.min(filteredChemicals.length, perPage)} จาก {filteredChemicals.length} รายการ
                </span>
              </div>
            </div>

            {/* 📱 MOBILE VIEW: Responsive Chemical Cards (md:hidden) */}
            <div className="block md:hidden space-y-3">
              {isLoading ? (
                <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-8 text-center text-[#149b5f]">
                  <Loader2 className="animate-spin inline mr-2" size={20} /> กำลังโหลดข้อมูลสารเคมี...
                </div>
              ) : filteredChemicals.length === 0 ? (
                <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-8 text-center text-slate-400 text-xs">
                  ไม่พบข้อมูลสารเคมีที่ตรงกับเงื่อนไขการค้นหา
                </div>
              ) : (
                filteredChemicals.slice(0, perPage).map((chem) => (
                  <div 
                    key={chem.id} 
                    className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 shadow-xs space-y-3"
                  >
                    {/* Header: Avatar, Names, Risk Badge */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-[#149b5f] dark:text-emerald-300 font-bold flex items-center justify-center shrink-0 border border-emerald-300 dark:border-emerald-800 mt-0.5">
                          {chem.name_en?.charAt(0) || chem.name_th.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <strong className="text-slate-900 dark:text-white font-bold block text-sm leading-snug break-words">
                            {chem.name_th}
                          </strong>
                          <span className="text-xs text-slate-500 dark:text-slate-400 block font-mono">
                            {chem.name_en}
                          </span>
                        </div>
                      </div>

                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border shrink-0 inline-flex items-center gap-1 ${
                        chem.risk_level === 'ความเสี่ยงสูง' 
                          ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 border-red-300 dark:border-red-900' :
                        chem.risk_level === 'ความเสี่ยงปานกลาง' 
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-300 dark:border-amber-900' :
                        'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-300 dark:border-emerald-900'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          chem.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-500' :
                          chem.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}></span>
                        {chem.risk_level}
                      </span>
                    </div>

                    {/* Formula, CAS & Storage Badges */}
                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80">
                      <div>
                        <span className="text-slate-400 text-[10px] block">สูตรเคมี:</span>
                        <span className="text-[#149b5f] dark:text-emerald-400 font-bold font-mono text-xs">{chem.formula}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 text-[10px] block">CAS Number:</span>
                        <span className="text-slate-700 dark:text-slate-300 font-mono text-xs">{chem.cas_number || '-'}</span>
                      </div>
                      <div className="col-span-2 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                        <span className="text-slate-400 text-[10px] block">ตำแหน่งจัดเก็บ:</span>
                        <span className="text-amber-700 dark:text-amber-300 font-semibold text-xs">{chem.storage_location || 'ชั้นวางทั่วไป'}</span>
                      </div>
                    </div>

                    {/* Stock & Quick Adjustment Action */}
                    <div className="flex items-center justify-between bg-emerald-50/60 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-200/80 dark:border-emerald-900/40">
                      <div>
                        <span className="text-[10px] text-emerald-800 dark:text-emerald-400 font-bold block">คงเหลือในแล็บ:</span>
                        <div className="flex items-baseline gap-1.5">
                          <span className={`text-base font-black font-mono ${isChemicalLowStock(chem) ? 'text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-white'}`}>
                            {chem.quantity?.toLocaleString()}
                          </span>
                          <span className="text-xs text-slate-500">{chem.unit}</span>
                          {isChemicalLowStock(chem) && (
                            <span className="text-[9px] bg-red-100 text-red-600 dark:bg-red-950/80 dark:text-red-400 font-bold px-1.5 py-0.2 rounded border border-red-200">
                              {chem.quantity === 0 ? 'รอใส่ยอดจริง' : `ต่ำกว่าเกณฑ์ (${getEffectiveMinQuantity(chem)})`}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenStockAdjust(chem, 'restock')}
                          className="bg-[#149b5f] hover:bg-emerald-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1"
                        >
                          + เติมสต็อก
                        </button>
                        <button
                          onClick={() => handleOpenStockAdjust(chem, 'deduct')}
                          className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs px-3 py-1.5 rounded-lg transition-all border border-slate-300 dark:border-slate-700 cursor-pointer flex items-center gap-1"
                        >
                          - ตัดสต็อก
                        </button>
                      </div>
                    </div>

                    {/* Footer Actions: Print GHS, Edit, Delete */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800/60">
                      <Link
                        href={`/print/${chem.id}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-xl transition-colors shadow-xs font-semibold"
                      >
                        <Printer size={13} className="text-[#149b5f] dark:text-emerald-400" /> ฉลาก GHS
                      </Link>

                      <div className="flex items-center gap-1.5">
                        {chem.quantity > 0 && (
                          <button
                            onClick={() => handleOpenDisposal(chem)}
                            className="px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 border border-rose-200 dark:border-rose-900/60 rounded-lg transition-colors font-bold flex items-center gap-1 cursor-pointer"
                            title="ตัดจำหน่ายและส่งกำจัดของเสียเคมี"
                          >
                            <Recycle size={13} /> ตัดจำหน่าย
                          </button>
                        )}
                        <button
                          onClick={() => handleOpenEdit(chem)}
                          className="px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Edit size={13} /> แก้ไข
                        </button>
                        <button
                          onClick={() => handleDelete(chem.id, chem.name_th)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                  </div>
                ))
              )}
            </div>

            {/* 💻 DESKTOP VIEW: Clean Table (hidden md:block) */}
            <div className="hidden md:block bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[850px]">
                  <thead className="bg-slate-50 dark:bg-[#11141c] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 text-xs uppercase font-bold">
                    <tr>
                      <th className="px-5 py-3.5">สารเคมี (TH / EN)</th>
                      <th className="px-5 py-3.5">สูตร & CAS No.</th>
                      <th className="px-5 py-3.5">ระดับความเสี่ยง</th>
                      <th className="px-5 py-3.5">คงเหลือ & ปรับสต็อก</th>
                      <th className="px-5 py-3.5">ตู้จัดเก็บ</th>
                      <th className="px-5 py-3.5 text-center">ฉลาก GHS</th>
                      <th className="px-5 py-3.5 text-right">การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="text-center py-16 text-[#149b5f]">
                          <Loader2 className="animate-spin inline mr-2" size={24} /> กำลังโหลดข้อมูลสารเคมี...
                        </td>
                      </tr>
                    ) : filteredChemicals.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-12 text-slate-400 text-xs">
                          ไม่พบข้อมูลสารเคมีที่ตรงกับเงื่อนไขการค้นหา
                        </td>
                      </tr>
                    ) : (
                      filteredChemicals.slice(0, perPage).map((chem) => (
                        <tr key={chem.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/30 transition-colors">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              {/* Avatar circle with initial (Horpark Style) */}
                              <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-[#149b5f] dark:text-emerald-300 font-bold flex items-center justify-center shrink-0 border border-emerald-300 dark:border-emerald-800">
                                {chem.name_en?.charAt(0) || chem.name_th.charAt(0)}
                              </div>
                              <div>
                                <strong className="text-slate-900 dark:text-white font-bold block text-sm">{chem.name_th}</strong>
                                <span className="text-xs text-slate-500 dark:text-slate-400">{chem.name_en}</span>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 font-mono text-xs">
                            <span className="text-[#149b5f] dark:text-emerald-400 font-bold block">{chem.formula}</span>
                            <span className="text-slate-500 dark:text-slate-400 text-[11px]">{chem.cas_number || '-'}</span>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`text-[11px] px-2.5 py-1 rounded-full font-bold border inline-flex items-center gap-1.5 ${
                              chem.risk_level === 'ความเสี่ยงสูง' 
                                ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 border-red-300 dark:border-red-900' :
                              chem.risk_level === 'ความเสี่ยงปานกลาง' 
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-300 dark:border-amber-900' :
                              'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-300 dark:border-emerald-900'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                chem.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-500' :
                                chem.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}></span>
                              {chem.risk_level}
                            </span>
                          </td>

                          {/* Quantity with Quick Restock / Deduct Buttons */}
                          <td className="px-5 py-4">
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`font-bold font-mono text-sm ${isChemicalLowStock(chem) ? 'text-red-600 dark:text-red-400 font-black' : 'text-slate-900 dark:text-white'}`}>
                                  {chem.quantity?.toLocaleString()} {chem.unit}
                                </span>
                                {isChemicalLowStock(chem) && (
                                  <span className="text-[10px] bg-red-100 dark:bg-red-950/80 text-red-600 dark:text-red-400 font-bold px-1.5 py-0.5 rounded border border-red-200 dark:border-red-900">
                                    {chem.quantity === 0 ? 'รอระบุยอดจริง' : 'ต่ำกว่าเกณฑ์'}
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">
                                เกณฑ์เตือนขั้นต่ำ: {getEffectiveMinQuantity(chem).toLocaleString()} {chem.unit}
                              </span>

                              {/* Quick Buttons: + เติมของ / - ลดของ / ตัดจำหน่าย */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <button
                                  onClick={() => handleOpenStockAdjust(chem, 'restock')}
                                  className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/70 hover:bg-emerald-100 dark:hover:bg-emerald-900 text-[#149b5f] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                                  title="เติมสต็อกสารเคมี (+ เพิ่มของ)"
                                >
                                  + เติม
                                </button>
                                <button
                                  onClick={() => handleOpenStockAdjust(chem, 'deduct')}
                                  className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                                  title="ตัดสต็อกสารเคมี (- ลดของ)"
                                >
                                  - ตัด
                                </button>
                                {chem.quantity > 0 && (
                                  <button
                                    onClick={() => handleOpenDisposal(chem)}
                                    className="text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 px-2 py-0.5 rounded-md transition-all cursor-pointer"
                                    title="ตัดจำหน่ายของเสียสารเคมีตามมาตรฐาน GHS"
                                  >
                                    🗑️ ตัดจำหน่าย
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-4 text-xs">
                            <div className="space-y-1">
                              <span className="bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40 px-2.5 py-1 rounded-lg inline-block font-medium">
                                {chem.storage_location || 'ชั้นวางทั่วไป'}
                              </span>
                              {(() => {
                                const exp = getChemicalExpiryStatus(chem.expire_date, 30);
                                if (exp.status === 'expired') {
                                  return (
                                    <span className="block w-fit text-[10px] font-bold bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800 px-2 py-0.5 rounded-md">
                                      🔴 {exp.label}
                                    </span>
                                  );
                                }
                                if (exp.status === 'expiring_soon') {
                                  return (
                                    <span className="block w-fit text-[10px] font-bold bg-orange-100 dark:bg-orange-950/80 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-800 px-2 py-0.5 rounded-md">
                                      🟠 {exp.label}
                                    </span>
                                  );
                                }
                                if (exp.status === 'valid') {
                                  return (
                                    <span className="block text-[10px] text-slate-400 font-mono">
                                      หมดอายุ: {exp.label}
                                    </span>
                                  );
                                }
                                return null;
                              })()}
                            </div>
                          </td>

                          <td className="px-5 py-4 text-center">
                            <Link
                              href={`/print/${chem.id}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 px-3 py-1.5 rounded-xl transition-colors shadow-xs"
                            >
                              <Printer size={13} className="text-[#149b5f] dark:text-emerald-400" /> ฉลาก
                            </Link>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEdit(chem)}
                                className="px-2.5 py-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-[#149b5f] bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors font-medium flex items-center gap-1 cursor-pointer"
                                title="แก้ไขข้อมูลสารเคมี"
                              >
                                <Edit size={13} /> แก้ไข
                              </button>
                              <button
                                onClick={() => handleDelete(chem.id, chem.name_th)}
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors cursor-pointer"
                                title="ลบสารเคมีออกจากแล็บนี้"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* Tab 2: Storage Conflicts */}
        {activeTab === 'conflicts' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl shadow-sm">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                <AlertTriangle className="text-amber-500" />
                ระบบตรวจสอบการจัดเก็บสารเคมีร่วมตู้ (Incompatible Storage Audit)
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
                ระบบคำนวณความเข้ากันได้ของสารเคมีทุกขวดในห้องปฏิบัติการ {activeLab?.name_th} หากพบสารที่ห้ามอยู่ใกล้กัน ระบบจะแจ้งเตือนเพื่อความปลอดภัย
              </p>

              {cabinetConflicts.length === 0 ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-8 rounded-2xl text-center">
                  <ShieldCheck size={48} className="text-emerald-600 dark:text-emerald-400 mx-auto mb-3" />
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-1">ปลอดภัย 100%! ไม่พบสารเคมีที่เก็บขัดแย้งกันในแล็บนี้</h4>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">สารเคมีทุกตู้และชั้นวางได้รับการจัดสรรตามหลักความเข้ากันได้ทางเคมีเรียบร้อย</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cabinetConflicts.map((conf, idx) => (
                    <div key={idx} className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 p-5 rounded-2xl">
                      <div className="flex items-center justify-between mb-3 border-b border-red-200 dark:border-red-900/60 pb-2">
                        <h4 className="font-bold text-red-700 dark:text-red-300 flex items-center gap-2 text-base">
                          <AlertCircle size={18} className="text-red-600 dark:text-red-400" /> ตู้ที่มีความเสี่ยง: {conf.cabinetName}
                        </h4>
                        <span className="text-xs bg-red-600 text-white px-3 py-0.5 rounded-full font-bold">
                          พบความขัดแย้ง {conf.conflictingChemicals.length} คู่
                        </span>
                      </div>

                      <div className="space-y-3">
                        {conf.conflictingChemicals.map((pair, pIdx) => (
                          <div key={pIdx} className="bg-white dark:bg-black/60 p-3.5 rounded-xl border border-red-200 dark:border-red-900/40 text-sm shadow-xs">
                            <div className="flex flex-wrap items-center gap-2 text-slate-900 dark:text-white font-medium mb-1">
                              <span className="text-red-600 dark:text-red-400 font-bold">{pair.chemA.name_th}</span>
                              <span className="text-slate-400">↔</span>
                              <span className="text-red-600 dark:text-red-400 font-bold">{pair.chemB.name_th}</span>
                            </div>
                            <p className="text-xs text-amber-700 dark:text-amber-300">{pair.reason}</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              👉 <strong>คำแนะนำ:</strong> ให้ย้ายสารชนิดใดชนิดหนึ่งไปยังตู้เก็บสารเฉพาะทาง
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Audit Logs */}
        {activeTab === 'logs' && (
          <div>
            <UsageLogTable labId={activeLabId} />
          </div>
        )}

        {/* Tab 4: Lab Members & Account Provisioning */}
        {activeTab === 'members' && (
          <LabMembersManager
            labId={activeLabId}
            labName={activeLab?.name_th || ''}
            labCode={activeLab?.lab_code || ''}
          />
        )}

        {/* Tab 5: Lab Incident & Spill Reports */}
        {activeTab === 'incidents' && (
          <LabIncidentsManager
            labId={activeLabId}
            labName={activeLab?.name_th || ''}
            labCode={activeLab?.lab_code || ''}
            currentUser={currentUser}
            onChanged={() => loadLabAndChemicals(activeLabId)}
          />
        )}

        {/* MODAL: Chemical Waste Disposal (ตัดจำหน่าย / ส่งกำจัดของเสียสารเคมี) */}
        {selectedChemForDisposal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0b0d13] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-7 max-w-lg w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                    <Recycle size={20} />
                  </div>
                  <div>
                    <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                      ตัดจำหน่าย / ส่งกำจัดของเสียสารเคมี
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedChemForDisposal.name_th} ({selectedChemForDisposal.formula})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedChemForDisposal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="bg-rose-50/70 dark:bg-rose-950/25 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    ปริมาณที่จะถูกตัดจำหน่ายเป็น 0:
                  </span>
                  <span className="font-mono font-black text-rose-600 dark:text-rose-400 text-sm">
                    {selectedChemForDisposal.quantity?.toLocaleString()} {selectedChemForDisposal.unit}
                  </span>
                </div>
                <div className="pt-2 border-t border-rose-200/70 dark:border-rose-900/50 space-y-1">
                  <p className="font-bold text-rose-800 dark:text-rose-300">
                    ⚠️ ข้อกำหนดการกำจัดของเสียมาตรฐาน GHS:
                  </p>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {selectedChemForDisposal.disposal_instructions ||
                      'ห้ามเทลงท่อระบายน้ำสาธารณะ ให้รวบรวมใส่ถังของเสียอันตรายแยกตามประเภทสารเคมีเพื่อส่งกำจัดโดยบริษัทที่ได้รับอนุญาต'}
                  </p>
                  {Array.isArray(selectedChemForDisposal.ppe) && selectedChemForDisposal.ppe.length > 0 && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                      <strong>อุปกรณ์ PPE ที่ต้องสวมขณะเคลื่อนย้าย:</strong>{' '}
                      {selectedChemForDisposal.ppe.join(', ')}
                    </p>
                  )}
                </div>
              </div>

              <form onSubmit={handleConfirmDisposal} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    สาเหตุการตัดจำหน่าย *
                  </label>
                  <select
                    value={disposalReason}
                    onChange={e => setDisposalReason(e.target.value)}
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
                  >
                    <option value="หมดอายุเสื่อมสภาพ (Expired)">หมดอายุเสื่อมสภาพ (Expired)</option>
                    <option value="เสื่อมสภาพ / ปนเปื้อน (Contaminated)">เสื่อมสภาพ / ปนเปื้อน (Contaminated)</option>
                    <option value="ภาชนะบรรจุชำรุด / รั่วซึม (Damaged Container)">ภาชนะบรรจุชำรุด / รั่วซึม (Damaged Container)</option>
                    <option value="ส่งกำจัดของเสียอันตรายประจำรอบ (Scheduled Disposal)">ส่งกำจัดของเสียอันตรายประจำรอบ (Scheduled Disposal)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    รหัสถังของเสีย / หมายเหตุการส่งกำจัด (บันทึกใน Audit Trail)
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น ถังของเสียกรดอนินทรีย์ HW-ACID-01 ส่งบริษัทกำจัดของเสีย"
                    value={disposalNote}
                    onChange={e => setDisposalNote(e.target.value)}
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedChemForDisposal(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isDisposing}
                    className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-md shadow-rose-600/25 cursor-pointer"
                  >
                    {isDisposing ? <Loader2 size={15} className="animate-spin" /> : <Recycle size={15} />}
                    ยืนยันตัดจำหน่ายและบันทึก Audit Trail
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Add / Edit Chemical */}
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
              
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Beaker className="text-emerald-500" size={22} />
                  {isEditing ? 'แก้ไขข้อมูลสารเคมี' : `เพิ่มสารเคมีเข้า ${activeLab?.name_th}`}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4 text-xs md:text-sm">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ชื่อภาษาไทย *</label>
                    <input
                      type="text"
                      required
                      value={formData.name_th}
                      onChange={(e) => setFormData({ ...formData, name_th: e.target.value })}
                      placeholder="เช่น กรดไฮโดรคลอริก"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ชื่อภาษาอังกฤษ</label>
                    <input
                      type="text"
                      value={formData.name_en}
                      onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                      placeholder="เช่น Hydrochloric Acid"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">สูตรเคมี (Formula) *</label>
                    <input
                      type="text"
                      required
                      value={formData.formula}
                      onChange={(e) => setFormData({ ...formData, formula: e.target.value })}
                      placeholder="เช่น HCl"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">CAS Registry Number *</label>
                    <input
                      type="text"
                      required
                      value={formData.cas_number}
                      onChange={(e) => setFormData({ ...formData, cas_number: e.target.value })}
                      placeholder="เช่น 7647-01-0"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ระดับความเสี่ยง</label>
                    <select
                      value={formData.risk_level}
                      onChange={(e) => setFormData({ ...formData, risk_level: e.target.value as RiskLevel })}
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="ความเสี่ยงต่ำ">🟢 ความเสี่ยงต่ำ</option>
                      <option value="ความเสี่ยงปานกลาง">🟡 ความเสี่ยงปานกลาง</option>
                      <option value="ความเสี่ยงสูง">🔴 ความเสี่ยงสูง</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">กลุ่มปฏิกิริยา (Reactive Group)</label>
                    <select
                      value={formData.reactive_group}
                      onChange={(e) => setFormData({ ...formData, reactive_group: e.target.value as ReactiveGroup })}
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                    >
                      <option value="strong_acid">กรดแร่แก่ (Strong Acid)</option>
                      <option value="weak_acid">กรดอ่อน / กรดอินทรีย์ (Weak Acid)</option>
                      <option value="strong_base">ด่างแก่ (Strong Base)</option>
                      <option value="weak_base">ด่างอ่อน / คาร์บอเนต / บัฟเฟอร์ (Weak Base)</option>
                      <option value="flammable_liquid">ของเหลวไวไฟ (Flammable Liquid)</option>
                      <option value="flammable_solid">ของแข็งไวไฟ (Flammable Solid)</option>
                      <option value="oxidizer">สารออกซิไดซ์แรง (Strong Oxidizer)</option>
                      <option value="water_reactive">สารไวต่อน้ำ / โลหะว่องไว (Water Reactive)</option>
                      <option value="cyanide">สารประกอบไซยาไนด์ (Cyanide)</option>
                      <option value="sulfide">สารประกอบซัลไฟด์ (Sulfide)</option>
                      <option value="organic_solvent">ตัวทำละลายอินทรีย์ทั่วไป (Organic Solvent)</option>
                      <option value="salt_neutral">เกลือและสารทั่วไปที่เป็นกลาง (Neutral / Salt)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">จำนวนคงเหลือ</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-amber-700 dark:text-amber-400 mb-1">จุดเตือนสต็อกขั้นต่ำ (Min Stock)</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={formData.min_quantity}
                      onChange={(e) => setFormData({ ...formData, min_quantity: Number(e.target.value) })}
                      className="w-full bg-white dark:bg-[#111] border border-amber-300 dark:border-amber-800 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">หน่วย (Unit)</label>
                    <input
                      type="text"
                      required
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      placeholder="ml, g, L, kg"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ตู้/ตำแหน่งจัดเก็บ</label>
                    <input
                      type="text"
                      required
                      value={formData.storage_location}
                      onChange={(e) => setFormData({ ...formData, storage_location: e.target.value })}
                      placeholder="เช่น ตู้เก็บกรด AC-01"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">วันหมดอายุสารเคมี</label>
                    <input
                      type="date"
                      value={formData.expire_date}
                      onChange={(e) => setFormData({ ...formData, expire_date: e.target.value })}
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">เลขล็อต (Lot No.)</label>
                    <input
                      type="text"
                      value={formData.lot_no}
                      onChange={(e) => setFormData({ ...formData, lot_no: e.target.value })}
                      placeholder="เช่น LOT-2026-01"
                      className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold cursor-pointer transition-all"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-md shadow-emerald-600/25 flex items-center gap-2 cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                    {isEditing ? 'บันทึกการแก้ไข' : 'เพิ่มสารเคมีเข้าแล็บ'}
                  </button>
                </div>

              </form>

            </div>
          </div>
        )}

        {/* MODAL: สร้างหรือแก้ไขห้องแล็บจากเทมเพลต (Staff / Owner Lab Template Wizard) */}
        <LabTemplateWizardModal
          isOpen={isCreateLabOpen}
          mode={labWizardMode}
          editingLab={labWizardMode === 'edit' ? activeLab || null : null}
          defaultOrganization={activeLab?.organization || currentUser?.organization || ''}
          defaultDepartment={activeLab?.department || currentUser?.department || ''}
          ownerUserId={currentUser?.role === 'staff' ? currentUser?.id : undefined}
          existingLabs={allSystemLabs}
          onClose={() => setIsCreateLabOpen(false)}
          onCompleted={handleLabWizardCompleted}
        />

        {/* MODAL: เติมของ / ลดของ (Quick Stock Adjustment) */}
        {isStockModalOpen && selectedChemForStock && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-[#0b0d13] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2.5 rounded-xl border ${
                    stockActionType === 'restock'
                      ? 'bg-emerald-50 dark:bg-emerald-950 text-[#149b5f] dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                  }`}>
                    {stockActionType === 'restock' ? <Plus size={20} /> : <TrendingDown size={20} />}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {stockActionType === 'restock' ? 'เติมสารเคมีเข้าคลัง (+ เติมของ)' : 'ลด/ตัดสต็อกสารเคมี (- ลดของ)'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedChemForStock.name_th} ({selectedChemForStock.formula})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsStockModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Current Stock Indicator */}
              <div className="bg-slate-50 dark:bg-[#11141c] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">คงเหลือปัจจุบันในคลัง:</span>
                <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                  {selectedChemForStock.quantity?.toLocaleString()} {selectedChemForStock.unit}
                </span>
              </div>

              <form onSubmit={handleStockSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    จำนวนที่ต้องการ{stockActionType === 'restock' ? 'เติมเพิ่ม (+)' : 'ตัดลด (-)'} ({selectedChemForStock.unit}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={stockActionType === 'deduct' ? selectedChemForStock.quantity : 999999}
                    placeholder={`ระบุจำนวน เช่น 500`}
                    value={stockAmount}
                    onChange={(e) => setStockAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-white font-mono font-bold focus:outline-none focus:border-emerald-500 shadow-xs"
                  />
                  {stockAmount && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-mono font-semibold">
                      ยอดคงเหลือหลังปรับปรุง: {' '}
                      <strong>
                        {stockActionType === 'restock' 
                          ? (selectedChemForStock.quantity + Number(stockAmount)).toLocaleString()
                          : Math.max(0, selectedChemForStock.quantity - Number(stockAmount)).toLocaleString()
                        } {selectedChemForStock.unit}
                      </strong>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    หมายเหตุ / วัตถุประสงค์
                  </label>
                  <input
                    type="text"
                    value={stockNote}
                    onChange={(e) => setStockNote(e.target.value)}
                    placeholder="เช่น สั่งซื้อล็อตใหม่, เบิกเตรียมการสอน, ปรับยอดสต็อก"
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-xs"
                  />
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsStockModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingStock}
                    className={`font-bold px-5 py-2.5 rounded-xl text-white flex items-center gap-1.5 cursor-pointer shadow-md transition-all ${
                      stockActionType === 'restock'
                        ? 'bg-[#149b5f] hover:bg-emerald-600 shadow-emerald-600/25'
                        : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/25'
                    }`}
                  >
                    {isSubmittingStock ? <Loader2 className="animate-spin" size={15} /> : <Save size={15} />}
                    {stockActionType === 'restock' ? 'ยืนยันเติมของ' : 'ยืนยันลดของ'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Master Chemical Template Picker Modal (เลือกสารมาตรฐานเข้าแล็บ) */}
        <MasterChemicalPickerModal
          isOpen={isCatalogModalOpen}
          onClose={() => setIsCatalogModalOpen(false)}
          activeLabId={activeLabId}
          activeLabName={activeLab?.name_th || 'ห้องปฏิบัติการ'}
          existingChemicals={chemicals}
          onChemicalAdded={async () => {
            await loadLabAndChemicals(activeLabId);
          }}
        />

      </div>
    </main>
  );
}