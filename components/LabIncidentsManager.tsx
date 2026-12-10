"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import {
  LabIncidentReport,
  IncidentType,
  IncidentSeverity,
} from '@/lib/multi-lab-engine';
import {
  AlertOctagon,
  Plus,
  CheckCircle2,
  Clock,
  MapPin,
  FlaskConical,
  Loader2,
  X,
  Send,
  ShieldCheck,
} from 'lucide-react';

interface LabIncidentsManagerProps {
  labId: string;
  labName: string;
  labCode: string;
  currentUser: any;
  onChanged?: () => void;
}

export const INCIDENT_TYPE_LABELS: Record<IncidentType, string> = {
  spill: '🧪 สารเคมีหกรั่วไหล (Chemical Spill)',
  exposure: '🩹 สารเคมีสัมผัสร่างกาย / กระเด็นเข้าตา',
  fire_fume: '🔥 ประกายไฟ / ควัน / ไอระเหยพิษรั่วไหล',
  broken_container: '🫙 ภาชนะบรรจุสารเคมีแตก / ชำรุด',
  equipment_fault: '⚙️ ตู้ดูดควัน / อุปกรณ์ฉุกเฉินขัดข้อง',
  other: '📋 อุบัติเหตุหรือความเสี่ยงอื่นๆ ในห้องแล็บ',
};

export const INCIDENT_SEVERITY_META: Record<
  IncidentSeverity,
  { label: string; badgeClass: string }
> = {
  low: {
    label: 'เล็กน้อย (Low)',
    badgeClass:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
  },
  medium: {
    label: 'ปานกลาง (Medium)',
    badgeClass:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-300 dark:border-amber-800',
  },
  high: {
    label: 'รุนแรง (High)',
    badgeClass:
      'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300 border-orange-300 dark:border-orange-800',
  },
  critical: {
    label: 'วิกฤตฉุกเฉิน (Critical)',
    badgeClass:
      'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300 border-red-300 dark:border-red-800 animate-pulse',
  },
};

