"use client";

import { useState } from 'react';
import { Beaker, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // จำลองการตรวจสอบการเข้าสู่ระบบ (Mock Auth)
    setTimeout(() => {
      if (email === 'admin@chemsafe.com' && password === 'admin123') {
        // 👑 1. บันทึกสถานะว่าเป็น admin
        localStorage.setItem('chemSafeUser', JSON.stringify({ role: 'admin', email }));
        window.location.href = '/admin'; // เด้งไปหน้า Dashboard ทันที
        
      } else if (email === 'member@chemsafe.com' && password === 'member123') {
        // 👩‍🔬 2. บันทึกสถานะว่าเป็น member
        localStorage.setItem('chemSafeUser', JSON.stringify({ role: 'member', email }));
        window.location.href = '/scanner'; // เด้งไปหน้าสแกนเบิกสารเคมีทันที
        
      } else {
        // ❌ 3. กรณีอีเมลหรือรหัสผ่านไม่ถูกต้อง
        setError('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
        setIsLoading(false); // ปิดสถานะกำลังโหลด เพื่อให้ผู้ใช้กดล็อกอินใหม่ได้
      }
    }, 1000);
  };

  return (
    <main className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Glow Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-green-900/10 blur-[120px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#0a0a0a] border border-slate-800 rounded-2xl p-8 relative z-10 shadow-2xl">
        
        {/* Logo & Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-green-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-green-900/20">
            <Beaker size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">เข้าสู่ระบบ</h1>
          <p className="text-sm text-slate-400">ChemSafe Management System</p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5 mb-8">
          {error && (
            <div className="bg-red-950/50 border border-red-900 text-red-500 text-sm px-4 py-3 rounded-xl text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">อีเมล</label>
            <div className="relative">
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@chemsafe.com" 
                className="w-full bg-[#111] border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-green-600 transition-colors"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">รหัสผ่าน</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="w-full bg-[#111] border border-slate-800 rounded-xl py-3 pl-4 pr-12 text-slate-200 focus:outline-none focus:border-green-600 transition-colors"
                required
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button 
            type="submit"
            disabled={isLoading || !email || !password}
            className="w-full bg-green-600 hover:bg-green-500 disabled:bg-slate-800 disabled:text-slate-500 text-white py-3.5 rounded-xl font-medium transition-colors mt-2"
          >
            {isLoading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        {/* บัญชีทดสอบ (Test Accounts Note) */}
        <div className="bg-[#111] border border-slate-800 rounded-xl p-4 mb-6">
          <p className="text-xs text-slate-500 mb-2">บัญชีทดสอบ:</p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <span className="text-slate-400">Admin:</span>
            <span className="text-slate-300 font-mono text-right">admin@chemsafe.com / admin123</span>
            <span className="text-slate-400">Member:</span>
            <span className="text-slate-300 font-mono text-right">member@chemsafe.com / member123</span>
          </div>
        </div>

        {/* กลับไปหน้าหลัก */}
        <div className="text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
            <ArrowLeft size={16} />
            กลับไปหน้าหลัก
          </Link>
        </div>

      </div>
    </main>
  );
}