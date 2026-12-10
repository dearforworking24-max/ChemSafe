"use client";

import { useState, useEffect } from 'react';
import { hybridDB, isMockDatabaseMode } from '@/lib/supabase';
import { Beaker, Lock, ShieldCheck, Loader2, AlertCircle, Eye, EyeOff, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ForgotPasswordModal from '@/components/ForgotPasswordModal';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSecondsLeft, setLockoutSecondsLeft] = useState(0);

  useEffect(() => {
    setIsDemoMode(isMockDatabaseMode());
  }, []);

  useEffect(() => {
    if (lockoutSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setLockoutSecondsLeft(prev => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSecondsLeft]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSecondsLeft > 0) return;
    setError(null);
    setIsLoading(true);

    try {
      const res = await hybridDB.loginUser(email.trim(), password);
      if (!res.success || !res.user) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= 5) {
          setLockoutSecondsLeft(60);
          setFailedAttempts(0);
          setError('กรอกรหัสผ่านผิดเกิน 5 ครั้ง ระบบระงับการเข้าสู่ระบบชั่วคราว 60 วินาทีเพื่อป้องกันการสุ่มเดารหัสผ่าน');
        } else {
          setError(`${res.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'} (เหลือโอกาสอีก ${5 - nextFails} ครั้ง)`);
        }
        setIsLoading(false);
        return;
      }
      setFailedAttempts(0);

      // Set active lab to user's assigned lab
      if (res.user.assigned_lab_ids && res.user.assigned_lab_ids.length > 0) {
        hybridDB.setActiveLabId(res.user.assigned_lab_ids[0]);
      }

      // Redirect based on role
      const targetUrl = res.user.role === 'superadmin' ? '/superadmin' : (res.user.role === 'staff' ? '/admin' : '/requisitions');
      router.push(targetUrl);
      setTimeout(() => {
        window.location.href = targetUrl;
      }, 150);
    } catch (err: any) {
      setError(err.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
      setIsLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setIsLoading(true);
    setError(null);

    try {
      const res = await hybridDB.loginUser(demoEmail, demoPass);
      if (res.success && res.user) {
        if (res.user.assigned_lab_ids && res.user.assigned_lab_ids.length > 0) {
          hybridDB.setActiveLabId(res.user.assigned_lab_ids[0]);
        }
        const targetUrl = res.user.role === 'superadmin' ? '/superadmin' : (res.user.role === 'staff' ? '/admin' : '/requisitions');
        router.push(targetUrl);
        setTimeout(() => {
          window.location.href = targetUrl;
        }, 150);
      } else {
        setError(res.message || 'ไม่สามารถเข้าสู่ระบบด้วยบัญชีนี้ได้');
        setIsLoading(false);
      }
    } catch (e: any) {
      setError(e.message || 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ');
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen text-slate-800 dark:text-slate-200 p-4 flex items-center justify-center relative overflow-hidden py-12">
      
      {/* Glow Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 dark:bg-emerald-950/20 blur-[140px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-lg bg-white dark:bg-[#0a0a0a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-10 shadow-2xl relative z-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-600/25">
            <Beaker size={28} className="text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">เข้าสู่ระบบ ChemSafe</h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs md:text-sm mt-1">
            ระบบความปลอดภัยและบริหารคลังสารเคมีอัจฉริยะ (RBAC Enterprise)
          </p>
        </div>

        {/* Quick Demo Credentials Panel — STRICTLY HIDDEN ON PRODUCTION */}
        {isDemoMode && (
          <div className="mb-6 bg-slate-50 dark:bg-[#111] border border-amber-300/70 dark:border-amber-800/60 rounded-2xl p-4">
            <p className="text-xs text-amber-700 dark:text-amber-400 font-bold mb-2 uppercase tracking-wider flex items-center gap-1.5">
              ⚡ บัญชีทดสอบด่วน (เฉพาะโหมด Test / Demo เท่านั้น):
            </p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between bg-white dark:bg-black/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <strong className="text-purple-700 dark:text-purple-300 block font-semibold">👑 Superadmin</strong>
                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">superadmin@chemsafe.com / admin123</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('superadmin@chemsafe.com', 'admin123')}
                  className="bg-purple-100 dark:bg-purple-950/60 hover:bg-purple-200 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  เข้าสู่ระบบ
                </button>
              </div>

              <div className="flex items-center justify-between bg-white dark:bg-black/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <strong className="text-emerald-700 dark:text-emerald-300 block font-semibold">👩‍🔬 Staff 1 (ดูแล 2 แล็บ)</strong>
                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">staff.somchai@chemsafe.com / staff123</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('staff.somchai@chemsafe.com', 'staff123')}
                  className="bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 dark:hover:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  เข้าสู่ระบบ
                </button>
              </div>

              <div className="flex items-center justify-between bg-white dark:bg-black/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div>
                  <strong className="text-blue-700 dark:text-blue-300 block font-semibold">🧪 Lab User (ผู้ใช้งานแล็บ)</strong>
                  <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">student.suda@university.edu / student123</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickDemoLogin('student.suda@university.edu', 'student123')}
                  className="bg-blue-100 dark:bg-blue-950/60 hover:bg-blue-200 dark:hover:bg-blue-900 text-blue-800 dark:text-blue-200 border border-blue-300 dark:border-blue-700 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                >
                  เข้าสู่ระบบ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          
          {error && (
            <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/80 p-3.5 rounded-xl text-red-600 dark:text-red-300 text-xs flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">อีเมลผู้ใช้งาน (Email)</label>
            <input
              type="email"
              required
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">รหัสผ่าน</label>
              <button
                type="button"
                onClick={() => setIsForgotOpen(true)}
                className="text-xs font-bold text-[#149b5f] dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <KeyRound size={12} /> ลืมรหัสผ่าน?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white dark:bg-[#111] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 pr-10 shadow-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || lockoutSecondsLeft > 0}
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 mt-2 cursor-pointer"
          >
            {lockoutSecondsLeft > 0 ? (
              <>
                <Lock size={18} />
                ระงับชั่วคราว รออีก {lockoutSecondsLeft} วินาที...
              </>
            ) : isLoading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                กำลังตรวจสอบรหัสผ่าน...
              </>
            ) : (
              <>
                <ShieldCheck size={18} /> เข้าสู่ระบบ
              </>
            )}
          </button>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Link href="/" className="hover:text-slate-800 dark:hover:text-white shrink-0">
              ← กลับหน้าแรก
            </Link>
            <span className="flex items-center gap-1 text-[11px] text-slate-400">
              <Lock size={12} className="shrink-0" /> บัญชีออกโดยผู้ดูแลห้องปฏิบัติการเท่านั้น
            </span>
          </div>

        </form>

      </div>

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        initialEmail={email}
        onClose={() => setIsForgotOpen(false)}
      />
    </main>
  );
}