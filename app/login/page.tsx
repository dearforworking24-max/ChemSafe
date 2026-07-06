"use client";

import { useState } from 'react';
import { User, Eye, EyeOff, ArrowLeft, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    // จำลองการล็อกอินของผู้ใช้ทั่วไป
    setTimeout(() => {
      if (email && password) {
        // สมมติว่าล็อกอินผ่าน บันทึก state เป็น user
        localStorage.setItem('chemSafeUser', JSON.stringify({ role: 'user', email }));
        window.location.href = '/'; // กลับหน้าแรก
      }
      setIsLoading(false);
    }, 1000);
  };

  return (
    <main className="min-h-screen bg-[#050505] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effect */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-900/10 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#0a0a0a] border border-slate-800 rounded-2xl p-8 relative z-10 shadow-2xl">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center mb-4 border border-slate-700">
            <User size={24} className="text-emerald-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">เข้าสู่ระบบ</h1>
          <p className="text-sm text-slate-400">สำหรับนักวิจัยและเจ้าหน้าที่ห้องปฏิบัติการ</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-5 mb-6">
          {error && (
            <div className="bg-red-950/50 border border-red-900 text-red-500 text-sm px-4 py-3 rounded-xl text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">อีเมล</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@university.edu" 
              className="w-full bg-[#111] border border-slate-800 rounded-xl py-3 px-4 text-slate-200 focus:outline-none focus:border-emerald-600 transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">รหัสผ่าน</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
                className="w-full bg-[#111] border border-slate-800 rounded-xl py-3 pl-4 pr-12 text-slate-200 focus:outline-none focus:border-emerald-600 transition-colors"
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
            className="w-full bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white py-3.5 rounded-xl font-medium transition-colors mt-2"
          >
            {isLoading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
            <ArrowLeft size={16} />
            กลับไปหน้าหลัก
          </Link>
        </div>

        {/* โซนแยกสำหรับ Admin */}
        <div className="pt-6 border-t border-slate-800/80 text-center">
          <p className="text-xs text-slate-500 mb-3">สำหรับเจ้าหน้าที่ดูแลระบบ (Admin)</p>
          <Link 
            href="/admin/login" 
            className="inline-flex items-center gap-2 text-sm text-slate-300 bg-[#111] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 py-2 px-4 rounded-lg transition-all"
          >
            <ShieldAlert size={16} className="text-green-500" />
            เข้าสู่ระบบ
          </Link>
        </div>

      </div>
    </main>
  );
}