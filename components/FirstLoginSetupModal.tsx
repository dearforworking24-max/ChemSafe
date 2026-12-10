"use client";

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { hybridDB } from '@/lib/supabase';
import { hashPassword, evaluatePasswordStrength } from '@/lib/multi-lab-engine';
import { KeyRound, User, ShieldCheck, Loader2, AlertCircle, LogOut } from 'lucide-react';

export default function FirstLoginSetupModal() {
  const pathname = usePathname();
  const router = useRouter();

  const [sessionUser, setSessionUser] = useState<any>(null);
  const [mustSetup, setMustSetup] = useState(false);

  const [fullName, setFullName] = useState('');
  const [studentStaffId, setStudentStaffId] = useState('');
  const [organization, setOrganization] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem('chemSafeUser');
    if (!raw) {
      setMustSetup(false);
      setSessionUser(null);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.must_change_password === true) {
        setSessionUser(parsed);
        setFullName(parsed.full_name || '');
        setStudentStaffId(parsed.student_staff_id || '');
        setOrganization(parsed.organization || '');
        setDepartment(parsed.department || '');
        setPhone(parsed.phone || '');
        setMustSetup(true);
      } else {
        setMustSetup(false);
      }
    } catch (e) {
      setMustSetup(false);
    }
  }, [pathname]);

  if (!mustSetup || !sessionUser) return null;

  const handleCompleteSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!fullName.trim()) {
      setErrorMsg('กรุณากรอกชื่อ-นามสกุลจริง');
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

    setIsSaving(true);
    try {
      const salt = `salt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const hashed = await hashPassword(newPassword, salt);

      await hybridDB.updateUserProfile(sessionUser.id, sessionUser.email, {
        full_name: fullName.trim(),
        student_staff_id: studentStaffId.trim(),
        organization: organization.trim(),
        department: department.trim() || 'ห้องปฏิบัติการเคมี',
        phone: phone.trim(),
        password_hash: hashed,
        salt,
        must_change_password: false,
        reset_requested_at: null,
      });

      setMustSetup(false);
      window.location.reload();
    } catch (err: any) {
      setErrorMsg(err.message || 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('chemSafeUser');
    setMustSetup(false);
    router.push('/login');
    setTimeout(() => window.location.reload(), 100);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0e121b] border border-emerald-300 dark:border-emerald-800/70 rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 md:p-8 shadow-2xl space-y-5 text-slate-800 dark:text-slate-200">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-[#149b5f] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <KeyRound size={24} />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">ตั้งค่าบัญชีในการเข้าใช้งานครั้งแรก</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                กรุณาเปลี่ยนรหัสผ่านชั่วคราวเป็นรหัสผ่านส่วนตัว และกรอกข้อมูลผู้ใช้งานให้ครบถ้วน
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs flex items-center justify-between">
          <span className="text-slate-500">บัญชีอีเมล:</span>
          <strong className="font-mono text-emerald-700 dark:text-emerald-400">{sessionUser.email}</strong>
        </div>

        {errorMsg && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-xs text-red-600 dark:text-red-300 flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCompleteSetup} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ชื่อ - นามสกุลจริง *</label>
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="ระบุชื่อและนามสกุล"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">รหัสนักศึกษา / รหัสบุคลากร *</label>
              <input
                type="text"
                required
                placeholder="เช่น 65012345"
                value={studentStaffId}
                onChange={e => setStudentStaffId(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 font-mono text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              องค์กร / มหาวิทยาลัย / สถาบัน {sessionUser.role === 'staff' ? '*' : ''}
            </label>
            <input
              type="text"
              required={sessionUser.role === 'staff'}
              placeholder="เช่น มหาวิทยาลัยรังสิต (RSU)"
              value={organization}
              onChange={e => setOrganization(e.target.value)}
              className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">สาขาวิชา / หน่วยงาน *</label>
              <input
                type="text"
                required
                placeholder="เช่น สาขาวิชาเคมี"
                value={department}
                onChange={e => setDepartment(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">เบอร์โทรศัพท์ติดต่อ</label>
              <input
                type="tel"
                placeholder="08x-xxx-xxxx"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-emerald-700 dark:text-emerald-400 mb-1">ตั้งรหัสผ่านส่วนตัวใหม่ *</label>
                <input
                  type="password"
                  required
                  placeholder="8+ ตัวอักษร (A-Z, a-z, 0-9)"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-emerald-300 dark:border-emerald-800 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-emerald-700 dark:text-emerald-400 mb-1">ยืนยันรหัสผ่านใหม่ *</label>
                <input
                  type="password"
                  required
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-emerald-300 dark:border-emerald-800 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              เกณฑ์ความปลอดภัย: ความยาวอย่างน้อย 8 ตัวอักษร ประกอบด้วยตัวพิมพ์ใหญ่ (A-Z), ตัวพิมพ์เล็ก (a-z) และตัวเลข (0-9) (เข้ารหัส PBKDF2 100,000 รอบ)
            </p>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleLogout}
              className="text-slate-500 hover:text-red-600 dark:hover:text-red-400 font-semibold flex items-center gap-1.5 px-3 py-2 rounded-xl cursor-pointer"
            >
              <LogOut size={14} /> ออกจากระบบ
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold px-6 py-3 rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/25 cursor-pointer"
            >
              {isSaving ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={16} />}
              บันทึกและเริ่มใช้งานระบบ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
