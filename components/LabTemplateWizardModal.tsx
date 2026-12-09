"use client";

import { useEffect, useMemo, useState } from 'react';
import {
  Building,
  Sparkles,
  CheckCircle2,
  X,
  Save,
  Loader2,
  Layers,
  Beaker,
  GraduationCap,
} from 'lucide-react';
import { hybridDB } from '@/lib/supabase';
import {
  Laboratory,
  LAB_TEMPLATES,
  getTemplateChemicals,
  UserAccount,
} from '@/lib/multi-lab-engine';

interface LabTemplateWizardModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  inline?: boolean;
  onClose?: () => void;
  editingLab?: Laboratory | null;
  defaultOrganization?: string;
  defaultDepartment?: string;
  ownerUserId?: string;
  allowSelectOwner?: boolean;
  staffUsers?: UserAccount[];
  existingLabs?: Laboratory[];
  onCompleted: (lab: Laboratory, seededCount: number) => Promise<void> | void;
}

export default function LabTemplateWizardModal({
  isOpen,
  mode,
  inline = false,
  onClose,
  editingLab = null,
  defaultOrganization = '',
  defaultDepartment = '',
  ownerUserId,
  allowSelectOwner = false,
  staffUsers = [],
  existingLabs = [],
  onCompleted,
}: LabTemplateWizardModalProps) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('tpl-organic');
  const [addonTemplateId, setAddonTemplateId] = useState<string>('');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string>(ownerUserId || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [form, setForm] = useState({
    organization: defaultOrganization || '',
    lab_code: '',
    name_th: '',
    name_en: '',
    building: '',
    room_number: '',
    department: defaultDepartment || '',
    description: '',
    is_active: true,
  });

  const existingOrganizations = useMemo(() => {
    const set = new Set<string>();
    for (const l of existingLabs) {
      if (l.organization && l.organization !== 'ไม่ระบุองค์กร / มหาวิทยาลัย') {
        set.add(l.organization.trim());
      }
    }
    if (defaultOrganization) set.add(defaultOrganization.trim());
    return Array.from(set);
  }, [existingLabs, defaultOrganization]);

  const applyTemplateDefaults = (tplId: string, preserveOrg?: string) => {
    const tpl = LAB_TEMPLATES.find(t => t.id === tplId) || LAB_TEMPLATES[0];
    setSelectedTemplateId(tpl.id);
    const samePrefixCount = existingLabs.filter(l =>
      l.lab_code?.toUpperCase().startsWith(tpl.code_prefix)
    ).length;
    const nextNum = String(samePrefixCount + 1).padStart(2, '0');

    setForm(prev => ({
      ...prev,
      organization: preserveOrg !== undefined ? preserveOrg : prev.organization || defaultOrganization || '',
      lab_code: `${tpl.code_prefix}-${nextNum}`,
      name_th: tpl.name_th || '',
      name_en: tpl.name_en || '',
      building: tpl.default_building || prev.building || 'อาคารวิทยาศาสตร์',
      room_number: prev.room_number || 'SC-101',
      department: tpl.default_department || defaultDepartment || prev.department || 'สาขาวิชาเคมี',
      description: tpl.description || '',
      is_active: true,
    }));
  };

  useEffect(() => {
    if (!isOpen && !inline) return;
    setErrorMsg(null);
    setAddonTemplateId('');
    setSelectedOwnerId(ownerUserId || '');

    if (mode === 'edit' && editingLab) {
      setForm({
        organization: editingLab.organization || defaultOrganization || '',
        lab_code: editingLab.lab_code || '',
        name_th: editingLab.name_th || '',
        name_en: editingLab.name_en || '',
        building: editingLab.building || '',
        room_number: editingLab.room_number || '',
        department: editingLab.department || '',
        description: editingLab.description || '',
        is_active: editingLab.is_active ?? true,
      });
    } else {
      applyTemplateDefaults('tpl-organic', defaultOrganization || '');
    }
  }, [isOpen, inline, mode, editingLab?.id, defaultOrganization, ownerUserId]);

  if (!isOpen && !inline) return null;

  const previewChemicals = mode === 'create' ? getTemplateChemicals(selectedTemplateId) : [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.organization.trim()) {
      setErrorMsg('กรุณาระบุชื่อองค์กร / มหาวิทยาลัย / สถาบัน');
      return;
    }
    if (!form.lab_code.trim() || !form.name_th.trim()) {
      setErrorMsg('กรุณาระบุรหัสห้องแล็บและชื่อห้องปฏิบัติการ');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'edit' && editingLab) {
        const updates: Partial<Laboratory> = {
          organization: form.organization.trim(),
          lab_code: form.lab_code.trim().toUpperCase(),
          name_th: form.name_th.trim(),
          name_en: form.name_en.trim() || form.name_th.trim(),
          building: form.building.trim(),
          room_number: form.room_number.trim(),
          department: form.department.trim(),
          description: form.description.trim(),
          is_active: form.is_active,
        };
        await hybridDB.updateLab(editingLab.id, updates);

        let addedCount = 0;
        if (addonTemplateId && addonTemplateId !== 'tpl-blank') {
          addedCount = await hybridDB.applyTemplateToLab(editingLab.id, addonTemplateId);
        }

        await onCompleted({ ...editingLab, ...updates }, addedCount);
      } else {
        const targetOwner = allowSelectOwner ? selectedOwnerId || undefined : ownerUserId;
        const result = await hybridDB.createLabFromTemplate({
          lab: {
            organization: form.organization.trim(),
            lab_code: form.lab_code.trim().toUpperCase(),
            name_th: form.name_th.trim(),
            name_en: form.name_en.trim() || form.name_th.trim(),
            building: form.building.trim() || 'อาคารปฏิบัติการ',
            room_number: form.room_number.trim() || '-',
            department: form.department.trim() || 'สาขาวิชาเคมี',
            description: form.description.trim(),
            is_active: true,
          },
          templateId: selectedTemplateId,
          ownerUserId: targetOwner,
        });
        await onCompleted(result.lab, result.seededCount);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'ไม่สามารถบันทึกข้อมูลห้องปฏิบัติการได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardContent = (
    <div
      className={`bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full ${
        inline ? 'max-w-4xl mx-auto p-6 md:p-8 shadow-xl' : 'max-w-3xl max-h-[92vh] overflow-y-auto p-6 md:p-8 shadow-2xl'
      } space-y-6 text-slate-800 dark:text-slate-200`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-[#149b5f] dark:text-emerald-400 flex items-center justify-center shrink-0">
            {mode === 'edit' ? <Building size={24} /> : <Sparkles size={24} />}
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
              {mode === 'edit'
                ? 'แก้ไขข้อมูลห้องปฏิบัติการและสังกัดองค์กร'
                : inline
                ? 'เริ่มต้นสร้างห้องปฏิบัติการของคุณจากเทมเพลตมาตรฐาน'
                : 'สร้างห้องปฏิบัติการใหม่จากเทมเพลตมาตรฐาน'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {mode === 'edit'
                ? 'เจ้าของห้องแล็บสามารถปรับปรุงชื่อแล็บ อาคาร เลขห้อง และชื่อองค์กร/มหาวิทยาลัยได้ด้วยตนเอง'
                : 'เลือกประเภทห้องแล็บ ระบบจะเตรียมโครงสร้างห้อง ตู้เก็บตามหลัก GHS และรายการสารเคมีมาตรฐาน (ยอดตั้งต้น 0) ให้พร้อมแก้ไขต่อได้ทันที'}
            </p>
          </div>
        </div>
        {!inline && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-900 cursor-pointer"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-xs text-red-600 dark:text-red-300 font-semibold">
          {errorMsg}
        </div>
      )}

      {/* Template Picker Grid (Create Mode) */}
      {mode === 'create' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Layers size={14} className="text-[#149b5f]" />
              1. เลือกเทมเพลตห้องปฏิบัติการตั้งต้น
            </label>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
              {previewChemicals.length > 0
                ? `เตรียมรายการสารเคมีมาตรฐาน ${previewChemicals.length} ชนิด (สต็อกเริ่มต้น 0)`
                : 'ห้องแล็บเปล่า (ไม่ดึงสารเคมีตั้งต้น)'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {LAB_TEMPLATES.map(tpl => {
              const count = getTemplateChemicals(tpl.id).length;
              const isSelected = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplateDefaults(tpl.id)}
                  className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'border-[#149b5f] bg-emerald-50/80 dark:bg-emerald-950/40 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-slate-700 bg-slate-50/60 dark:bg-[#111520]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
                        {tpl.badge}
                      </span>
                      {isSelected && <CheckCircle2 size={15} className="text-[#149b5f] shrink-0" />}
                    </div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {tpl.name_th || 'ห้องปฏิบัติการเปล่า (กำหนดเอง)'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[10px] font-bold">
                    <span className="text-slate-400 font-mono">{tpl.code_prefix}</span>
                    <span className={count > 0 ? 'text-[#149b5f] dark:text-emerald-400' : 'text-slate-400'}>
                      {count > 0 ? `📦 ${count} สารมาตรฐาน` : '0 สารตั้งต้น'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Form Details */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="pt-1">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-2">
            <GraduationCap size={15} className="text-purple-600 dark:text-purple-400" />
            {mode === 'create' ? '2. ข้อมูลองค์กร / มหาวิทยาลัย และรายละเอียดห้องแล็บ (แก้ไขได้ทุกช่อง)' : 'ข้อมูลสังกัดองค์กรและรายละเอียดห้องแล็บ'}
          </label>

          <div className="bg-purple-50/60 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/50 rounded-2xl p-3.5 mb-3">
            <label className="block font-bold text-purple-900 dark:text-purple-200 mb-1">
              ชื่อองค์กร / มหาวิทยาลัย / สถาบัน *
            </label>
            <input
              type="text"
              required
              list="chemsafe-org-suggestions"
              placeholder="เช่น มหาวิทยาลัยรังสิต (RSU), จุฬาลงกรณ์มหาวิทยาลัย, ศูนย์วิจัย..."
              value={form.organization}
              onChange={e => setForm({ ...form, organization: e.target.value })}
              className="w-full bg-white dark:bg-[#11141c] border border-purple-300 dark:border-purple-800 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-purple-500"
            />
            <datalist id="chemsafe-org-suggestions">
              {existingOrganizations.map(org => (
                <option key={org} value={org} />
              ))}
            </datalist>
            <p className="text-[11px] text-purple-700/80 dark:text-purple-300/80 mt-1">
              ใช้สำหรับจัดกลุ่มให้ผู้ดูแลระบบส่วนกลางตรวจสอบได้ว่าแต่ละองค์กรหรือมหาวิทยาลัยมีห้องปฏิบัติการใดบ้าง
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">รหัสห้องแล็บ (Lab Code) *</label>
              <input
                type="text"
                required
                placeholder="เช่น LAB-ORG-01"
                value={form.lab_code}
                onChange={e => setForm({ ...form, lab_code: e.target.value.toUpperCase() })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ชื่อห้องปฏิบัติการ (ภาษาไทย) *</label>
              <input
                type="text"
                required
                placeholder="เช่น ห้องปฏิบัติการเคมีอินทรีย์"
                value={form.name_th}
                onChange={e => setForm({ ...form, name_th: e.target.value })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ชื่อภาษาอังกฤษ (English Name)</label>
              <input
                type="text"
                placeholder="e.g. Organic Chemistry Laboratory"
                value={form.name_en}
                onChange={e => setForm({ ...form, name_en: e.target.value })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">คณะ / สาขาวิชา / หน่วยงาน</label>
              <input
                type="text"
                placeholder="เช่น สาขาวิชาเคมี คณะวิทยาศาสตร์"
                value={form.department}
                onChange={e => setForm({ ...form, department: e.target.value })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">อาคาร / สถานที่ตั้ง</label>
              <input
                type="text"
                placeholder="เช่น อาคารวิทยาศาสตร์ (Science Complex)"
                value={form.building}
                onChange={e => setForm({ ...form, building: e.target.value })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">หมายเลขห้อง</label>
              <input
                type="text"
                placeholder="เช่น SC-301"
                value={form.room_number}
                onChange={e => setForm({ ...form, room_number: e.target.value })}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">คำอธิบายเพิ่มเติม</label>
            <textarea
              rows={2}
              placeholder="ระบุขอบเขตงานทดลองหรือข้อกำหนดเฉพาะของห้องแล็บ..."
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
            />
          </div>

          {/* Optional Owner Selector for Superadmin */}
          {mode === 'create' && allowSelectOwner && (
            <div className="mt-3 bg-slate-50 dark:bg-[#121622] border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                มอบหมายเจ้าของห้องแล็บ (Staff) ทันที (ไม่บังคับ — กำหนดภายหลังได้)
              </label>
              <select
                value={selectedOwnerId}
                onChange={e => setSelectedOwnerId(e.target.value)}
                className="w-full bg-white dark:bg-[#0e121b] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
              >
                <option value="">-- ยังไม่ระบุเจ้าของแล็บ (ผูกภายหลังได้) --</option>
                {staffUsers.map(u => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} ({u.email}){u.organization ? ` • ${u.organization}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Add-on Starter Pack in Edit Mode */}
          {mode === 'edit' && (
            <div className="mt-3 bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-3.5 space-y-1.5">
              <label className="block font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <Beaker size={14} /> ดึงชุดสารเคมีมาตรฐานจากเทมเพลตเพิ่มเข้าแล็บนี้ (ตัวเลือกเสริม)
              </label>
              <select
                value={addonTemplateId}
                onChange={e => setAddonTemplateId(e.target.value)}
                className="w-full bg-white dark:bg-[#0e121b] border border-emerald-300 dark:border-emerald-800 rounded-xl px-3 py-2 text-slate-800 dark:text-slate-200"
              >
                <option value="">-- ไม่ดึงเพิ่ม (แก้ไขเฉพาะข้อมูลห้องแล็บ) --</option>
                {LAB_TEMPLATES.filter(t => t.id !== 'tpl-blank').map(t => (
                  <option key={t.id} value={t.id}>
                    + นำเข้าชุด {t.name_th} ({getTemplateChemicals(t.id).length} รายการ เฉพาะสารที่ยังไม่มี • ยอดตั้งต้น 0)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
          {!inline && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold px-6 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {mode === 'edit'
              ? 'บันทึกการแก้ไขห้องแล็บ'
              : previewChemicals.length > 0
              ? `สร้างห้องแล็บ + เตรียมสารตั้งต้น ${previewChemicals.length} ชนิด`
              : 'สร้างห้องแล็บเปล่า'}
          </button>
        </div>
      </form>
    </div>
  );

  if (inline) {
    return cardContent;
  }

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
      {cardContent}
    </div>
  );
}
