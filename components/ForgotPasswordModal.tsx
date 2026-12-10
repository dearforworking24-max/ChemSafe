"use client";

import { useState } from 'react';
import {
  X,
  Mail,
  KeyRound,
  ShieldCheck,
  Loader2,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Send,
} from 'lucide-react';
import { hybridDB, isMockDatabaseMode } from '@/lib/supabase';
import { evaluatePasswordStrength } from '@/lib/multi-lab-engine';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  initialEmail?: string;
  onClose: () => void;
}

export default function ForgotPasswordModal({
  isOpen,
  initialEmail = '',
  onClose,
}: ForgotPasswordModalProps) {
  const [tab, setTab] = useState<'email_otp' | 'admin_request'>('email_otp');
  const [email, setEmail] = useState(initialEmail);

  // Email OTP state
  const [otpStage, setOtpStage] = useState<'request' | 'verify' | 'done'>('request');
  const [challengeToken, setChallengeToken] = useState('');
  const [demoPreviewOtp, setDemoPreviewOtp] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // In-app fallback request state
  const [requestNote, setRequestNote] = useState('');
  const [requestDoneMsg, setRequestDoneMsg] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const pwStrength = evaluatePasswordStrength(newPassword);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDemoPreviewOtp(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('กรุณากรอกอีเมลบัญชีผู้ใช้งาน');
      return;
    }

    setIsSubmitting(true);
    try {
      const users = await hybridDB.getUsers();
      const found = users.find(u => u.email.toLowerCase() === cleanEmail);
      if (!found) {
        setErrorMsg('ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาตรวจสอบอีเมลอีกครั้ง');
        setIsSubmitting(false);
        return;
      }
      if (found.status === 'suspended') {
        setErrorMsg('บัญชีนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ');
        setIsSubmitting(false);
        return;
      }

      const resp = await fetch('/api/auth/email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          email: cleanEmail,
          isDemoMode: isMockDatabaseMode(),
        }),
      });
      const data = await resp.json();

      if (!data.ok) {
        setErrorMsg(data.message || 'ไม่สามารถส่งรหัส OTP ทางอีเมลได้');
        setIsSubmitting(false);
        return;
      }

      setChallengeToken(data.challengeToken);
      if (data.delivery === 'demo_preview' && data.demoOtp) {
        setDemoPreviewOtp(data.demoOtp);
      }
      setOtpStage('verify');
    } catch (err: any) {
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการส่งรหัส OTP');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtpAndReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (otpCode.trim().length !== 6) {
      setErrorMsg('กรุณากรอกรหัส OTP 6 หลักให้ครบถ้วน');
      return;
    }
    if (!pwStrength.valid) {
      setErrorMsg(pwStrength.errorMessage || 'รหัสผ่านใหม่ไม่ผ่านเกณฑ์ความปลอดภัย');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    setIsSubmitting(true);
    try {
      const verifyResp = await fetch('/api/auth/email-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: email.trim().toLowerCase(),
          otp: otpCode.trim(),
          challengeToken,
        }),
      });
      const verifyData = await verifyResp.json();
      if (!verifyData.ok) {
        setErrorMsg(verifyData.message || 'รหัส OTP ไม่ถูกต้อง');
        setIsSubmitting(false);
        return;
      }

      const resetRes = await hybridDB.completePasswordResetByEmailOtp(
        email.trim().toLowerCase(),
        newPassword
      );
      if (!resetRes.success) {
        setErrorMsg(resetRes.message || 'ไม่สามารถบันทึกรหัสผ่านใหม่ได้');
        setIsSubmitting(false);
        return;
      }

      setOtpStage('done');
    } catch (err: any) {
      setErrorMsg(err.message || 'เกิดข้อผิดพลาดในการตั้งรหัสผ่านใหม่');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmitAdminRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRequestDoneMsg(null);
    setIsSubmitting(true);

    try {
      const res = await hybridDB.requestInAppPasswordReset(email, requestNote);
      if (!res.success) {
        setErrorMsg(res.message);
      } else {
        setRequestDoneMsg(res.message);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'ไม่สามารถส่งคำขอได้');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto p-6 md:p-7 shadow-2xl space-y-5 text-xs text-slate-800 dark:text-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-[#149b5f] dark:text-emerald-400 flex items-center justify-center shrink-0">
              <KeyRound size={22} />
            </div>
            <div>
              <h2 className="text-base md:text-lg font-black text-slate-900 dark:text-white">
                กู้คืนและรีเซ็ตรหัสผ่านอย่างปลอดภัย
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                เลือกรับรหัส OTP 6 หลักทางอีเมล หรือส่งแจ้งเตือนให้ผู้ดูแลแล็บออกรหัสชั่วคราวใหม่
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-900 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-[#141824] rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setTab('email_otp');
              setErrorMsg(null);
            }}
            className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'email_otp'
                ? 'bg-white dark:bg-[#0e121b] text-[#149b5f] dark:text-emerald-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Mail size={14} /> รับ OTP ทางอีเมล
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('admin_request');
              setErrorMsg(null);
            }}
            className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              tab === 'admin_request'
                ? 'bg-white dark:bg-[#0e121b] text-purple-600 dark:text-purple-400 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <UserCheck size={14} /> แจ้งผู้ดูแลรีเซ็ตให้ในระบบ
          </button>
        </div>

        {errorMsg && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-red-600 dark:text-red-300 flex items-start gap-2">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p>{errorMsg}</p>
              {tab === 'email_otp' && errorMsg.includes('GMAIL_') && (
                <button
                  type="button"
                  onClick={() => {
                    setTab('admin_request');
                    setErrorMsg(null);
                  }}
                  className="text-purple-700 dark:text-purple-300 font-bold underline cursor-pointer"
                >
                  สลับไปใช้การส่งคำขอถึงผู้ดูแลแล็บ/แอดมินทันที →
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: EMAIL OTP FLOW */}
        {tab === 'email_otp' && (
          <>
            {otpStage === 'request' && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    อีเมลบัญชีผู้ใช้งานที่ต้องการรีเซ็ต *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="user@rsu.ac.th หรืออีเมลที่ใช้ล็อกอิน"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    ระบบจะส่งรหัสยืนยันตัวตน 6 หลัก (มีอายุ 10 นาที) ไปยังกล่องจดหมายอีเมลของคุณ
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#149b5f] hover:bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />}
                    ส่งรหัส OTP 6 หลัก
                  </button>
                </div>
              </form>
            )}

            {otpStage === 'verify' && (
              <form onSubmit={handleVerifyOtpAndReset} className="space-y-3.5">
                {demoPreviewOtp ? (
                  <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-3.5 space-y-1">
                    <p className="font-bold text-amber-800 dark:text-amber-300">
                      🧪 [โหมดทดสอบจำลองในเครื่อง] ตัวอย่างอีเมล OTP ที่ส่งถึง {email}:
                    </p>
                    <p className="font-mono text-lg font-black tracking-widest text-amber-900 dark:text-amber-200">
                      {demoPreviewOtp}
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-emerald-800 dark:text-emerald-300">
                    ส่งรหัส OTP 6 หลักไปที่ <strong>{email}</strong> แล้ว กรุณาตรวจสอบกล่องจดหมาย (รวมถึงโฟลเดอร์ Spam)
                  </div>
                )}

                <div>
                  <label className="block font-bold mb-1">กรอกรหัส OTP 6 หลัก *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="เช่น 482915"
                    value={otpCode}
                    onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 font-mono text-base font-bold tracking-widest text-center text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">รหัสผ่านใหม่ *</label>
                    <input
                      type="password"
                      required
                      placeholder="8+ ตัว (A-Z, a-z, 0-9)"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5"
                    />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">ยืนยันรหัสผ่านใหม่ *</label>
                    <input
                      type="password"
                      required
                      placeholder="กรอกซ้ำอีกครั้ง"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5"
                    />
                  </div>
                </div>

                {newPassword && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map(lv => (
                      <div
                        key={lv}
                        className={`h-1.5 rounded-full ${
                          pwStrength.score >= lv
                            ? pwStrength.score >= 3
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                            : 'bg-slate-200 dark:bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setOtpStage('request')}
                    className="text-slate-500 hover:underline cursor-pointer"
                  >
                    ← ขอรหัส OTP ใหม่
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-[#149b5f] hover:bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
                    ยืนยันตั้งรหัสผ่านใหม่
                  </button>
                </div>
              </form>
            )}

            {otpStage === 'done' && (
              <div className="text-center py-6 space-y-3">
                <CheckCircle2 size={42} className="text-emerald-500 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  ตั้งรหัสผ่านใหม่สำเร็จเรียบร้อย!
                </h3>
                <p className="text-slate-500">
                  รหัสผ่านของคุณถูกเข้ารหัสด้วยมาตรฐาน PBKDF2 100,000 รอบแล้ว สามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-[#149b5f] hover:bg-emerald-600 text-white font-bold px-6 py-2.5 rounded-xl cursor-pointer"
                >
                  กลับไปหน้าเข้าสู่ระบบ
                </button>
              </div>
            )}
          </>
        )}

        {/* TAB 2: IN-APP ADMIN / LAB OWNER RESET REQUEST */}
        {tab === 'admin_request' && (
          <>
            {requestDoneMsg ? (
              <div className="text-center py-5 space-y-3">
                <CheckCircle2 size={40} className="text-purple-500 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">ส่งคำขอรีเซ็ตรหัสผ่านสำเร็จ</h3>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{requestDoneMsg}</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-6 py-2.5 rounded-xl cursor-pointer"
                >
                  รับทราบ
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitAdminRequest} className="space-y-3.5">
                <div className="bg-purple-50/70 dark:bg-purple-950/25 border border-purple-200 dark:border-purple-900/50 rounded-xl p-3 text-[11px] text-purple-900 dark:text-purple-200 leading-relaxed">
                  • <strong>ผู้ใช้งานห้องแล็บ:</strong> คำขอจะแจ้งเตือนไปยัง <strong>เจ้าของห้องแล็บ</strong> ของคุณเพื่อออกรหัสชั่วคราวใหม่ให้<br />
                  • <strong>เจ้าของห้องแล็บ:</strong> คำขอจะแจ้งเตือนไปยัง <strong>แอดมินระบบส่วนกลาง</strong> เพื่อออกรหัสชั่วคราวใหม่ให้
                </div>

                <div>
                  <label className="block font-bold mb-1">อีเมลบัญชีผู้ใช้งาน *</label>
                  <input
                    type="email"
                    required
                    placeholder="user@rsu.ac.th"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5"
                  />
                </div>

                <div>
                  <label className="block font-bold mb-1">ข้อความยืนยันตัวตนถึงผู้ดูแล (เช่น ชื่อ-สกุล / เบอร์ติดต่อ)</label>
                  <input
                    type="text"
                    placeholder="เช่น สมชาย รหัส 65012345 รบกวนส่งรหัสใหม่ทางแชทแล็บครับ"
                    value={requestNote}
                    onChange={e => setRequestNote(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    ส่งคำขอรีเซ็ตรหัสผ่าน
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
