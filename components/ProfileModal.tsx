"use client";

import { useState, useEffect, useRef } from 'react';
import { hybridDB, isMockDatabaseMode } from '@/lib/supabase';
import { Laboratory, evaluatePasswordStrength } from '@/lib/multi-lab-engine';
import UserAvatar, {
  SCIENCE_AVATAR_PRESETS,
  resizeImageFileToDataUrl,
} from '@/components/UserAvatar';
import { dispatchLineOaAlert } from '@/lib/line-oa-client';
import {
  X,
  User,
  Mail,
  ShieldCheck,
  Building2,
  Phone,
  Key,
  Save,
  CheckCircle,
  AlertCircle,
  Loader2,
  Camera,
  Trash2,
  HeartPulse,
  MessageCircle,
  BellRing,
  Briefcase,
  QrCode,
  ExternalLink,
  RefreshCw,
  Unlink,
  ChevronDown,
} from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated?: (updatedUser: any) => void;
}

export default function ProfileModal({ isOpen, onClose, onProfileUpdated }: ProfileModalProps) {
  const [user, setUser] = useState<any>(null);
  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [isMockMode, setIsMockMode] = useState(false);

  // Core & Extended Profile Fields
  const [avatarUrl, setAvatarUrl] = useState('');
  const [fullName, setFullName] = useState('');
  const [positionTitle, setPositionTitle] = useState('');
  const [studentStaffId, setStudentStaffId] = useState('');
  const [organization, setOrganization] = useState('');
  const [department, setDepartment] = useState('');
  const [phone, setPhone] = useState('');

  // Personal Lab Safety Fields (for Lab Staff & Researchers)
  const [emergencyContact, setEmergencyContact] = useState('');
  const [medicalAllergyNote, setMedicalAllergyNote] = useState('');

  // LINE Official Account Notification & 1-Click Linking Fields
  const [lineUserId, setLineUserId] = useState('');
  const [lineNotifyEnabled, setLineNotifyEnabled] = useState(true);
  const [lineServerStatus, setLineServerStatus] = useState<{
    loaded: boolean;
    lineLoginConfigured: boolean;
    lineMessagingConfigured: boolean;
    oaBasicId: string;
  }>({
    loaded: false,
    lineLoginConfigured: false,
    lineMessagingConfigured: false,
    oaBasicId: '@710wtvax',
  });
  const [showQrPanel, setShowQrPanel] = useState(false);
  const [showManualLineInput, setShowManualLineInput] = useState(false);
  const [isCheckingWebhookLink, setIsCheckingWebhookLink] = useState(false);
  const [isTestingLine, setIsTestingLine] = useState(false);
  const [lineTestNotice, setLineTestNotice] = useState<string | null>(null);

  // Password Change (Requires Current Password Verification + PBKDF2-100k Strong Policy)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setIsMockMode(isMockDatabaseMode());
    setLineTestNotice(null);
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowManualLineInput(false);

    if (typeof window !== 'undefined') {
      const flashOk = sessionStorage.getItem('chemsafe_line_flash');
      if (flashOk) {
        sessionStorage.removeItem('chemsafe_line_flash');
        setLineTestNotice(flashOk);
      }
      const flashErr = sessionStorage.getItem('chemsafe_line_flash_error');
      if (flashErr) {
        sessionStorage.removeItem('chemsafe_line_flash_error');
        setErrorMsg(flashErr);
        setShowQrPanel(true);
      }
    }

    async function loadProfileAndLabs() {
      const [allLabs, allUsers, statusResp] = await Promise.all([
        hybridDB.getLabs(),
        hybridDB.getUsers(),
        fetch('/api/auth/line/status')
          .then(r => r.json())
          .catch(() => null),
      ]);
      setLabs(allLabs);

      if (statusResp && statusResp.ok) {
        setLineServerStatus({
          loaded: true,
          lineLoginConfigured: Boolean(statusResp.lineLoginConfigured),
          lineMessagingConfigured: Boolean(statusResp.lineMessagingConfigured),
          oaBasicId: statusResp.oaBasicId || '@710wtvax',
        });
      } else {
        setLineServerStatus(prev => ({ ...prev, loaded: true }));
      }

      const userSession = localStorage.getItem('chemSafeUser');
      if (userSession) {
        try {
          const parsed = JSON.parse(userSession);
          const fullRecord = allUsers.find(
            u =>
              u.id === parsed.id ||
              u.email.toLowerCase() === String(parsed.email || '').toLowerCase()
          );
          const merged = fullRecord ? { ...parsed, ...fullRecord } : parsed;
          setUser(merged);
          setAvatarUrl(merged.avatar_url || '');
          setFullName(merged.full_name || '');
          setPositionTitle(merged.position_title || '');
          setStudentStaffId(merged.student_staff_id || '');
          setOrganization(merged.organization || '');
          setDepartment(merged.department || '');
          setPhone(merged.phone || '');
          setEmergencyContact(merged.emergency_contact || '');
          setMedicalAllergyNote(merged.medical_allergy_note || '');
          setLineUserId(merged.line_user_id || '');
          setLineNotifyEnabled(merged.line_notify_enabled !== false);
        } catch (e) {}
      }
    }

    loadProfileAndLabs();
  }, [isOpen]);

  if (!isOpen || !user) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressedDataUrl = await resizeImageFileToDataUrl(file, 160);
      setAvatarUrl(compressedDataUrl);
    } catch (err: any) {
      setErrorMsg(err?.message || 'ไม่สามารถอัปโหลดรูปภาพได้');
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCheckWebhookLinked = async () => {
    setIsCheckingWebhookLink(true);
    setErrorMsg(null);
    setLineTestNotice(null);
    try {
      const allUsers = await hybridDB.getUsers();
      const refreshed = allUsers.find(
        u => u.id === user.id || u.email.toLowerCase() === String(user.email || '').toLowerCase()
      );
      if (refreshed?.line_user_id) {
        setLineUserId(refreshed.line_user_id);
        setLineNotifyEnabled(true);
        await hybridDB.updateUserProfile(user.id, user.email, {
          line_user_id: refreshed.line_user_id,
          line_notify_enabled: true,
        });
        setShowQrPanel(false);
        setLineTestNotice('ตรวจพบการผูกบัญชีจากแชท LINE สำเร็จเรียบร้อยแล้ว!');
      } else {
        setErrorMsg(
          'ยังไม่พบข้อมูลผูกบัญชีจากแชท LINE — กรุณากดส่งข้อความ "ผูกบัญชี ' +
            user.email +
            '" ในห้องแชท LINE OA ก่อน แล้วกดเช็กสถานะอีกครั้งครับ'
        );
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'ไม่สามารถตรวจสอบสถานะการผูกบัญชีได้');
    } finally {
      setIsCheckingWebhookLink(false);
    }
  };

  const handleUnlinkLine = async () => {
    setLineUserId('');
    setLineTestNotice('ยกเลิกการเชื่อมบัญชี LINE แล้ว (อย่าลืมกดบันทึกข้อมูลโปรไฟล์เพื่อยืนยัน)');
  };

  const handleTestLineNotification = async () => {
    setLineTestNotice(null);
    setErrorMsg(null);
    setIsTestingLine(true);
    try {
      const res = await dispatchLineOaAlert(
        {
          toLineUserId: lineUserId.trim(),
          recipientName: fullName || user.email,
          badge: 'ทดสอบระบบแจ้งเตือน LINE OA',
          badgeColor: 'emerald',
          title: 'เชื่อมต่อบัญชี ChemSafe สำเร็จพร้อมรับแจ้งเตือน',
          details: [
            `ผู้ใช้งาน: ${fullName || user.email}`,
            `อีเมลบัญชี: ${user.email}`,
            `สถานะแจ้งเตือน: ${lineNotifyEnabled ? 'เปิดใช้งาน (Active)' : 'ปิดชั่วคราว'}`,
          ],
        },
        { showToastIfSimulated: true }
      );

      if (!res.ok) {
        setErrorMsg(res.message || 'ไม่สามารถส่งข้อความทดสอบได้');
      } else if (res.simulated) {
        setLineTestNotice(
          'แสดงตัวอย่างการ์ดแจ้งเตือน LINE OA Flex Message มุมขวาบนของหน้าจอเรียบร้อย (โหมดจำลอง)'
        );
      } else {
        setLineTestNotice('ส่งการ์ดแจ้งเตือน Flex Message เข้าแอป LINE ของคุณเรียบร้อยแล้ว!');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'เกิดข้อผิดพลาดในการทดสอบส่ง LINE');
    } finally {
      setIsTestingLine(false);
    }
  };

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

      const profileUpdates = {
        full_name: fullName.trim(),
        position_title: positionTitle.trim(),
        student_staff_id: studentStaffId.trim(),
        organization: organization.trim(),
        department: department.trim(),
        phone: phone.trim(),
        avatar_url: avatarUrl,
        emergency_contact: emergencyContact.trim(),
        medical_allergy_note: medicalAllergyNote.trim(),
        line_user_id: lineUserId.trim(),
        line_notify_enabled: lineNotifyEnabled,
      };

      await hybridDB.updateUserProfile(user.id, user.email, profileUpdates);

      const updatedData = { ...user, ...profileUpdates };
      setUser(updatedData);
      setSuccessMsg('บันทึกการเปลี่ยนแปลงข้อมูลโปรไฟล์และการตั้งค่าแจ้งเตือนเรียบร้อยแล้ว!');
      if (onProfileUpdated) onProfileUpdated(updatedData);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('chemsafe:profile-updated'));
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      setTimeout(() => {
        setSuccessMsg(null);
        onClose();
      }, 1100);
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
        return '👩‍🔬 เจ้าของ / ผู้ดูแลห้องปฏิบัติการ (Lab Staff)';
      default:
        return '🧪 ผู้ใช้งานห้องปฏิบัติการ / นักวิจัย (Lab User)';
    }
  };

  const assignedLabNames =
    user.role === 'superadmin'
      ? []
      : labs
          .filter(l => user.assigned_lab_ids?.includes(l.id))
          .map(l => `${l.lab_code} - ${l.name_th} (${l.room_number})`);

  const pwStrength = evaluatePasswordStrength(newPassword);

  const currentReturnPath =
    typeof window !== 'undefined'
      ? window.location.pathname + window.location.search
      : '/';
  const oneClickLineOAuthUrl = `/api/auth/line/connect?userId=${encodeURIComponent(
    user.id || ''
  )}&email=${encodeURIComponent(user.email || '')}&returnTo=${encodeURIComponent(
    currentReturnPath
  )}`;

  const oaId = lineServerStatus.oaBasicId || '@710wtvax';
  const prefilledLineChatUrl = `https://line.me/R/oaMessage/${encodeURIComponent(
    oaId
  )}/?${encodeURIComponent(`ผูกบัญชี ${user.email}`)}`;
  const prefilledLineQrImg = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=8&data=${encodeURIComponent(
    prefilledLineChatUrl
  )}`;
  const isLineLinked = Boolean(lineUserId.trim());

  return (
    <div className="fixed inset-0 bg-black/70 dark:bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl text-slate-800 dark:text-slate-200">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-[#0e121b]/95 backdrop-blur-md z-10">
          <div className="flex items-center gap-3.5">
            <UserAvatar
              avatarUrl={avatarUrl}
              fullName={fullName}
              email={user.email}
              role={user.role}
              sizeClass="w-12 h-12"
              textClass="text-xl"
              roundedClass="rounded-2xl"
            />
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                การตั้งค่าบัญชี & โปรไฟล์ส่วนตัว
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {getRoleTitle(user.role)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white bg-slate-100 dark:bg-slate-900 rounded-xl transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-5">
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

          {/* 1. Profile Picture & Science Avatar Presets */}
          <div className="bg-slate-50 dark:bg-[#131926] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <UserAvatar
                  avatarUrl={avatarUrl}
                  fullName={fullName}
                  email={user.email}
                  role={user.role}
                  sizeClass="w-16 h-16"
                  textClass="text-2xl"
                  roundedClass="rounded-2xl"
                />
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    รูปโปรไฟล์ / สัญลักษณ์ประจำตัว
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    อัปโหลดรูปถ่ายจริง (ระบบย่อขนาดอัตโนมัติ 160×160 px) หรือเลือกไอคอนห้องแล็บด้านล่าง
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Camera size={14} /> อัปโหลดรูปภาพ
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:text-red-600 text-slate-500 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    title="ลบรูปโปรไฟล์กลับเป็นตัวอักษรย่อ"
                  >
                    <Trash2 size={13} /> ล้างรูป
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                หรือเลือกอวตารสายวิทยาศาสตร์:
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {SCIENCE_AVATAR_PRESETS.map(preset => {
                  const selected = avatarUrl === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarUrl(preset.id)}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        selected
                          ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 ring-2 ring-emerald-500/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e121b] hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg ${preset.bgClass} flex items-center justify-center text-base shadow-xs`}
                      >
                        {preset.emoji}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-300 truncate w-full">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2. Readonly Account Info Box */}
          <div className="bg-slate-50 dark:bg-[#131926] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Mail size={13} /> อีเมลบัญชีผู้ใช้:
              </span>
              <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                {user.email}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5">
                <ShieldCheck size={13} /> สิทธิ์ในระบบ:
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {getRoleTitle(user.role)}
              </span>
            </div>
            {assignedLabNames.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700/60">
                <span className="text-slate-500 mb-1 flex items-center gap-1.5">
                  <Building2 size={13} /> ห้องแล็บที่สังกัด/รับผิดชอบ:
                </span>
                <div className="space-y-1 pl-4">
                  {assignedLabNames.map((name, i) => (
                    <span key={i} className="block text-slate-700 dark:text-slate-300 font-medium">
                      • {name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Personal & Academic Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ชื่อ-นามสกุล *
              </label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ตำแหน่งวิชาการ / บทบาทหน้าที่
              </label>
              <div className="relative">
                <Briefcase size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="เช่น อาจารย์ผู้ดูแลแล็บ / นักศึกษาวิจัยปี 4"
                  value={positionTitle}
                  onChange={e => setPositionTitle(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                รหัสประจำตัว / รหัสนักศึกษา / พนักงาน
              </label>
              <input
                type="text"
                placeholder="เช่น USR-001 หรือ 65012345"
                value={studentStaffId}
                onChange={e => setStudentStaffId(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white font-mono focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                เบอร์โทรศัพท์ติดต่อ
              </label>
              <div className="relative">
                <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  placeholder="08x-xxx-xxxx"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                องค์กร / มหาวิทยาลัย / สถาบัน
              </label>
              <input
                type="text"
                placeholder="เช่น มหาวิทยาลัยรังสิต (RSU)"
                value={organization}
                onChange={e => setOrganization(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ภาควิชา / คณะ / สังกัด
              </label>
              <input
                type="text"
                placeholder="เช่น ภาควิชาเคมี คณะวิทยาศาสตร์"
                value={department}
                onChange={e => setDepartment(e.target.value)}
                className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
              />
            </div>
          </div>

          {/* 4. Personal Lab Safety & Emergency Card (Shown for Lab Staff & Researchers only) */}
          {user.role !== 'superadmin' && (
            <div className="bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50 rounded-2xl p-4 space-y-3">
              <div>
                <h4 className="text-xs font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                  <HeartPulse size={15} className="text-rose-600 dark:text-rose-400" />
                  ข้อมูลความปลอดภัยส่วนบุคคลในห้องปฏิบัติการ (Lab Safety Profile)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  ข้อมูลนี้แสดงเฉพาะผู้ดูแลห้องปฏิบัติการที่คุณสังกัด เพื่อใช้ช่วยเหลือกรณีเกิดอุบัติเหตุฉุกเฉินในห้องแล็บ
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ผู้ติดต่อฉุกเฉิน (ชื่อและเบอร์โทร)
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น ผู้ปกครอง / อาจารย์ที่ปรึกษา 08x-xxx-xxxx"
                    value={emergencyContact}
                    onChange={e => setEmergencyContact(e.target.value)}
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    ประวัติแพ้สารเคมี / แพ้ยา / โรคประจำตัว
                  </label>
                  <input
                    type="text"
                    placeholder="เช่น ไม่มี หรือ แพ้ไอระเหยฟอร์มาลิน / หอบหืด"
                    value={medicalAllergyNote}
                    onChange={e => setMedicalAllergyNote(e.target.value)}
                    className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 5. 1-Click LINE Connection & QR Shortcut (No raw U... input required!) */}
          <div className="bg-[#06C755]/8 dark:bg-[#06C755]/10 border border-[#06C755]/30 rounded-2xl p-4 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MessageCircle size={16} className="text-[#06C755]" />
                  การแจ้งเตือนอัตโนมัติผ่าน LINE ({oaId})
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                  รับแจ้งเตือนการ์ดสี Flex Message ทันทีเมื่อมีคำขอเบิกสาร อนุมัติจ่ายสาร สต็อกต่ำ หรือแจ้งเหตุฉุกเฉินในแล็บ
                </p>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
                <input
                  type="checkbox"
                  checked={lineNotifyEnabled}
                  onChange={e => setLineNotifyEnabled(e.target.checked)}
                  className="accent-[#06C755] w-4 h-4 rounded cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  เปิดแจ้งเตือน
                </span>
              </label>
            </div>

            {/* Admin-only subtle reminder if Vercel doesn't have LINE_CHANNEL_ACCESS_TOKEN yet */}
            {user.role === 'superadmin' &&
              !isMockMode &&
              lineServerStatus.loaded &&
              !lineServerStatus.lineMessagingConfigured && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/70 rounded-xl p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                  ⚠️ <strong>สำหรับแอดมินระบบ:</strong> เซิร์ฟเวอร์ Vercel ยังไม่มีค่า{' '}
                  <code className="font-mono font-bold">LINE_CHANNEL_ACCESS_TOKEN</code> (หรือเพิ่มแล้วแต่ยังไม่ได้กด{' '}
                  <strong>Redeploy</strong> ที่แท็บ Deployments บน Vercel)
                </div>
              )}

            {isLineLinked ? (
              /* CONNECTED STATE */
              <div className="bg-white dark:bg-[#0e121b] border border-[#06C755]/40 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#06C755] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                      เชื่อมต่อกับบัญชี LINE เรียบร้อยแล้ว
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      รหัสอ้างอิง: {lineUserId.slice(0, 6)}•••••{lineUserId.slice(-5)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isTestingLine}
                    onClick={handleTestLineNotification}
                    className="bg-[#06C755] hover:bg-[#05b34c] disabled:opacity-60 text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    {isTestingLine ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <BellRing size={14} />
                    )}
                    ทดสอบส่งเข้า LINE
                  </button>
                  <button
                    type="button"
                    onClick={handleUnlinkLine}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-red-300 hover:text-red-600 text-xs font-semibold text-slate-600 dark:text-slate-400 inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Unlink size={13} /> ยกเลิกเชื่อม
                  </button>
                </div>
              </div>
            ) : (
              /* UNLINKED STATE: 1-Click Connect + QR Shortcut */
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Button 1: 1-Click LINE Login OAuth (like myHorpark) */}
                  {lineServerStatus.lineLoginConfigured ? (
                    <a
                      href={oneClickLineOAuthUrl}
                      className="bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-xs px-4 py-3 rounded-xl shadow-md shadow-[#06C755]/20 flex items-center justify-center gap-2 transition-all"
                    >
                      <MessageCircle size={16} className="fill-white" />
                      เชื่อมต่อกับ LINE คลิกเดียว
                    </a>
                  ) : (
                    <a
                      href={prefilledLineChatUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowQrPanel(true)}
                      className="bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-xs px-4 py-3 rounded-xl shadow-md shadow-[#06C755]/20 flex items-center justify-center gap-2 transition-all"
                    >
                      <ExternalLink size={15} />
                      คลิกเปิดแอป LINE เพื่อเชื่อมบัญชี
                    </a>
                  )}

                  {/* Button 2: Toggle QR Code Shortcut (@710wtvax) */}
                  <button
                    type="button"
                    onClick={() => setShowQrPanel(prev => !prev)}
                    className="bg-white dark:bg-[#0e121b] hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-200 border border-[#06C755]/40 font-bold text-xs px-4 py-3 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <QrCode size={15} className="text-[#06C755]" />
                    {showQrPanel ? 'ซ่อนคิวอาร์โค้ด' : `สแกน QR ผูกบัญชี (${oaId})`}
                  </button>
                </div>

                {/* Demo-only Test Simulator Button when in local mode */}
                {isMockMode && (
                  <button
                    type="button"
                    disabled={isTestingLine}
                    onClick={handleTestLineNotification}
                    className="w-full bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold py-2 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <BellRing size={14} /> ทดสอบดูตัวอย่างการ์ดแจ้งเตือน LINE บนหน้าจอ (โหมดจำลอง Demo)
                  </button>
                )}

                {/* Expandable QR Code & Auto-Prefilled Chat Panel */}
                {showQrPanel && (
                  <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4 animate-in fade-in duration-150">
                    <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 shadow-xs">
                      <img
                        src={prefilledLineQrImg}
                        alt={`QR Code เชื่อม LINE ${oaId}`}
                        className="w-28 h-28 object-contain"
                      />
                    </div>
                    <div className="space-y-2 text-xs flex-1">
                      <p className="font-bold text-slate-900 dark:text-white">
                        สแกนด้วยกล้องมือถือ หรือกดเปิดแอป LINE
                      </p>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        ระบบพิมพ์ข้อความ{' '}
                        <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-emerald-700 dark:text-emerald-300">
                          ผูกบัญชี {user.email}
                        </code>{' '}
                        เตรียมไว้ให้ในช่องแชทอัตโนมัติ แค่กดปุ่ม <strong>ส่ง (Send)</strong> ในแอป LINE 1 ครั้งแล้วกดปุ่มเช็กสถานะด้านล่างได้เลยครับ
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={prefilledLineChatUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-[#06C755] hover:bg-[#05b34c] text-white font-bold text-[11px] px-3 py-1.5 rounded-lg inline-flex items-center gap-1"
                        >
                          <ExternalLink size={12} /> เปิดในแอป LINE
                        </a>
                        <button
                          type="button"
                          disabled={isCheckingWebhookLink}
                          onClick={handleCheckWebhookLinked}
                          className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-[11px] px-3 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isCheckingWebhookLink ? (
                            <Loader2 size={12} className="animate-spin" />
                          ) : (
                            <RefreshCw size={12} />
                          )}
                          กดส่งใน LINE แล้ว คลิกเช็กสถานะ
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Optional Advanced Manual Input (Hidden by default so normal users aren't confused!) */}
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowManualLineInput(prev => !prev)}
                className="text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronDown
                  size={12}
                  className={`transition-transform ${showManualLineInput ? 'rotate-180' : ''}`}
                />
                ตั้งค่ารหัส LINE User ID ด้วยตนเอง (ขั้นสูง)
              </button>

              {showManualLineInput && (
                <div className="mt-2 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="วางรหัส LINE User ID ที่ขึ้นต้นด้วย U... (33 ตัวอักษร)"
                    value={lineUserId}
                    onChange={e => setLineUserId(e.target.value)}
                    className="flex-1 bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#06C755]"
                  />
                  <button
                    type="button"
                    disabled={isTestingLine}
                    onClick={handleTestLineNotification}
                    className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <BellRing size={13} /> ทดสอบรหัสนี้
                  </button>
                </div>
              )}
            </div>

            {lineTestNotice && (
              <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700/70 px-3 py-2 rounded-xl text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1.5">
                <CheckCircle size={14} className="shrink-0 text-[#06C755]" />
                <span>{lineTestNotice}</span>
              </div>
            )}
          </div>

          {/* 6. Change Password (PBKDF2-100k + Current Password Verification) */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Key size={14} className="text-amber-500" /> เปลี่ยนรหัสผ่านใหม่ (PBKDF2 100,000 รอบ — เว้นว่างหากไม่เปลี่ยน)
              </span>
              {newPassword && (
                <span
                  className={`text-[11px] font-bold ${
                    pwStrength.valid
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  ระดับความปลอดภัย: {pwStrength.label}
                </span>
              )}
            </h4>

            <div>
              <input
                type="password"
                placeholder="รหัสผ่านปัจจุบัน (จำเป็นต้องกรอกเมื่อต้องการตั้งรหัสผ่านใหม่)"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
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
                  onChange={e => setNewPassword(e.target.value)}
                  className="w-full bg-white dark:bg-[#11141c] border border-slate-300 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-sm"
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="ยืนยันรหัสผ่านใหม่"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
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
                  <span
                    className={
                      pwStrength.checks.minLength
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400'
                    }
                  >
                    {pwStrength.checks.minLength ? '✓' : '○'} อย่างน้อย 8 ตัวอักษร
                  </span>
                  <span
                    className={
                      pwStrength.checks.hasUpper
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400'
                    }
                  >
                    {pwStrength.checks.hasUpper ? '✓' : '○'} พิมพ์ใหญ่ (A-Z)
                  </span>
                  <span
                    className={
                      pwStrength.checks.hasLower
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400'
                    }
                  >
                    {pwStrength.checks.hasLower ? '✓' : '○'} พิมพ์เล็ก (a-z)
                  </span>
                  <span
                    className={
                      pwStrength.checks.hasNumber
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-slate-400'
                    }
                  >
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
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md shadow-emerald-600/25 flex items-center gap-2 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  กำลังบันทึก...
                </>
              ) : (
                <>
                  <Save size={15} />
                  บันทึกข้อมูลโปรไฟล์
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
