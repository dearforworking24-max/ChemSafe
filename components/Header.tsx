"use client";

import { 
  Menu, Building2, Beaker, ShieldCheck, User, 
  Sun, Moon, ChevronDown, Settings, LogOut, LifeBuoy, 
  Sparkles, CheckCircle2, Shield, Bell, ArrowLeftRight
} from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { hybridDB } from '@/lib/supabase';
import { Laboratory, UserRole } from '@/lib/multi-lab-engine';
import { useTheme } from '@/components/ThemeProvider';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ProfileModal from '@/components/ProfileModal';
import UserAvatar from '@/components/UserAvatar';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [activeLab, setActiveLab] = useState<Laboratory | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('guest');
  const [userName, setUserName] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [userAvatar, setUserAvatar] = useState<string>('');
  const [openIncidentCount, setOpenIncidentCount] = useState<number>(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLabDropdownOpen, setIsLabDropdownOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [pendingNotificationCount, setPendingNotificationCount] = useState<number>(0);
  
  const dropdownRef = useRef<HTMLDivElement>(null);
  const labDropdownRef = useRef<HTMLDivElement>(null);

  const { theme, toggleTheme } = useTheme();

  const loadUserData = async () => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (!userSession) {
      // Guest: never load or expose internal laboratories
      setCurrentUser(null);
      setUserRole('guest');
      setLabs([]);
      setActiveLab(null);
      setPendingNotificationCount(0);
      return;
    }

    try {
      const parsed = JSON.parse(userSession);
      setCurrentUser(parsed);
      const role = (parsed.role || 'guest') as UserRole;
      setUserRole(role);
      setUserName(parsed.full_name || parsed.email);
      setUserEmail(parsed.email || '');
      setUserAvatar(parsed.avatar_url || '');

      const allLabs = await hybridDB.getLabs();
      let currentLabId = hybridDB.getActiveLabId();
      const assignedIds: string[] = Array.isArray(parsed.assigned_lab_ids) ? parsed.assigned_lab_ids : [];

      const visibleLabs =
        role === 'superadmin'
          ? []
          : allLabs.filter(l => assignedIds.includes(l.id));

      if (role !== 'superadmin' && visibleLabs.length > 0 && !visibleLabs.some(l => l.id === currentLabId)) {
        currentLabId = visibleLabs[0].id;
        hybridDB.setActiveLabId(currentLabId);
      }

      setLabs(visibleLabs);
      const found = visibleLabs.find(l => l.id === currentLabId) || visibleLabs[0] || null;
      setActiveLab(found);

      // Fetch notifications
      if (role === 'staff') {
        const [reqs, incidents] = await Promise.all([
          hybridDB.getRequisitions(),
          hybridDB.getIncidentReports(),
        ]);
        const pending = reqs.filter(r => assignedIds.includes(r.lab_id) && r.status === 'pending').length;
        const openInc = incidents.filter(i => assignedIds.includes(i.lab_id) && i.status !== 'resolved').length;
        setOpenIncidentCount(openInc);
        setPendingNotificationCount(pending + openInc);
      } else if (role === 'superadmin') {
        const tickets = await hybridDB.getTickets();
        const open = tickets.filter((t: any) => t.status === 'open').length;
        setPendingNotificationCount(open);
      } else if (role === 'student') {
        const reqs = await hybridDB.getRequisitions();
        const myApproved = reqs.filter(
          r => assignedIds.includes(r.lab_id) && r.requester_email === parsed.email && r.status === 'approved'
        ).length;
        setPendingNotificationCount(myApproved);
      }
    } catch (e) {}
  };

  useEffect(() => {
    loadUserData();

    // Handle redirect back from 1-Click LINE Login OAuth (/api/auth/line/callback)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      const lineLinked = url.searchParams.get('line_linked');
      const lineUid = url.searchParams.get('line_uid');
      const lineName = url.searchParams.get('line_name');
      const lineError = url.searchParams.get('line_error');

      if (lineLinked === '1' && lineUid) {
        url.searchParams.delete('line_linked');
        url.searchParams.delete('line_uid');
        url.searchParams.delete('line_name');
        window.history.replaceState({}, '', url.pathname + url.search);

        const rawSession = localStorage.getItem('chemSafeUser');
        if (rawSession) {
          try {
            const parsed = JSON.parse(rawSession);
            void hybridDB
              .updateUserProfile(parsed.id, parsed.email, {
                line_user_id: lineUid,
                line_notify_enabled: true,
              })
              .then(() => {
                sessionStorage.setItem(
                  'chemsafe_line_flash',
                  `เชื่อมต่อบัญชี LINE${lineName ? ` (${lineName})` : ''} สำเร็จเรียบร้อยแล้ว!`
                );
                window.dispatchEvent(new Event('chemsafe:profile-updated'));
                setIsProfileModalOpen(true);
              });
          } catch (e) {}
        }
      } else if (lineError) {
        url.searchParams.delete('line_error');
        window.history.replaceState({}, '', url.pathname + url.search);

        const msgMap: Record<string, string> = {
          cancelled: 'ยกเลิกการเชื่อมต่อผ่านหน้าล็อกอิน LINE',
          missing_login_config:
            'ยังไม่ได้ตั้งค่าคีย์ LINE_LOGIN_CHANNEL_ID บนเซิร์ฟเวอร์ — สามารถสแกน QR Code หรือกดปุ่มเปิดแชท LINE ด้านล่างเพื่อผูกบัญชีอัตโนมัติแทนได้ทันทีครับ',
          expired: 'เซสชันการเชื่อมต่อหมดอายุ กรุณากดปุ่มเชื่อมต่อใหม่อีกครั้ง',
        };
        sessionStorage.setItem(
          'chemsafe_line_flash_error',
          msgMap[lineError] || 'ไม่สามารถเชื่อมต่อผ่าน LINE Login ได้ กรุณาลองวิธีสแกน QR Code แทนครับ'
        );
        setIsProfileModalOpen(true);
      }
    }

    // Close dropdown on click outside
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (labDropdownRef.current && !labDropdownRef.current.contains(event.target as Node)) {
        setIsLabDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('chemsafe:profile-updated', loadUserData);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('chemsafe:profile-updated', loadUserData);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('chemSafeUser');
    setCurrentUser(null);
    setUserRole('guest');
    setIsDropdownOpen(false);
    router.push('/login');
    setTimeout(() => window.location.reload(), 100);
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'superadmin':
        return <span className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">👑 Superadmin</span>;
      case 'staff':
        return <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">👩‍🔬 Staff</span>;
      default:
        return <span className="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border border-blue-300 dark:border-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">🧪 Researcher</span>;
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#090c15]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 md:px-8 py-3 flex items-center justify-between transition-colors shadow-xs">
        {/* Left: Mobile Toggle & Context Breadcrumb (Horpark Style) */}
        <div className="flex items-center gap-3.5">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
            title="เปิดเมนู"
          >
            <Menu size={20} />
          </button>

          {/* Context Badge / Breadcrumb (Never leaks internal lab names to Guest) */}
          <div className="hidden sm:flex flex-col">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {userRole === 'guest'
                  ? '🌐 ChemSafe Public Safety Portal'
                  : userRole === 'superadmin'
                  ? '🏢 ศูนย์ควบคุมระบบส่วนกลาง'
                  : activeLab
                  ? `${activeLab.organization ? `${activeLab.organization} • ` : ''}${activeLab.lab_code} - ${activeLab.name_th}`
                  : userRole === 'staff'
                  ? 'พร้อมสร้างห้องปฏิบัติการของคุณจากเทมเพลต (/admin)'
                  : 'ยังไม่ผูกสังกัดห้องปฏิบัติการ'}
              </span>
              {activeLab && userRole !== 'superadmin' && userRole !== 'guest' && (
                <span className="text-slate-400 font-normal hidden md:inline">({activeLab.room_number})</span>
              )}
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
              {userRole === 'superadmin' 
                ? 'ศูนย์กลางกำกับดูแลห้องปฏิบัติการแยกตามองค์กรและมหาวิทยาลัย' 
                : userRole === 'staff' 
                ? 'จัดการห้องแล็บ คลังสารเคมี สมาชิกแล็บ และอนุมัติการเบิกจ่าย' 
                : userRole === 'student' 
                ? 'คลังสารเคมีประจำแล็บและการขอเบิกสารออนไลน์' 
                : 'ฐานข้อมูลอ้างอิงความปลอดภัยสารเคมีมาตรฐานสากล (GHS & SDS)'}
            </span>
          </div>
        </div>

        {/* Right: Lab Switcher, Theme Toggle, Notification Bell & User Dropdown */}
        <div className="flex items-center gap-2.5">
          
          {/* Lab Switcher Pill (⇄ สลับห้องแล็บ) for authenticated lab members ONLY (never shown to Superadmin or Guest) */}
          {userRole !== 'guest' && userRole !== 'superadmin' && labs.length > 1 && (
            <div className="relative" ref={labDropdownRef}>
              <button
                onClick={() => setIsLabDropdownOpen(!isLabDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-xs font-bold transition-all shadow-xs cursor-pointer"
                title="คลิกเพื่อสลับห้องปฏิบัติการ"
              >
                <ArrowLeftRight size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="hidden xs:inline">สลับห้องแล็บ</span>
                <span className="xs:hidden">สลับแล็บ</span>
              </button>

              {isLabDropdownOpen && (
                <div className="fixed sm:absolute top-14 sm:top-auto left-2 sm:left-auto right-2 sm:right-0 mt-0 sm:mt-2 w-auto sm:w-80 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 px-3 py-1 uppercase tracking-wider">
                    เลือกห้องปฏิบัติการที่ต้องการจัดการ:
                  </p>
                  <div className="space-y-1 mt-1 max-h-60 overflow-y-auto">
                    {labs.map(l => (
                      <button
                        key={l.id}
                        onClick={() => {
                          hybridDB.setActiveLabId(l.id);
                          setIsLabDropdownOpen(false);
                          window.location.reload();
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between transition-colors ${
                          l.id === activeLab?.id 
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800/60' 
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent'
                        }`}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="font-bold truncate">{l.lab_code} - {l.name_th}</p>
                          <p className="text-[10px] text-slate-400 font-mono truncate">
                            {l.organization ? `${l.organization} • ` : ''}{l.room_number} • {l.building}
                          </p>
                        </div>
                        {l.id === activeLab?.id && (
                          <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs shrink-0">✓ ปัจจุบัน</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Theme Toggle Button */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141c] text-slate-700 dark:text-slate-300 hover:text-amber-500 hover:border-amber-300 dark:hover:border-slate-700 transition-all flex items-center justify-center shadow-xs cursor-pointer"
            title={theme === 'dark' ? "สลับเป็นธีมสว่าง (Light Mode)" : "สลับเป็นธีมมืด (Dark Mode)"}
          >
            {theme === 'dark' ? <Sun size={17} className="text-amber-400" /> : <Moon size={17} className="text-indigo-500" />}
          </button>

          {/* Notification Bell (Horpark 🔔 with red badge) */}
          {userRole !== 'guest' && (
            <Link
              href={
                userRole === 'staff'
                  ? openIncidentCount > 0
                    ? '/admin?tab=incidents'
                    : '/requisitions'
                  : userRole === 'superadmin'
                  ? '/superadmin?tab=support'
                  : '/requisitions'
              }
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141c] text-slate-700 dark:text-slate-300 hover:text-emerald-600 hover:border-emerald-300 dark:hover:border-slate-700 transition-all flex items-center justify-center shadow-xs"
              title={
                userRole === 'staff' 
                  ? `แจ้งเตือนรอดำเนินการ ${pendingNotificationCount} รายการ`
                  : userRole === 'superadmin' 
                  ? `มีคำร้อง Helpdesk รอตอบ ${pendingNotificationCount} รายการ`
                  : `รายการเบิกสารที่ได้รับการอนุมัติ ${pendingNotificationCount} รายการ`
              }
            >
              <Bell size={17} />
              {pendingNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs animate-pulse">
                  {pendingNotificationCount > 9 ? '9+' : pendingNotificationCount}
                </span>
              )}
            </Link>
          )}

          {/* User Profile Dropdown Menu */}
          {userRole !== 'guest' ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-2.5 bg-white dark:bg-[#11141c] hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-2xl text-xs transition-all shadow-xs cursor-pointer group"
              >
                <UserAvatar
                  avatarUrl={userAvatar}
                  fullName={userName}
                  email={userEmail}
                  role={userRole}
                  sizeClass="w-7 h-7"
                  textClass="text-xs"
                  roundedClass="rounded-xl"
                />
                <div className="hidden sm:block text-left">
                  <p className="text-slate-800 dark:text-slate-200 font-bold leading-tight max-w-[120px] truncate">{userName}</p>
                  <p className="text-[10px] text-slate-400 leading-tight capitalize">{userRole}</p>
                </div>
                {getRoleBadge(userRole)}
              </button>

              {/* Dropdown Menu Modal */}
              {isDropdownOpen && (
                <div className="fixed sm:absolute top-14 sm:top-auto left-2 sm:left-auto right-2 sm:right-0 mt-0 sm:mt-2 w-auto sm:w-64 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 text-slate-800 dark:text-slate-200 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* User Summary Header */}
                  <div className="p-3 bg-slate-50 dark:bg-[#131926] rounded-xl border border-slate-200 dark:border-slate-800 mb-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{userName}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">{userEmail}</p>
                    {activeLab && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-[10px]">
                        <span className="text-slate-500">แล็บสังกัด:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{activeLab.lab_code}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="space-y-1 text-xs">
                    <button
                      onClick={() => {
                        setIsDropdownOpen(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium text-left cursor-pointer"
                    >
                      <Settings size={15} className="text-slate-400" />
                      <span>ตั้งค่าโปรไฟล์ & รหัสผ่าน</span>
                    </button>

                    <Link
                      href="/help"
                      onClick={() => setIsDropdownOpen(false)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium text-left"
                    >
                      <LifeBuoy size={15} className="text-slate-400" />
                      <span>ศูนย์ช่วยเหลือ & สายด่วน</span>
                    </Link>

                    {userRole === 'superadmin' && (
                      <Link
                        href="/superadmin"
                        onClick={() => setIsDropdownOpen(false)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 transition-colors font-medium text-left"
                      >
                        <Shield size={15} />
                        <span>ศูนย์ควบคุม Superadmin</span>
                      </Link>
                    )}

                    <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 mt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors font-bold text-left"
                      >
                        <LogOut size={15} />
                        <span>ออกจากระบบ (Log out)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="text-xs text-white bg-[#149b5f] hover:bg-emerald-600 px-3.5 py-1.5 rounded-xl font-bold transition-all shadow-xs shadow-emerald-600/30"
              >
                เข้าสู่ระบบ
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Profile Settings Modal */}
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

