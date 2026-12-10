"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import { UserAccount, generateTempPassword } from '@/lib/multi-lab-engine';
import {
  Users,
  UserPlus,
  KeyRound,
  RefreshCw,
  Trash2,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import CredentialHandoverCard, { HandoverCredentials } from '@/components/CredentialHandoverCard';
import UserAvatar from '@/components/UserAvatar';

interface LabMembersManagerProps {
  labId: string;
  labName: string;
  labCode: string;
}

export default function LabMembersManager({ labId, labName, labCode }: LabMembersManagerProps) {
  const [members, setMembers] = useState<UserAccount[]>([]);
  const [labStaff, setLabStaff] = useState<UserAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Create Member Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Newly issued credentials banner (Auto-copied to clipboard)
  const [issuedCreds, setIssuedCreds] = useState<HandoverCredentials | null>(null);

  const loadMembers = async () => {
    setIsLoading(true);
    const allUsers = await hybridDB.getUsers();
    setMembers(
      allUsers.filter(u => u.role === 'student' && Array.isArray(u.assigned_lab_ids) && u.assigned_lab_ids.includes(labId))
    );
    setLabStaff(
      allUsers.filter(u => u.role === 'staff' && Array.isArray(u.assigned_lab_ids) && u.assigned_lab_ids.includes(labId))
    );
    setIsLoading(false);
  };

  useEffect(() => {
    if (labId) {
      loadMembers();
    }
  }, [labId]);

  const handleOpenModal = () => {
    setEmail('');
    setFullName('');
    setTempPassword(generateTempPassword(10));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (tempPassword.trim().length < 6) {
      setFormError('รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await hybridDB.provisionLabUser({
        email,
        full_name: fullName,
        role: 'student',
        lab_ids: [labId],
        temp_password: tempPassword.trim(),
      });

      if (!res.success) {
        setFormError(res.message || 'ไม่สามารถออกบัญชีได้');
      } else {
        setIsModalOpen(false);
        if (res.alreadyExisted) {
          setIssuedCreds({
            email: email.trim().toLowerCase(),
            roleLabel: 'ผู้ใช้งานห้องปฏิบัติการ (Lab User)',
            labSummary: `${labCode} - ${labName}`,
            note: res.message || 'เพิ่มสิทธิ์เข้าห้องปฏิบัติการนี้ให้บัญชีเดิมเรียบร้อยแล้ว',
          });
        } else {
          setIssuedCreds({
            email: email.trim().toLowerCase(),
            roleLabel: 'ผู้ใช้งานห้องปฏิบัติการ (Lab User)',
            labSummary: `${labCode} - ${labName}`,
            tempPassword: tempPassword.trim(),
            note: 'ผู้ใช้งานต้องเปลี่ยนรหัสผ่านใหม่และกรอกข้อมูลส่วนตัวทันทีเมื่อเข้าสู่ระบบครั้งแรก',
          });
        }
        await loadMembers();
      }
    } catch (err: any) {
      setFormError(err.message || 'เกิดข้อผิดพลาด');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetTempPassword = async (member: UserAccount) => {
    const freshPass = generateTempPassword(10);
    if (!confirm(`ต้องการรีเซ็ตรหัสผ่านชั่วคราวใหม่ให้ "${member.full_name}" (${member.email}) หรือไม่?`)) {
      return;
    }
    await hybridDB.resetUserTempPassword(member.id, freshPass);
    setIssuedCreds({
      email: member.email,
      roleLabel: 'ผู้ใช้งานห้องปฏิบัติการ (Lab User)',
      labSummary: `${labCode} - ${labName}`,
      tempPassword: freshPass,
      note: `รีเซ็ตรหัสผ่านชั่วคราวให้ ${member.full_name} เรียบร้อยแล้ว (ระบบจะบังคับตั้งรหัสใหม่เมื่อล็อกอิน)`,
    });
    await loadMembers();
  };

  const handleRemoveFromLab = async (member: UserAccount) => {
    if (!confirm(`ต้องการถอนสิทธิ์ "${member.full_name}" ออกจากห้องแล็บ ${labCode} ใช่หรือไม่?`)) {
      return;
    }
    await hybridDB.removeUserFromLab(member.id, labId);
    await loadMembers();
  };

  return (
    <div className="space-y-5">
      {/* Auto-Copied Issued Credentials Handover Card */}
      <CredentialHandoverCard
        creds={issuedCreds}
        accent="emerald"
        onClose={() => setIssuedCreds(null)}
      />

      {/* Main Card */}
      <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl overflow-hidden shadow-xs">
        <div className="p-5 md:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="text-[#149b5f] dark:text-emerald-400" size={20} />
              สมาชิกผู้ใช้งานในห้องปฏิบัติการ {labCode} ({members.length} คน)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              เฉพาะผู้ที่มีรายชื่อในตารางนี้เท่านั้นที่จะมองเห็นสต๊อกและส่งคำขอเบิกสารเคมีของห้องแล็บนี้ได้
            </p>
            {labStaff.length > 0 && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 font-medium">
                ผู้ดูแลห้องแล็บ: {labStaff.map(s => s.full_name).join(', ')}
              </p>
            )}
          </div>

          <button
            onClick={handleOpenModal}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-md shadow-emerald-600/20 shrink-0 cursor-pointer"
          >
            <UserPlus size={16} /> + ออกบัญชีผู้ใช้งานแล็บ
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#11141c] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 uppercase font-bold">
              <tr>
                <th className="px-6 py-3.5">ชื่อ - นามสกุล</th>
                <th className="px-6 py-3.5">อีเมลเข้าใช้งาน</th>
                <th className="px-6 py-3.5">รหัสประจำตัว / สังกัด</th>
                <th className="px-6 py-3.5">สถานะบัญชี</th>
                <th className="px-6 py-3.5 text-right">การจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-emerald-500">
                    <Loader2 className="animate-spin inline mr-2" size={20} /> กำลังโหลดรายชื่อสมาชิก...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400">
                    ยังไม่มีผู้ใช้งานในห้องปฏิบัติการนี้ กดปุ่ม &ldquo;+ ออกบัญชีผู้ใช้งานแล็บ&rdquo; เพื่อสร้างรหัสเข้าใช้งาน
                  </td>
                </tr>
              ) : (
                members.map(member => (
                  <tr key={member.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-900 dark:text-white">
                      <div className="flex items-center gap-2.5">
                        <UserAvatar
                          avatarUrl={member.avatar_url}
                          fullName={member.full_name}
                          email={member.email}
                          role={member.role}
                          sizeClass="w-8 h-8"
                          textClass="text-xs"
                          roundedClass="rounded-xl"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span>{member.full_name}</span>
                            {member.line_user_id && (
                              <span
                                className="bg-[#06C755]/15 text-[#06C755] border border-[#06C755]/30 px-1.5 py-0.2 rounded text-[9px] font-bold"
                                title="เชื่อมแจ้งเตือน LINE OA แล้ว"
                              >
                                LINE
                              </span>
                            )}
                          </div>
                          {member.position_title && (
                            <p className="text-[10px] font-normal text-slate-500 dark:text-slate-400">
                              {member.position_title}
                            </p>
                          )}
                          {(member.medical_allergy_note || member.emergency_contact) && (
                            <p className="text-[10px] font-normal text-rose-600 dark:text-rose-400 mt-0.5">
                              {member.medical_allergy_note ? `⚕️ ${member.medical_allergy_note}` : ''}
                              {member.medical_allergy_note && member.emergency_contact ? ' • ' : ''}
                              {member.emergency_contact ? `🆘 ${member.emergency_contact}` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-slate-600 dark:text-slate-300">
                      {member.email}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400">
                      {member.student_staff_id ? <span className="font-mono mr-1.5">[{member.student_staff_id}]</span> : null}
                      <span>{member.department || '-'}</span>
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {member.reset_requested_at && (
                          <span className="bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-800 px-2.5 py-0.5 rounded-full text-[10px] font-bold animate-pulse">
                            🔑 ขอรีเซ็ตรหัสผ่านใหม่
                          </span>
                        )}
                        {member.must_change_password ? (
                          <span className="bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            ⏳ รอล็อกอินตั้งค่าครั้งแรก
                          </span>
                        ) : (
                          <span className="bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            ✓ ยืนยันข้อมูลส่วนตัวแล้ว
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleResetTempPassword(member)}
                          className="text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="ออกรหัสผ่านชั่วคราวชุดใหม่"
                        >
                          <KeyRound size={12} /> รีเซ็ตรหัส
                        </button>
                        <button
                          onClick={() => handleRemoveFromLab(member)}
                          className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="นำผู้ใช้ออกจากห้องแล็บนี้"
                        >
                          <Trash2 size={12} /> ถอนสิทธิ์แล็บ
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

      {/* Modal: Provision Lab User */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserPlus size={18} className="text-[#149b5f]" /> ออกบัญชีผู้ใช้งานห้องแล็บ
                </h3>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{labCode} - {labName}</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleProvision} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">อีเมลผู้ใช้งาน (ใช้สำหรับล็อกอิน) *</label>
                <input
                  type="email"
                  required
                  placeholder="เช่น student@rsu.ac.th"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  หากอีเมลนี้มีบัญชีอยู่แล้วในแล็บอื่น ระบบจะเพิ่มสิทธิ์เข้าห้องแล็บนี้ให้โดยไม่เปลี่ยนรหัสผ่านเดิม
                </p>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ชื่อเรียกเบื้องต้น (ผู้ใช้ไปแก้เองได้ภายหลัง)</label>
                <input
                  type="text"
                  placeholder="เช่น นักศึกษาวิจัยรุ่น 66"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">รหัสผ่านชั่วคราว (Temporary Password) *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={tempPassword}
                    onChange={e => setTempPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 font-mono font-bold text-amber-700 dark:text-amber-300 focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setTempPassword(generateTempPassword(8))}
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    title="สุ่มรหัสใหม่"
                  >
                    <RefreshCw size={14} /> สุ่ม
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  เมื่อผู้ใช้นำรหัสนี้ไปล็อกอินครั้งแรก ระบบจะบังคับให้ตั้งรหัสผ่านใหม่และกรอกชื่อ-รหัสประจำตัวทันที
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-[#149b5f] hover:bg-emerald-600 disabled:opacity-50 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  ยืนยันออกบัญชี
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
