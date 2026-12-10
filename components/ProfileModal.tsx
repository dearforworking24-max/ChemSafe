"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import { UserRole, Laboratory, evaluatePasswordStrength } from '@/lib/multi-lab-engine';
import { 
  X, User, Mail, ShieldCheck, Building2, Phone, 
  Key, Lock, Save, CheckCircle, AlertCircle, Loader2
} from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: (updatedUser: any) => void;
}

export default function ProfileModal({ isOpen, onClose, onProfileUpdated }: ProfileModalProps) {
  const [user, setUser] = useState<any>(null);
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [fullName, setFullName] = useState('');
  const [studentStaffId, setStudentStaffId] = useState('');
  const [organization, setOrganization] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');

  // Password Change (Requires Current Password Verification + PBKDF2-100k Strong Policy)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    async function loadProfileAndLabs() {
      const [allLabs, allUsers] = await Promise.all([
        hybridDB.getLabs(),
        hybridDB.getUsers()
      ]);
      setLabs(allLabs);

      const userSession = localStorage.getItem('chemSafeUser');
      if (userSession) {
        try {
          const parsed = JSON.parse(userSession);
          const fullRecord = allUsers.find(
            u => u.id === parsed.id || u.email.toLowerCase() === String(parsed.email || '').toLowerCase()
          );
          const merged = fullRecord ? { ...parsed, ...fullRecord } : parsed;
          setUser(merged);
          setFullName(merged.full_name || '');
          setStudentStaffId(merged.student_staff_id || '');
          setOrganization(merged.organization || '');
          setDepartment(merged.department || '');
          setPhone(merged.phone || '');
        } catch (e) {}
      }
    }

    loadProfileAndLabs();
  }, [isOpen]);

  if (!isOpen || !user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword) {
      if (!currentPassword) {
        setErrorMsg('กรุณากรอกรหัสผ่านปัจจุบันเพื่อยืนยันตัวตนก่อนเปลี่ยนรหัสผ่านใหม่');
        return;
      }
      const strength = evaluatePasswordStrength(newPassword);
      if (!strength.valid) {
        setErrorMsg(strength.errorMessage || 'รหัสผ่านใหม่ไม่ผ่านเกณฑ์ความปลอดภัย');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
        return;
      }
    }

    setIsLoading(true);
    try {
      // 1. If password change requested, verify current password & upgrade hash via PBKDF2-100k first
      if (newPassword) {
        const pwRes = await hybridDB.changeUserPasswordSecurely({
          userId: user.id,
          email: user.email,
          currentPassword,
          newPassword,
        });
        if (!pwRes.success) {
          setErrorMsg(pwRes.message || 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
          setIsLoading(false);
          return;
        }
      }

      // 2. Prepare profile metadata updates
      const profileUpdates: any = {
        full_name: fullName,
        student_staff_id: studentStaffId,
        organization,
        department,
        phone
      };

      // 3. Persist via hybridDB
      await hybridDB.updateUserProfile(user.id, user.email, profileUpdates);

      const updatedData = { ...user, ...profileUpdates };

      setUser(updatedData);
      setSuccessMsg('บันทึกการเปลี่ยนแปลงข้อมูลโปรไฟล์เรียบร้อยแล้ว!');
      if (onProfileUpdated) onProfileUpdated(updatedData);

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการบันทึกข้อมูล');
    } finally {
      setIsLoading(false);
    }
  };

  const getRoleTitle = (role: string) => {
    switch (role) {
      case 'superadmin':
        return '👑 ผู้ดูแลระบบสูงสุด (Superadmin)';
      case 'staff':
        return '👩‍🔬 เจ้าหน้าที่ห้องปฏิบัติการ (Lab Staff)';
      default:
        return '🧪 ผู้ใช้งาน / นักวิจัย (Researcher)';
    }
  };

  const assignedLabNames =
    user.role === 'superadmin'
      ? []
      : labs
          .filter(l => user.assigned_lab_ids?.includes(l.id))
          .map(l => `${l.lab_code} - ${l.name_th} (${l.room_number})`);

  const pwStrength = evaluatePasswordStrength(newPassword);

  return (
    <div className="fixed inset-0 bg-black/70 dark:bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl text-slate-800 dark:text-slate-200">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-emerald-950/60 border border-emerald-500/20 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold text-lg">
              {fullName.charAt(0) || user.email.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">การตั้งค่าบัญชี & โปรไฟล์</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{getRoleTitle(user.role)}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-900 rounded-xl transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-6 space-y-4">
          
          {successMsg && (
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-600 p-3.5 rounded-xl text-emerald-700 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/80 p-3.5 rounded-xl text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Readonly Account Info Box */}
          <div className="bg-slate-50 dark:bg-[#131926] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5"><Mail size={13}/> อีเมลบัญชีผู้ใช้:</span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5"><ShieldCheck size={13}/> สิทธิ์ในระบบ:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{getRoleTitle(user.role)}</span>
            </div>
            {assignedLabNames.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                <span className="text-slate-500 block mb-1 flex items-center gap-1.5"><Building2 size={13}/> ห้องแล็บที่สังกัด/รับผิดชอบ:</span>
                <div className="space-y-1 pl-4">
                  {assignedLabNames.map((name, i) => (
                    <span key={i} className="block text-slate-700 dark:text-slate-300 font-medium">• {name}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Editable Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">ชื่อ-นามสกุล *</label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">รหัสประจำตัว / รหัสพนักงาน</label>
              <input
                type="text"
                placeholder="เช่น USR-001 หรือ 65012345"
                value={studentStaffId}
                onChange={(e) => setStudentStaffId(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">องค์กร / มหาวิทยาลัย / สถาบัน</label>
            <input
              type="text"
              placeholder="เช่น มหาวิทยาลัยรังสิต (RSU)"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">ภาควิชา / สังกัด</label>
              <input
                type="text"
                placeholder="เช่น ภาควิชาเคมี หรือ แล็บวิจัย"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">เบอร์โทรศัพท์ติดต่อ</label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  placeholder="08x-xxx-xxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>
          </div>

          {/* Change Password (PBKDF2-100k + Current Password Verification) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Key size={14} className="text-amber-500" /> เปลี่ยนรหัสผ่านใหม่ (PBKDF2 100,000 รอบ — เว้นว่างหากไม่เปลี่ยน)
              </span>
              {newPassword && (
                <span className={`text-[11px] font-bold ${pwStrength.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                  ระดับความปลอดภัย: {pwStrength.label}
                </span>
              )}
            </h4>

            <div>
              <input
                type="password"
                placeholder="รหัสผ่านปัจจุบัน (จำเป็นต้องกรอกเมื่อต้องการตั้งรหัสผ่านใหม่)"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required={Boolean(newPassword)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <input
                  type="password"
                  placeholder="รหัสผ่านใหม่ (8+ ตัว, A-Z, a-z, 0-9)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="ยืนยันรหัสผ่านใหม่"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            {newPassword && (
              <div className="space-y-1.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map(level => (
                    <div
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${
                        pwStrength.score >= level
                          ? pwStrength.score >= 3
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                          : 'bg-slate-200 dark:bg-slate-800'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  <span className={pwStrength.checks.minLength ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {pwStrength.checks.minLength ? '✓' : '○'} อย่างน้อย 8 ตัวอักษร
                  </span>
                  <span className={pwStrength.checks.hasUpper ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {pwStrength.checks.hasUpper ? '✓' : '○'} พิมพ์ใหญ่ (A-Z)
                  </span>
                  <span className={pwStrength.checks.hasLower ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {pwStrength.checks.hasLower ? '✓' : '○'} พิมพ์เล็ก (a-z)
                  </span>
                  <span className={pwStrength.checks.hasNumber ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-slate-400'}>
                    {pwStrength.checks.hasNumber ? '✓' : '○'} ตัวเลข (0-9)
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all"
            >
              {isLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  กำลังบันทึก...
                </>
              ) : (
                <>
                  <Save size={15} />
                  บันทึกข้อมูล
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
