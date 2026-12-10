"use client";

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { 
  Beaker, Home, Search, ShieldAlert, FileText, 
  Package, CheckSquare, QrCode, PlusCircle, Shield, 
  Users, HelpCircle, LogOut, LogIn, UserPlus, ChevronDown, 
  Building2, LifeBuoy, AlertTriangle, X, Sun, Moon,
  LayoutDashboard, User, Settings, Sparkles, Sliders, AlertOctagon,
  BarChart3, RefreshCw
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { hybridDB, isMockDatabaseMode } from '@/lib/supabase';
import { Laboratory, UserRole } from '@/lib/multi-lab-engine';
import { useTheme } from '@/components/ThemeProvider';
import ProfileModal from '@/components/ProfileModal';
import UserAvatar from '@/components/UserAvatar';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');
  const { theme, toggleTheme } = useTheme();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<UserRole>('guest');
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userAvatar, setUserAvatar] = useState<string>('');

  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [activeLabId, setActiveLabId] = useState<string>('lab-org-01');
  const [pendingReqCount, setPendingReqCount] = useState<number>(0);
  const [openIncidentCount, setOpenIncidentCount] = useState<number>(0);
  const [openTicketCount, setOpenTicketCount] = useState<number>(0);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isMockMode, setIsMockMode] = useState(false);

  useEffect(() => {
    setIsMockMode(isMockDatabaseMode());
    async function loadData() {
      const userSession = localStorage.getItem('chemSafeUser');
      if (!userSession) {
        setIsLoggedIn(false);
        setUserRole('guest');
        setLabs([]);
        return;
      }

      try {
        const parsed = JSON.parse(userSession);
        setIsLoggedIn(true);
        const role = parsed.role || 'guest';
        setUserRole(role);
        setUserName(parsed.full_name || parsed.email);
        setUserEmail(parsed.email || '');
        setUserAvatar(parsed.avatar_url || '');

        const labsData = await hybridDB.getLabs();
        setLabs(labsData);
        const currentLab = hybridDB.getActiveLabId();
        setActiveLabId(currentLab);

        // Check pending requisitions & open lab incidents for Staff (across their assigned labs)
        if (role === 'staff') {
          const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];
          if (assignedIds.length > 0 && !assignedIds.includes(currentLab)) {
            hybridDB.setActiveLabId(assignedIds[0]);
            setActiveLabId(assignedIds[0]);
          }
          const [reqs, incidents] = await Promise.all([
            hybridDB.getRequisitions(),
            hybridDB.getIncidentReports(),
          ]);
          const pending = reqs.filter(r => assignedIds.includes(r.lab_id) && r.status === 'pending').length;
          setPendingReqCount(pending);
          const openInc = incidents.filter(i => assignedIds.includes(i.lab_id) && i.status !== 'resolved').length;
          setOpenIncidentCount(openInc);
        }

        // Check open support tickets for Superadmin
        if (role === 'superadmin') {
          const tickets = await hybridDB.getTickets();
          const openCount = tickets.filter((t: any) => t.status === 'open').length;
          setOpenTicketCount(openCount);
        }
      } catch (e) {}
    }
    loadData();
    window.addEventListener('chemsafe:profile-updated', loadData);
    return () => {
      window.removeEventListener('chemsafe:profile-updated', loadData);
    };
  }, [pathname, currentTab]);

  const handleLabChange = (newLabId: string) => {
    setActiveLabId(newLabId);
    hybridDB.setActiveLabId(newLabId);
    window.location.reload();
  };

  const handleLogout = () => {
    localStorage.removeItem('chemSafeUser');
    setIsLoggedIn(false);
    setUserRole('guest');
    router.push('/login');
    setTimeout(() => window.location.reload(), 100);
  };

  const getRoleBadge = () => {
    switch (userRole) {
      case 'superadmin':
        return <span className="bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 border border-purple-300 dark:border-purple-700/60 px-2 py-0.5 rounded-full text-[10px] font-bold">👑 Superadmin</span>;
      case 'staff':
        return <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60 px-2 py-0.5 rounded-full text-[10px] font-bold">👩‍🔬 Staff แล็บ</span>;
      case 'student':
        return <span className="bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-300 dark:border-blue-700/60 px-2 py-0.5 rounded-full text-[10px] font-bold">🧪 ผู้วิจัย / นักศึกษา</span>;
      default:
        return <span className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-full text-[10px] font-bold">ผู้เยี่ยมชม</span>;
    }
  };

  // Horpark-style active link styling supporting tab query parameters
  const navItemClass = (path: string, exact = false) => {
    const [basePath, query] = path.split('?');
    const targetTab = query ? new URLSearchParams(query).get('tab') : null;

    let active = false;
    if (targetTab) {
      active = pathname === basePath && currentTab === targetTab;
    } else if (exact) {
      active = pathname === basePath && (!currentTab || currentTab === 'overview');
    } else {
      active = pathname.startsWith(basePath);
    }

    const isPurple = userRole === 'superadmin' && pathname.startsWith('/superadmin');

    return `flex items-center justify-between px-3.5 py-2.5 text-xs transition-all group ${
      active
        ? isPurple
          ? 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold border-l-4 border-purple-600 dark:border-purple-500 rounded-r-xl shadow-xs'
          : 'bg-[#edfbf4] dark:bg-emerald-950/40 text-[#149b5f] dark:text-emerald-400 font-bold border-l-4 border-[#149b5f] dark:border-emerald-500 rounded-r-xl shadow-xs'
        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900/60 font-medium border-l-4 border-transparent rounded-r-xl'
    }`;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container (Horpark Style) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-72 bg-white dark:bg-[#090c15] border-r border-slate-200 dark:border-slate-800/80 flex flex-col justify-between transition-all duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top: Brand Header */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/70">
          <div className="flex items-center justify-between">
            <Link href="/" onClick={onClose} className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#149b5f] to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
                <Beaker size={22} className="stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black text-slate-900 dark:text-white tracking-tight">ChemSafe</span>
                  <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/90 text-[#149b5f] dark:text-emerald-300 font-bold px-1.5 py-0.2 rounded border border-emerald-300 dark:border-emerald-700/50">
                    {userRole === 'superadmin' ? 'ADMIN' : userRole === 'staff' ? 'STAFF' : isLoggedIn ? 'USER' : 'GUEST'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block leading-tight">
                  ระบบจัดการความปลอดภัยสารเคมี
                </span>
              </div>
            </Link>

            {/* Mobile Close Button */}
            <button 
              onClick={onClose}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Middle: Scrollable Menu Items (Strict Role Isolation) */}
        <div className="flex-1 overflow-y-auto p-3 space-y-5 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
          
          {/* SECTION 1: ภาพรวม (Overview) */}
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
              <ChevronDown size={13} />
              <span>ภาพรวม</span>
            </div>
            <Link 
              href={userRole === 'superadmin' ? '/superadmin' : userRole === 'staff' ? '/admin' : '/'} 
              onClick={onClose} 
              className={navItemClass(userRole === 'superadmin' ? '/superadmin' : userRole === 'staff' ? '/admin' : '/', true)}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard size={16} className="text-slate-400 group-hover:text-[#149b5f]" />
                <span>แดชบอร์ด</span>
              </span>
            </Link>
          </div>

          {/* SECTION 2: แอดมิน (Superadmin) - ควบคุมระบบมหาวิทยาลัยระดับสูงสุด */}
          {userRole === 'superadmin' && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider mb-1.5">
                <ChevronDown size={13} />
                <span>ระบบหลังบ้านส่วนกลาง (Admin)</span>
              </div>
              <Link href="/superadmin?tab=overview" onClick={onClose} className={navItemClass('/superadmin?tab=overview')}>
                <span className="flex items-center gap-2.5">
                  <BarChart3 size={16} className="text-purple-500" />
                  <span>ภาพรวมระบบ & องค์กร</span>
                </span>
              </Link>
              <Link href="/superadmin?tab=labs" onClick={onClose} className={navItemClass('/superadmin?tab=labs')}>
                <span className="flex items-center gap-2.5">
                  <Building2 size={16} className="text-purple-500" />
                  <span>องค์กร & ห้องปฏิบัติการ</span>
                </span>
              </Link>
              <Link href="/superadmin?tab=users" onClick={onClose} className={navItemClass('/superadmin?tab=users')}>
                <span className="flex items-center gap-2.5">
                  <Users size={16} className="text-purple-500" />
                  <span>บัญชีเจ้าของห้องแล็บ (Staff)</span>
                </span>
              </Link>
              <Link href="/superadmin?tab=catalog" onClick={onClose} className={navItemClass('/superadmin?tab=catalog')}>
                <span className="flex items-center gap-2.5">
                  <Sparkles size={16} className="text-amber-500" />
                  <span>แคตตาล็อกกลาง (Master DB)</span>
                </span>
              </Link>
              <Link href="/superadmin?tab=logs" onClick={onClose} className={navItemClass('/superadmin?tab=logs')}>
                <span className="flex items-center gap-2.5">
                  <FileText size={16} className="text-purple-500" />
                  <span>บันทึกกิจกรรมระบบ (System Log)</span>
                </span>
              </Link>
              <Link href="/superadmin?tab=support" onClick={onClose} className={navItemClass('/superadmin?tab=support')}>
                <span className="flex items-center gap-2.5">
                  <LifeBuoy size={16} className="text-purple-500" />
                  <span>เรื่องร้องเรียน & Tickets</span>
                </span>
                {openTicketCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-purple-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                    {openTicketCount}
                  </span>
                )}
              </Link>
            </div>
          )}

          {/* SECTION 3: สตาฟ (Staff) - ดูแลเรื่องสต๊อก เพิ่มของลดของ อนุมัติเบิก */}
          {userRole === 'staff' && (
            <>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-[#149b5f] dark:text-emerald-400 uppercase tracking-wider mb-1.5">
                  <ChevronDown size={13} />
                  <span>จัดการสารเคมี & สต็อก</span>
                </div>
                <Link href="/admin" onClick={onClose} className={navItemClass('/admin', true)}>
                  <span className="flex items-center gap-2.5">
                    <Package size={16} className="text-[#149b5f]" />
                    <span>คลังสารเคมีในแล็บ</span>
                  </span>
                </Link>
                <Link href="/admin?tab=conflicts" onClick={onClose} className={navItemClass('/admin?tab=conflicts')}>
                  <span className="flex items-center gap-2.5">
                    <ShieldAlert size={16} className="text-amber-500" />
                    <span>ตรวจตู้จัดเก็บสาร (Safety)</span>
                  </span>
                </Link>
                <Link href="/scanner" onClick={onClose} className={navItemClass('/scanner')}>
                  <span className="flex items-center gap-2.5">
                    <QrCode size={16} className="text-[#149b5f]" />
                    <span>สแกนตัดสต็อก (QR Code)</span>
                  </span>
                </Link>
                <Link href="/check" onClick={onClose} className={navItemClass('/check')}>
                  <span className="flex items-center gap-2.5">
                    <Beaker size={16} className="text-[#149b5f]" />
                    <span>ตรวจคู่ผสมอันตราย (Matrix)</span>
                  </span>
                </Link>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  <ChevronDown size={13} />
                  <span>การอนุมัติ & เบิกจ่าย</span>
                </div>
                <Link href="/requisitions" onClick={onClose} className={navItemClass('/requisitions')}>
                  <span className="flex items-center gap-2.5">
                    <CheckSquare size={16} className="text-[#149b5f]" />
                    <span>รายการขอเบิกสารเคมี</span>
                  </span>
                  {pendingReqCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs animate-pulse">
                      {pendingReqCount}
                    </span>
                  )}
                </Link>
                <Link href="/admin?tab=logs" onClick={onClose} className={navItemClass('/admin?tab=logs')}>
                  <span className="flex items-center gap-2.5">
                    <FileText size={16} className="text-slate-400" />
                    <span>ประวัติ Audit Trail</span>
                  </span>
                </Link>
                <Link href="/admin?tab=members" onClick={onClose} className={navItemClass('/admin?tab=members')}>
                  <span className="flex items-center gap-2.5">
                    <Users size={16} className="text-[#149b5f]" />
                    <span>สมาชิกในห้องแล็บ & ออกรหัส</span>
                  </span>
                </Link>
                <Link href="/admin?tab=incidents" onClick={onClose} className={navItemClass('/admin?tab=incidents')}>
                  <span className="flex items-center gap-2.5">
                    <AlertOctagon size={16} className="text-red-500" />
                    <span>รายงานอุบัติเหตุในแล็บ</span>
                  </span>
                  {openIncidentCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs animate-pulse">
                      {openIncidentCount}
                    </span>
                  )}
                </Link>
              </div>
            </>
          )}

          {/* SECTION 4: ผู้วิจัย / นักศึกษา (Researcher / Student) - เบิก สแกนดูของได้ */}
          {userRole === 'student' && (
            <>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1.5">
                  <ChevronDown size={13} />
                  <span>สารเคมี & งานวิจัย</span>
                </div>
                <Link href="/search" onClick={onClose} className={navItemClass('/search')}>
                  <span className="flex items-center gap-2.5">
                    <Search size={16} className="text-blue-500" />
                    <span>ค้นหาสารเคมี & SDS</span>
                  </span>
                </Link>
                <Link href="/scanner" onClick={onClose} className={navItemClass('/scanner')}>
                  <span className="flex items-center gap-2.5">
                    <QrCode size={16} className="text-blue-500" />
                    <span>สแกนดูสารเคมี (QR)</span>
                  </span>
                </Link>
                <Link href="/check" onClick={onClose} className={navItemClass('/check')}>
                  <span className="flex items-center gap-2.5">
                    <ShieldAlert size={16} className="text-blue-500" />
                    <span>ตรวจคู่ผสมอันตราย (Matrix)</span>
                  </span>
                </Link>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                  <ChevronDown size={13} />
                  <span>การเบิกสารเคมี</span>
                </div>
                <Link href="/requisitions" onClick={onClose} className={navItemClass('/requisitions')}>
                  <span className="flex items-center gap-2.5">
                    <FileText size={16} className="text-blue-500" />
                    <span>ขอเบิกสารเคมีออนไลน์</span>
                  </span>
                </Link>
              </div>
            </>
          )}

          {/* SECTION 5: บุคคลทั่วไป (Guest) */}
          {userRole === 'guest' && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
                <ChevronDown size={13} />
                <span>บริการทั่วไป</span>
              </div>
              <Link href="/search" onClick={onClose} className={navItemClass('/search')}>
                <span className="flex items-center gap-2.5">
                  <Search size={16} className="text-slate-400" />
                  <span>ค้นหาสารเคมี & SDS</span>
                </span>
              </Link>
              <Link href="/scanner" onClick={onClose} className={navItemClass('/scanner')}>
                <span className="flex items-center gap-2.5">
                  <QrCode size={16} className="text-slate-400" />
                  <span>สแกนดูสารเคมี (QR)</span>
                </span>
              </Link>
              <Link href="/check" onClick={onClose} className={navItemClass('/check')}>
                <span className="flex items-center gap-2.5">
                  <ShieldAlert size={16} className="text-slate-400" />
                  <span>ตรวจคู่ผสมอันตราย (Matrix)</span>
                </span>
              </Link>
            </div>
          )}

          {/* SECTION 6: การตั้งค่า & ความช่วยเหลือ (เหมือน Horpark ล่างสุด) */}
          <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-1.5 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">
              <ChevronDown size={13} />
              <span>บริการ & บัญชี</span>
            </div>

            {isLoggedIn && (
              <button
                onClick={() => {
                  onClose();
                  setIsProfileModalOpen(true);
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900/60 rounded-r-xl border-l-4 border-transparent transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <User size={16} className="text-slate-400" />
                  <span>โปรไฟล์ส่วนตัว</span>
                </span>
              </button>
            )}

            <Link href="/help" onClick={onClose} className={navItemClass('/help')}>
              <span className="flex items-center gap-2.5">
                <LifeBuoy size={16} className="text-slate-400" />
                <span>ช่วยเหลือ & สายด่วน</span>
              </span>
            </Link>

            {isLoggedIn && (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-r-xl border-l-4 border-transparent transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <LogOut size={16} />
                  <span>ออกจากระบบ</span>
                </span>
              </button>
            )}
          </div>

        </div>

        {/* Bottom: User Card & Quick Auth */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#07080c] space-y-2">
          {/* Mock Test Mode Indicator & 1-Click Reset (Hidden automatically in Production Cloud Mode) */}
          {isMockMode && (
            <div className="flex items-center justify-between px-2.5 py-1.5 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs">
              <span className="text-amber-800 dark:text-amber-300 font-bold text-[10px] flex items-center gap-1">
                🧪 โหมดจำลอง (Mock)
              </span>
              <button
                onClick={() => {
                  if (confirm('ต้องการรีเซ็ตข้อมูลจำลองทั้งหมด (สารเคมี 50 ชนิด, บัญชีตัวอย่าง, ใบเบิก และประวัติ) กลับเป็นค่าเริ่มต้นใช่หรือไม่?')) {
                    hybridDB.resetMockData();
                    window.location.reload();
                  }
                }}
                className="text-[10px] font-bold text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white bg-white dark:bg-slate-900 px-2 py-0.5 rounded-lg border border-amber-300 dark:border-amber-700/70 transition-all cursor-pointer flex items-center gap-1"
                title="ล้างข้อมูลที่แก้ไขระหว่างทดสอบกลับเป็นค่าเริ่มต้น"
              >
                <RefreshCw size={10} /> รีเซ็ตข้อมูล
              </button>
            </div>
          )}

          {/* Quick Theme Switch Row */}
          <div className="flex items-center justify-between px-2.5 py-1.5 bg-white dark:bg-[#11141c] border border-slate-200 dark:border-slate-800/70 rounded-xl text-xs shadow-xs">
            <span className="text-slate-600 dark:text-slate-400 font-medium text-[11px] flex items-center gap-1.5">
              {theme === 'dark' ? <Moon size={13} className="text-indigo-400" /> : <Sun size={13} className="text-amber-500" />}
              <span>ธีมหน้าจอ:</span>
            </span>
            <button
              onClick={toggleTheme}
              className="text-[11px] font-bold text-[#149b5f] dark:text-emerald-400 hover:text-emerald-700 bg-slate-100 dark:bg-slate-900 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
            >
              {theme === 'dark' ? "🌙 โหมดมืด" : "☀️ โหมดสว่าง"}
            </button>
          </div>

          {isLoggedIn ? (
            <div className="bg-white dark:bg-[#10121a] border border-slate-200 dark:border-slate-800 p-2.5 rounded-2xl shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar
                    avatarUrl={userAvatar}
                    fullName={userName}
                    email={userEmail}
                    role={userRole}
                    sizeClass="w-8 h-8"
                    textClass="text-xs"
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{userName}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{userEmail}</p>
                  </div>
                </div>
                {getRoleBadge()}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Link
                href="/login"
                onClick={onClose}
                className="w-full bg-[#149b5f] hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow-sm"
              >
                <LogIn size={14} /> เข้าสู่ระบบสมาชิกแล็บ
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Profile Modal triggered from Sidebar */}
      <ProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onProfileUpdated={(updated) => {
          setUserName(updated.full_name || updated.email);
          setUserAvatar(updated.avatar_url || '');
        }}
      />
    </>
  );
}
