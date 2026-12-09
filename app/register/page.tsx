"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import { Beaker, User, ShieldCheck, CheckCircle, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [studentStaffId, setStudentStaffId] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');

  // Primary Lab Affiliation Selection
  const [labs, setLabs] = useState<any[]>([]);
  const [selectedLabId, setSelectedLabId] = useState<string>('');
  const [isLabsLoading, setIsLabsLoading] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadLabs() {
      setIsLabsLoading(true);
      const data = await hybridDB.getLabs();
      setLabs(data);
      if (data.length > 0) {
        setSelectedLabId(data[0].id);
      }
      setIsLabsLoading(false);
    }
    loadLabs();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (labs.length === 0 || !selectedLabId) {
      setError('ไม่สามารถลงทะเบียนได้เนื่องจากยังไม่มีห้องปฏิบัติการในระบบ');
      return;
    }

    if (password !== confirmPassword) {
      setError('รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    if (password.length < 6) {
      setError('รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษรเพื่อความปลอดภัย');
      return;
    }

    setIsLoading(true);
    try {
      // แบบ A: สมาชิกที่สมัครใหม่ได้รับสิทธิ์เริ่มต้นเป็น 'student' (ผู้ใช้งานห้องปฏิบัติการ) เสมอ
      // ส่วนสิทธิ์ 'staff' (ผู้ดูแลแล็บ) จะได้รับการแต่งตั้งและผูกห้องแล็บโดยผู้ดูแลระบบ (Admin) เท่านั้น
      const res = await hybridDB.registerUser({
        email,
        password,
        full_name: fullName,
        role: 'student',
        student_staff_id: studentStaffId,
        department: department || 'ผู้ใช้งานห้องปฏิบัติการ',
        phone,
        assigned_lab_ids: [selectedLabId]
      });

      if (!res.success) {
        setError(res.message || 'เกิดข้อผิดพลาดในการลงทะเบียน');
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อ');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen text-slate-800 dark:text-slate-200 p-4 flex items-center justify-center relative overflow-hidden py-12">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 dark:bg-emerald-950/20 blur-[140px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-xl bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-10 shadow-2xl relative z-10">
        
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-600/25">
            <Beaker size={28} className="text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">สมัครสมาชิกผู้ใช้งานห้องแล็บ</h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs md:text-sm mt-1">ระบบบริหารจัดการคลังสารเคมีและความปลอดภัยห้องปฏิบัติการ</p>
        </div>

        {success ? (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-600 p-8 rounded-2xl text-center space-y-3 animate-in zoom-in-95">
            <CheckCircle size={48} className="text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">ลงทะเบียนสำเร็จเรียบร้อย!</h3>
            <p className="text-sm text-emerald-700 dark:text-emerald-300">
              บัญชีผู้ใช้งานห้องปฏิบัติการของคุณพร้อมใช้งานแล้ว กำลังนำท่านไปหน้าเข้าสู่ระบบ...
            </p>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            
            {error && (
              <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/80 p-3.5 rounded-xl text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Policy Notice Banner (Model A) */}
            <div className="bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-900/50 rounded-2xl p-3.5 text-xs text-slate-700 dark:text-slate-300 space-y-1">
              <div className="font-bold text-blue-700 dark:text-blue-300 flex items-center gap-1.5">
                <User size={15} /> สิทธิ์เริ่มต้น: ผู้ใช้งานห้องปฏิบัติการ (Lab User)
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                สามารถสืบค้นข้อมูลความปลอดภัย สแกน QR Code และส่งคำขอเบิกสารเคมีออนไลน์ได้ทันที (สำหรับอาจารย์หรือเจ้าของห้องแล็บ กรุณาสมัครบัญชีผู้ใช้งานแล้วแจ้งผู้ดูแลระบบเพื่อแต่งตั้งสิทธิ์ผู้ดูแลห้องแล็บ)
              </p>
            </div>

            {/* Primary Laboratory Affiliation */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
                <span>ห้องปฏิบัติการหลักที่สังกัด / เข้าใช้งาน *</span>
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">สามารถขอเบิกข้ามแล็บได้ภายหลัง</span>
              </label>

              {isLabsLoading ? (
                <div className="bg-slate-50 dark:bg-[#111] border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-emerald-600 dark:text-emerald-400" /> กำลังตรวจสอบห้องปฏิบัติการในระบบ...
                </div>
              ) : labs.length === 0 ? (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 p-3.5 rounded-xl text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                  <div>
                    <strong className="block font-bold">ไม่สามารถลงทะเบียนได้ในขณะนี้</strong>
                    <span>ยังไม่มีห้องปฏิบัติการในระบบ กรุณาติดต่อผู้ดูแลระบบส่วนกลาง</span>
                  </div>
                </div>
              ) : (
                <select
                  required
                  value={selectedLabId}
                  onChange={(e) => setSelectedLabId(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                >
                  {labs.map((lab) => (
                    <option key={lab.id} value={lab.id}>
                      {lab.lab_code} - {lab.name_th} ({lab.room_number} • {lab.building})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ชื่อ-นามสกุล *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น สมชาย ใจดี"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">รหัสนักศึกษา / รหัสบุคลากร</label>
                <input
                  type="text"
                  placeholder="เช่น 65012345"
                  value={studentStaffId}
                  onChange={(e) => setStudentStaffId(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">สาขาวิชา / หน่วยงาน</label>
                <input
                  type="text"
                  placeholder="เช่น สาขาวิชาเคมี คณะวิทยาศาสตร์"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">เบอร์โทรศัพท์ติดต่อ</label>
                <input
                  type="tel"
                  placeholder="08x-xxx-xxxx"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">อีเมลผู้ใช้งาน (Email) *</label>
              <input
                type="email"
                required
                placeholder="user@rsu.ac.th หรือ user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">รหัสผ่าน (อย่างน้อย 6 ตัวอักษร) *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ยืนยันรหัสผ่าน *</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || labs.length === 0}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 mt-4 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  กำลังบันทึกข้อมูล...
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  ยืนยันการสมัครสมาชิก
                </>
              )}
            </button>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors">
                <ArrowLeft size={14} /> กลับหน้าหลัก
              </Link>
              <div>
                มีบัญชีอยู่แล้ว?{' '}
                <Link href="/login" className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline">
                  เข้าสู่ระบบ
                </Link>
              </div>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