export default function LabIncidentsManager({
  labId,
  labName,
  labCode,
  currentUser,
  onChanged,
}: LabIncidentsManagerProps) {
  const [reports, setReports] = useState<LabIncidentReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create New Incident Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [incidentType, setIncidentType] = useState<IncidentType>('spill');
  const [severity, setSeverity] = useState<IncidentSeverity>('medium');
  const [chemicalName, setChemicalName] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resolve Modal State
  const [resolvingReport, setResolvingReport] = useState<LabIncidentReport | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  const loadReports = async () => {
    setIsLoading(true);
    const data = await hybridDB.getIncidentReports(labId);
    setReports(data);
    setIsLoading(false);
  };

  useEffect(() => {
    if (labId) {
      loadReports();
    }
  }, [labId]);

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      await hybridDB.createIncidentReport({
        lab_id: labId,
        lab_name: `${labCode} - ${labName}`,
        reporter_id: currentUser.id,
        reporter_name: currentUser.full_name || currentUser.email,
        reporter_email: currentUser.email,
        incident_type: incidentType,
        severity,
        chemical_name: chemicalName.trim(),
        location_detail: locationDetail.trim(),
        description: description.trim(),
      });
      setIsCreateOpen(false);
      setChemicalName('');
      setLocationDetail('');
      setDescription('');
      await loadReports();
      if (onChanged) onChanged();
    } catch (err: any) {
      alert(err?.message || 'ไม่สามารถบันทึกรายงานอุบัติเหตุได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingReport || !resolutionNote.trim()) return;
    setIsResolving(true);
    try {
      await hybridDB.resolveIncidentReport(
        resolvingReport.id,
        resolutionNote.trim(),
        currentUser?.full_name || currentUser?.email || 'ผู้ดูแลห้องปฏิบัติการ',
        'resolved'
      );
      setResolvingReport(null);
      setResolutionNote('');
      await loadReports();
      if (onChanged) onChanged();
    } catch (err: any) {
      alert(err?.message || 'ไม่สามารถบันทึกการปิดเคสได้');
    } finally {
      setIsResolving(false);
    }
  };

  const openCount = reports.filter(r => r.status !== 'resolved').length;

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl overflow-hidden shadow-xs">
        {/* Header */}
        <div className="p-5 md:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertOctagon className="text-red-600 dark:text-red-400" size={20} />
                บันทึกอุบัติเหตุและสารเคมีรั่วไหลประจำห้องแล็บ {labCode}
              </h3>
              {openCount > 0 ? (
                <span className="bg-red-100 dark:bg-red-950/80 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-800 px-2.5 py-0.5 rounded-full text-xs font-bold">
                  รอดำเนินการ {openCount} เคส
                </span>
              ) : (
                <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-2.5 py-0.5 rounded-full text-xs font-bold">
                  ไม่มีเหตุค้างดำเนินการ
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              รับแจ้งเหตุฉุกเฉินจากสมาชิกภายในห้องปฏิบัติการนี้ พร้อมส่งแจ้งเตือนผ่าน LINE OA และบันทึกมาตรการแก้ไขเพื่อความปลอดภัย
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-md shadow-red-600/20 shrink-0 cursor-pointer"
          >
            <Plus size={16} /> บันทึกเหตุการณ์ใหม่
          </button>
        </div>

        {/* List */}
        <div className="p-5 md:p-6">
          {isLoading ? (
            <div className="py-12 text-center text-emerald-500 text-xs">
              <Loader2 className="animate-spin inline mr-2" size={20} /> กำลังโหลดรายงานอุบัติเหตุ...
            </div>
          ) : reports.length === 0 ? (
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/50 rounded-2xl p-8 text-center space-y-2">
              <ShieldCheck size={42} className="text-emerald-600 dark:text-emerald-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                ยังไม่มีรายงานอุบัติเหตุหรือสารเคมีหกรั่วไหลในห้องแล็บ {labCode}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                เมื่อนักศึกษาหรือผู้วิจัยแจ้งเหตุจากหน้า &ldquo;ช่วยเหลือ &amp; สายด่วน&rdquo; ระบบจะส่งแจ้งเตือนเข้า LINE OA และแสดงรายการที่นี่ทันที
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reports.map(rep => {
                const sev = INCIDENT_SEVERITY_META[rep.severity] || INCIDENT_SEVERITY_META.medium;
                return (
                  <div
                    key={rep.id}
                    className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
                      rep.status === 'resolved'
                        ? 'bg-slate-50/70 dark:bg-[#111520] border-slate-200 dark:border-slate-800'
                        : 'bg-red-50/30 dark:bg-red-950/15 border-red-200 dark:border-red-900/60'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/70 dark:border-slate-800 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-black text-red-600 dark:text-red-400">
                          {rep.incident_no}
                        </span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${sev.badgeClass}`}>
                          {sev.label}
                        </span>
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {INCIDENT_TYPE_LABELS[rep.incident_type] || rep.incident_type}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {rep.status === 'resolved' ? (
                          <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1">
                            <CheckCircle2 size={13} /> แก้ไขและปิดเคสแล้ว
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingReport(rep);
                              setResolutionNote('');
                            }}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                          >
                            <CheckCircle2 size={14} /> บันทึกการแก้ไข & ปิดเคส
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <MapPin size={14} className="text-red-500 shrink-0" />
                        <span>
                          <strong>จุดเกิดเหตุ:</strong> {rep.location_detail}
                        </span>
                      </div>
                      {rep.chemical_name && (
                        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                          <FlaskConical size={14} className="text-amber-500 shrink-0" />
                          <span>
                            <strong>สารที่เกี่ยวข้อง:</strong> {rep.chemical_name}
                          </span>
                        </div>
                      )}
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                        <Clock size={14} className="shrink-0" />
                        <span>
                          แจ้งโดย {rep.reporter_name} •{' '}
                          {new Date(rep.created_at).toLocaleString('th-TH')}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-800 dark:text-slate-200 bg-white dark:bg-[#0b0e16] p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 leading-relaxed">
                      {rep.description}
                    </p>

                    {rep.resolution_note && (
                      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3 rounded-xl text-xs space-y-1">
                        <p className="font-bold text-emerald-800 dark:text-emerald-300">
                          ✓ บันทึกการเก็บกู้และมาตรการป้องกัน ({rep.resolved_by || 'ผู้ดูแลห้องแล็บ'}):
                        </p>
                        <p className="text-emerald-900 dark:text-emerald-100">{rep.resolution_note}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Create Incident */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertOctagon size={18} className="text-red-600" /> บันทึกอุบัติเหตุ / สารเคมีรั่วไหลในแล็บ
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {labCode} - {labName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateReport} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ประเภทเหตุการณ์ *
                  </label>
                  <select
                    value={incidentType}
                    onChange={e => setIncidentType(e.target.value as IncidentType)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  >
                    {Object.entries(INCIDENT_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ระดับความรุนแรง *
                  </label>
                  <select
                    value={severity}
                    onChange={e => setSeverity(e.target.value as IncidentSeverity)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  >
                    <option value="low">🟢 เล็กน้อย (ควบคุมได้เอง)</option>
                    <option value="medium">🟡 ปานกลาง (ต้องใช้ชุด Spill Kit)</option>
                    <option value="high">🟠 รุนแรง (มีผู้สัมผัสสาร / ต้องกั้นพื้นที่)</option>
                    <option value="critical">🔴 วิกฤตฉุกเฉิน (ไฟไหม้ / แก๊สพิษ / ส่งแพทย์)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    จุดเกิดเหตุภายในห้องแล็บ *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="เช่น หน้าตู้ดูดควัน A-01 / โต๊ะวิจัย 2"
                    value={locationDetail}
                    onChange={e => setLocationDetail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    สารเคมีที่เกี่ยวข้อง (ถ้ามี)
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น กรดซัลฟิวริก 98% ประมาณ 50 ml"
                    value={chemicalName}
                    onChange={e => setChemicalName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  รายละเอียดเหตุการณ์และการดำเนินการเบื้องต้น *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="อธิบายสาเหตุ อาการผู้ได้รับผลกระทบ (ถ้ามี) และการควบคุมพื้นที่เบื้องต้น..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  บันทึกและแจ้งเตือน LINE OA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Resolve Incident */}
      {resolvingReport && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-600" /> บันทึกการแก้ไขและปิดเคส
                </h3>
                <p className="text-xs font-mono text-red-600 dark:text-red-400">
                  {resolvingReport.incident_no} • {resolvingReport.location_detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResolvingReport(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleResolveSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  วิธีการเก็บกู้ / การปฐมพยาบาล / มาตรการป้องกันซ้ำ *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="เช่น ดูดซับกรดด้วยชุด Spill Kit นำส่งถังของเสียอันตรายรหัส HW-01 และตรวจสอบระบบระบายอากาศเรียบร้อย..."
                  value={resolutionNote}
                  onChange={e => setResolutionNote(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingReport(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isResolving}
                  className="bg-[#149b5f] hover:bg-emerald-600 disabled:opacity-50 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isResolving ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}
                  ยืนยันปิดเคสปลอดภัย
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
