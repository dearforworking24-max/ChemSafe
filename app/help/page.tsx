"use client";

import { useState, useEffect } from 'react';
import { hybridDB } from '@/lib/supabase';
import {
  SupportTicket,
  TicketCategory,
  UserRole,
  Laboratory,
  LabIncidentReport,
  IncidentType,
  IncidentSeverity,
} from '@/lib/multi-lab-engine';
import {
  INCIDENT_TYPE_LABELS,
  INCIDENT_SEVERITY_META,
} from '@/components/LabIncidentsManager';
import { 
  LifeBuoy, Send, ShieldAlert, PhoneCall, FileText, 
  CheckCircle2, Clock, AlertCircle, MessageSquare, Plus,
  HelpCircle, BookOpen, Wrench, Sparkles, Building2,
  LogIn, UserPlus, ArrowRight, ShieldCheck, Database,
  Activity, Camera, Layers, Check, AlertOctagon, MapPin, FlaskConical
} from 'lucide-react';
import Link from 'next/link';

export default function HelpPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [activeTab, setActiveTab] = useState<'faqs' | 'lab_incident' | 'my_tickets' | 'new_ticket'>('faqs');

  // Lab Incident Reporting State (Strictly for assigned Lab Members: student & staff)
  const [assignedLabs, setAssignedLabs] = useState<Laboratory[]>([]);
  const [incidentLabId, setIncidentLabId] = useState<string>('');
  const [labIncidents, setLabIncidents] = useState<LabIncidentReport[]>([]);
  const [incidentType, setIncidentType] = useState<IncidentType>('spill');
  const [incidentSeverity, setIncidentSeverity] = useState<IncidentSeverity>('medium');
  const [incidentLocation, setIncidentLocation] = useState<string>('');
  const [incidentChemical, setIncidentChemical] = useState<string>('');
  const [incidentDesc, setIncidentDesc] = useState<string>('');
  const [isSubmittingIncident, setIsSubmittingIncident] = useState<boolean>(false);
  const [incidentSuccessMsg, setIncidentSuccessMsg] = useState<string | null>(null);

  // New Ticket Form State (Logged-in only)
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<TicketCategory>('chemical_request');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const userSession = localStorage.getItem('chemSafeUser');
      if (userSession) {
        try {
          const user = JSON.parse(userSession);
          setCurrentUser(user);
          const userTickets = await hybridDB.getTickets({ user_id: user.id });
          setTickets(userTickets);

          if (user.role === 'student' || user.role === 'staff') {
            const allLabs = await hybridDB.getLabs();
            const userLabIds: string[] = Array.isArray(user.assigned_lab_ids)
              ? user.assigned_lab_ids
              : [];
            const myLabs = allLabs.filter(l => userLabIds.includes(l.id));
            setAssignedLabs(myLabs);

            const activeId = hybridDB.getActiveLabId();
            const defaultLabId =
              myLabs.find(l => l.id === activeId)?.id || myLabs[0]?.id || '';
            setIncidentLabId(defaultLabId);
            if (defaultLabId) {
              const reports = await hybridDB.getIncidentReports(defaultLabId);
              setLabIncidents(reports);
            }
          }
        } catch (e) {}
      }
    }
    load();
  }, []);

  const handleIncidentLabChange = async (newLabId: string) => {
    setIncidentLabId(newLabId);
    if (newLabId) {
      const reports = await hybridDB.getIncidentReports(newLabId);
      setLabIncidents(reports);
    } else {
      setLabIncidents([]);
    }
  };

  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !incidentLabId) return;
    setIsSubmittingIncident(true);
    setIncidentSuccessMsg(null);
    try {
      const selectedLab = assignedLabs.find(l => l.id === incidentLabId);
      const created = await hybridDB.createIncidentReport({
        lab_id: incidentLabId,
        lab_name: selectedLab
          ? `${selectedLab.lab_code} - ${selectedLab.name_th}`
          : incidentLabId,
        reporter_id: currentUser.id,
        reporter_name: currentUser.full_name || currentUser.email,
        reporter_email: currentUser.email,
        incident_type: incidentType,
        severity: incidentSeverity,
        chemical_name: incidentChemical.trim(),
        location_detail: incidentLocation.trim(),
        description: incidentDesc.trim(),
      });
      setLabIncidents([created, ...labIncidents]);
      setIncidentChemical('');
      setIncidentLocation('');
      setIncidentDesc('');
      setIncidentSuccessMsg(
        'บันทึกเหตุฉุกเฉินและส่งแจ้งเตือนด่วนไปยังผู้ดูแลห้องปฏิบัติการผ่าน LINE OA เรียบร้อยแล้ว!'
      );
    } catch (err: any) {
      alert(err?.message || 'ไม่สามารถส่งรายงานอุบัติเหตุได้');
    } finally {
      setIsSubmittingIncident(false);
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setIsSubmitting(true);
    setSuccessMsg(null);

    try {
      const newTicket = await hybridDB.createTicket({
        user_id: currentUser.id,
        user_name: currentUser.full_name || currentUser.email,
        user_email: currentUser.email,
        user_role: currentUser.role as UserRole,
        lab_id: currentUser.assigned_lab_ids?.[0] || 'lab-org-01',
        category,
        subject,
        message
      });

      setTickets([newTicket, ...tickets]);
      setSuccessMsg('ส่งคำร้องขอความช่วยเหลือไปยังผู้ดูแลระบบเรียบร้อยแล้ว!');
      setSubject('');
      setMessage('');
      setTimeout(() => {
        setActiveTab('my_tickets');
        setSuccessMsg(null);
      }, 1800);
    } catch (err) {
      // ignore
    } finally {
      setIsSubmitting(false);
    }
  };

  const FAQS = [
    {
      q: 'หากเกิดสารเคมีหกหรือสัมผัสร่างกาย ควรทำอย่างไร?',
      a: 'ให้ล้างน้ำสะอาดไหลผ่านจุดที่สัมผัสอย่างน้อย 15 นาทีทันที ถอดเสื้อผ้าที่ปนเปื้อนออก และโทรแจ้งสายด่วนความปลอดภัยฉุกเฉิน (02-999-9999 ต่อ 119)'
    },
    {
      q: 'ทำไมสารบางตัวจึงห้ามเก็บไว้ในตู้เดียวกัน (Incompatible Storage)?',
      a: 'สารเคมีบางกลุ่มเมื่อสัมผัสหรือไอระเหยผสมกันจะเกิดปฏิกิริยารุนแรง เช่น กรดแก่ + เบสแก่ (เกิดความร้อนสูง), สารออกซิไดซ์ + สารไวไฟ (ติดไฟ/ระเบิด) สามารถตรวจสอบได้ที่เมนู "ตรวจสอบการผสม"'
    },
    {
      q: 'บุคคลทั่วไปสามารถเข้าถึงระบบส่วนใดได้บ้าง?',
      a: 'บุคคลทั่วไปสามารถค้นหาข้อมูลความปลอดภัย (SDS), ตรวจสอบความเข้ากันได้ของสารเคมี (Reactivity Checker) และดูคำแนะนำความปลอดภัยได้ฟรี โดยส่วนการจัดการสต็อกและคำขอเบิกสารจะสงวนสิทธิ์เฉพาะสมาชิกที่ลงทะเบียน'
    },
    {
      q: 'ต้องการบัญชีเข้าใช้งานระบบเบิกสารเคมีประจำห้องปฏิบัติการ ต้องทำอย่างไร?',
      a: 'ระบบปิดการสมัครสมาชิกสาธารณะเพื่อความปลอดภัยของคลังสารเคมี นักศึกษาและผู้วิจัยสามารถติดต่ออาจารย์หรือเจ้าของห้องแล็บที่สังกัดเพื่อออกบัญชีและรหัสผ่านชั่วคราวสำหรับเข้าใช้งานครั้งแรก'
    }
  ];

  return (
    <div className="p-3 sm:p-4 md:p-8 max-w-6xl mx-auto space-y-6 md:space-y-8 text-slate-800 dark:text-slate-200 pb-20">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-50 via-slate-100 to-teal-50 dark:from-emerald-950/40 dark:via-[#0e121b] dark:to-teal-950/30 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 md:p-8 relative overflow-hidden shadow-xs">
        <div className="relative z-10 space-y-2">
          <div className="inline-flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700/60 px-3 py-1 rounded-full text-xs font-bold text-emerald-800 dark:text-emerald-300 shadow-xs">
            <LifeBuoy size={14} className="text-[#149b5f] dark:text-emerald-400" /> 
            {currentUser ? 'ศูนย์ช่วยเหลือ & ส่งคำร้อง (Helpdesk & Support)' : 'ศูนย์แนะนำระบบและความปลอดภัย (ChemSafe Overview & Guide)'}
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
            {currentUser ? 'ให้ความช่วยเหลือ & ติดต่อผู้ดูแลระบบ' : 'ยินดีต้อนรับสู่ ChemSafe - ระบบจัดการความปลอดภัยสารเคมี'}
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-2xl leading-relaxed">
            {currentUser 
              ? 'สอบถามข้อสงสัย ขอสารเคมีพิเศษนอกคลัง แจ้งซ่อมบำรุงอุปกรณ์ความปลอดภัย หรือส่งคำร้องถึงผู้ดูแลระบบ (Superadmin)' 
              : 'แพลตฟอร์มบริหารจัดการความปลอดภัยสารเคมีและคลังห้องปฏิบัติการระดับมหาวิทยาลัย มาตรฐาน GHS และ NOAA CAMEO'}
          </p>
        </div>
      </div>

      {/* 📞 Emergency Contact Section */}
      {currentUser ? (
        // Logged-in Members: Show Full University Extensions
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white dark:bg-[#0e121b] border border-red-200 dark:border-red-900/40 p-4 rounded-2xl flex items-center gap-3.5 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800/80 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
              <PhoneCall size={22} />
            </div>
            <div>
              <p className="text-xs text-red-600 dark:text-red-400 font-bold uppercase tracking-wider">สายด่วนฉุกเฉินสารเคมี</p>
              <p className="text-base font-black text-slate-900 dark:text-white font-mono">02-999-9999 ต่อ 119</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">ตลอด 24 ชั่วโมง</p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-amber-200 dark:border-amber-900/40 p-4 rounded-2xl flex items-center gap-3.5 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/80 border border-amber-200 dark:border-amber-800/80 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
              <Building2 size={22} />
            </div>
            <div>
              <p className="text-xs text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider">แจ้งซ่อม Fume Hood / อุปกรณ์</p>
              <p className="text-base font-black text-slate-900 dark:text-white font-mono">02-999-9999 ต่อ 305</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">ฝ่ายวิศวกรรมและอาคาร</p>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-blue-200 dark:border-blue-900/40 p-4 rounded-2xl flex items-center gap-3.5 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/80 border border-blue-200 dark:border-blue-800/80 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <ShieldAlert size={22} />
            </div>
            <div>
              <p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider">หน่วยปฐมพยาบาลวิทยาศาสตร์</p>
              <p className="text-base font-black text-slate-900 dark:text-white">ห้อง SC-102 (ชั้น 1)</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">ชุดปฐมพยาบาล & ล้างตาฉุกเฉิน</p>
            </div>
          </div>
        </div>
      ) : (
        // Public Visitors (Non-logged in): Clean 24-hr Emergency Hotline Card Only
        <div className="bg-white dark:bg-[#0e121b] border border-red-200 dark:border-red-900/40 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/80 border border-red-200 dark:border-red-800/80 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
              <PhoneCall size={22} />
            </div>
            <div>
              <p className="text-xs text-red-600 dark:text-red-400 font-bold uppercase tracking-wider">
                🚨 สายด่วนฉุกเฉินกรณีเกิดอุบัติเหตุสารเคมี (Chemical Safety Hotline)
              </p>
              <p className="text-lg sm:text-xl font-black text-slate-900 dark:text-white font-mono">
                02-999-9999 <span className="text-sm font-semibold text-slate-500">ต่อ 119 (ตลอด 24 ชั่วโมง)</span>
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 shrink-0 sm:text-right">
            <span>แจ้งเหตุสารเคมีรั่วไหล • ไฟไหม้สารเคมี • สัมผัสสารอันตราย</span>
          </div>
        </div>
      )}

      {/* 🌟 PUBLIC GUEST SHOWCASE: Features & Capabilities of ChemSafe */}
      {!currentUser && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles size={18} className="text-amber-500" /> ฟังก์ชันและความสามารถของระบบ ChemSafe
            </h3>
            <span className="text-xs text-slate-400 hidden sm:inline">ระบบความปลอดภัยมาตรฐานสากล</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Feature 1 */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-emerald-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#149b5f] dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800/50">
                <Database size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                1. คลังข้อมูลสารเคมี & เอกสาร SDS
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                สืบค้นข้อมูลสารเคมีมากกว่า 50+ ชนิด พร้อมสูตรโมเลกุล, CAS Number, ระดับความเสี่ยง และข้อควรระวังตามมาตรฐาน GHS สากล
              </p>
              <Link href="/search" className="text-xs text-[#149b5f] dark:text-emerald-400 font-bold inline-flex items-center gap-1 pt-1 hover:underline">
                เปิดค้นหาคลังสารเคมี <ArrowRight size={13} />
              </Link>
            </div>

            {/* Feature 2 */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-cyan-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-200 dark:border-cyan-800/50">
                <Activity size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                2. จำลองปฏิกิริยาและความเข้ากันได้
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                จำลองการผสมสารเคมี 2 ชนิดด้วยอัลกอริทึม NOAA CAMEO เพื่อแจ้งเตือนความร้อนสูง แก๊สพิษ หรือการระเบิดก่อนทำแล็บจริง
              </p>
              <Link href="/check" className="text-xs text-cyan-600 dark:text-cyan-400 font-bold inline-flex items-center gap-1 pt-1 hover:underline">
                ทดลองตรวจการผสมสาร <ArrowRight size={13} />
              </Link>
            </div>

            {/* Feature 3 */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-purple-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200 dark:border-purple-800/50">
                <Camera size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                3. สแกน QR Code บนขวดสารเคมี
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                สแกนฉลาก GHS บนขวดสารเคมีผ่านกล้องสมาร์ตโฟน เพื่อตรวจสอบอุปกรณ์ PPE และการปฐมพยาบาลเบื้องต้นได้ทันที
              </p>
              <Link href="/scanner" className="text-xs text-purple-600 dark:text-purple-400 font-bold inline-flex items-center gap-1 pt-1 hover:underline">
                เปิดสแกน QR ดูข้อมูลความปลอดภัย <ArrowRight size={13} />
              </Link>
            </div>

            {/* Feature 4 */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-amber-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/50">
                <Layers size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                4. ระบบควบคุมคลังหลายห้องแล็บ
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                แยกการบริหารสต็อกตามห้องแล็บจริง พร้อมระบบตรวจสอบความขัดแย้งของสารที่จัดเก็บในตู้เดียวกัน (Incompatibility Audit)
              </p>
              <span className="text-xs text-slate-400 inline-block pt-1">
                🔒 สิทธิ์สำหรับเจ้าหน้าที่แล็บ (Staff)
              </span>
            </div>

            {/* Feature 5 */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-blue-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800/50">
                <FileText size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                5. ระบบขอเบิกสารเคมีออนไลน์
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                นักศึกษาสามารถส่งคำขอเบิกสารเคมีสำหรับทำวิจัยออนไลน์ พร้อมระบบอนุมัติและบันทึกประวัติการเบิกจ่ายอัตโนมัติ
              </p>
              <span className="text-xs text-slate-400 inline-block pt-1">
                🔒 สิทธิ์สำหรับนักศึกษา & นักวิจัย
              </span>
            </div>

            {/* Feature 6: Superadmin Control */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-2 hover:border-emerald-500/40 transition-all">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-[#149b5f] dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800/50">
                <ShieldCheck size={20} />
              </div>
              <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                6. ระบบควบคุมส่วนกลางโดยผู้ดูแลระบบ
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                บริหารจัดการห้องปฏิบัติการทั้งหมด แต่งตั้งและผูกสิทธิ์ผู้ดูแลห้องแล็บ จัดการแคตตาล็อกสารเคมีมาตรฐาน และตอบรับคำร้องช่วยเหลือ
              </p>
              <span className="text-xs text-slate-400 inline-block pt-1">
                🔒 สิทธิ์สำหรับผู้ดูแลระบบ (Superadmin)
              </span>
            </div>
          </div>

          {/* Member Login Call To Action Banner */}
          <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-emerald-900/20">
            <div>
              <h4 className="text-base sm:text-lg font-black">
                เป็นสมาชิกห้องปฏิบัติการที่ได้รับบัญชีจากผู้ดูแลแล็บแล้ว?
              </h4>
              <p className="text-xs sm:text-sm text-emerald-100 mt-0.5">
                เข้าสู่ระบบด้วยอีเมลและรหัสผ่านที่ได้รับจากผู้ดูแลห้องปฏิบัติการ เพื่อดูสต๊อกและส่งคำขอเบิกสารเคมีในแล็บของคุณ
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/login"
                className="bg-white hover:bg-slate-100 text-emerald-900 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-xs flex items-center gap-1.5"
              >
                <LogIn size={15} /> เข้าสู่ระบบสมาชิกแล็บ
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* 📑 Tabs for Logged-In Users */}
      {currentUser && (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <button
            onClick={() => setActiveTab('faqs')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'faqs'
                ? 'bg-[#149b5f] text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <HelpCircle size={15} /> คำแนะนำความปลอดภัย (FAQs)
          </button>

          {(currentUser.role === 'student' || currentUser.role === 'staff') && assignedLabs.length > 0 && (
            <button
              onClick={() => setActiveTab('lab_incident')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'lab_incident'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/60'
              }`}
            >
              <AlertOctagon size={15} /> แจ้งอุบัติเหตุ / สารรั่วไหลในแล็บ
            </button>
          )}

          <button
            onClick={() => setActiveTab('new_ticket')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'new_ticket'
                ? 'bg-[#149b5f] text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Plus size={15} /> ส่งคำร้องขอความช่วยเหลือ
          </button>

          <button
            onClick={() => setActiveTab('my_tickets')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'my_tickets'
                ? 'bg-[#149b5f] text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
            }`}
          >
            <MessageSquare size={15} /> ประวัติคำร้องของฉัน ({tickets.length})
          </button>
        </div>
      )}

      {/* TAB 1: FAQs & Safety SOPs */}
      {(!currentUser || activeTab === 'faqs') && (
        <div className="space-y-6">
          {/* Emergency First-Aid & Spill Response SOPs */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert size={18} className="text-red-600 dark:text-red-400" /> ขั้นตอนรับมือเหตุฉุกเฉินเบื้องต้น (Emergency First-Aid & Spill SOP)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#0e121b] border border-red-200/80 dark:border-red-900/40 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
                <h4 className="text-xs sm:text-sm font-bold text-red-700 dark:text-red-300">👁️ 1. สารเคมีกระเด็นเข้าตา (Eye Contact)</h4>
                <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                  <li>ไปที่อ่างล้างตาฉุกเฉิน (Emergency Eyewash) ทันที</li>
                  <li>เปิดเปลือกตาบนและล่างค้างไว้ แล้วล้างด้วยน้ำสะอาดไหลผ่านต่อเนื่องอย่างน้อย 15–20 นาที</li>
                  <li>ห้ามขยี้ตาหรือใช้สารเคมีอื่นล้างสะเทิน ปิดตาด้วยผ้าก๊อซสะอาดและรีบพบจักษุแพทย์</li>
                </ul>
              </div>

              <div className="bg-white dark:bg-[#0e121b] border border-amber-200/80 dark:border-amber-900/40 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
                <h4 className="text-xs sm:text-sm font-bold text-amber-700 dark:text-amber-300">🖐️ 2. สารเคมีสัมผัสผิวหนัง (Skin Contact)</h4>
                <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                  <li>ถอดเสื้อผ้า เสื้อกาวน์ หรือเครื่องประดับที่เปื้อนสารเคมีออกทันที</li>
                  <li>ล้างบริเวณที่สัมผัสด้วยน้ำสะอาดไหลผ่านปริมาณมากอย่างน้อย 15 นาที</li>
                  <li>ห้ามทาครีมหรือใช้กรด/ด่างล้างสะเทินบนผิวหนังเพราะจะเกิดความร้อนซ้ำซ้อน</li>
                </ul>
              </div>

              <div className="bg-white dark:bg-[#0e121b] border border-blue-200/80 dark:border-blue-900/40 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
                <h4 className="text-xs sm:text-sm font-bold text-blue-700 dark:text-blue-300">🫁 3. สูดดมไอระเหยสารพิษ (Inhalation)</h4>
                <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                  <li>ผู้ช่วยเหลือต้องประเมินความปลอดภัยก่อนเข้าไปเคลื่อนย้ายผู้ป่วย</li>
                  <li>รีบนำผู้ป่วยออกไปยังบริเวณที่มีอากาศบริสุทธิ์ และคลายเสื้อผ้าให้หายใจสะดวก</li>
                  <li>หากมีอาการหายใจลำบากหรือหมดสติ ให้โทรแจ้งสายด่วนฉุกเฉินทันที</li>
                </ul>
              </div>

              <div className="bg-white dark:bg-[#0e121b] border border-emerald-200/80 dark:border-emerald-900/40 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
                <h4 className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-300">🧪 4. สารเคมีหกรั่วไหล (Chemical Spill Control)</h4>
                <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                  <li>แจ้งเตือนผู้ปฏิบัติงานในห้องแล็บและเปิดระบบระบายอากาศ / ตู้ดูดควัน</li>
                  <li>สวมอุปกรณ์ PPE ครบชุด แล้วใช้ชุดดูดซับสารเคมี (Spill Kit / ทรายแห้ง) ล้อมกั้นไม่ให้ไหลลงท่อน้ำทิ้ง</li>
                  <li>เก็บกู้ใส่ภาชนะของเสียอันตรายพร้อมติดป้ายระบุชนิดสารเคมีให้ชัดเจน</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen size={18} className="text-[#149b5f] dark:text-emerald-400" /> คำถามที่พบบ่อยและข้อควรปฏิบัติในห้องแล็บ
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {FAQS.map((faq, idx) => (
                <div key={idx} className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-2 shadow-xs">
                  <h4 className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-[#149b5f] dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 flex items-center justify-center text-xs shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    {faq.q}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-7">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1B: Lab Incident & Spill Reporting (Strictly for Assigned Lab Members Only) */}
      {currentUser &&
        (currentUser.role === 'student' || currentUser.role === 'staff') &&
        activeTab === 'lab_incident' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-[#0e121b] border border-red-200 dark:border-red-900/50 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <AlertOctagon size={19} className="text-red-600 dark:text-red-400" />
                  แจ้งอุบัติเหตุ / สารเคมีหกรั่วไหลในห้องปฏิบัติการ
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  รายงานนี้จะส่งแจ้งเตือนด่วนแบบ Flex Message เข้า LINE OA ของผู้ดูแลห้องปฏิบัติการที่คุณสังกัดทันที (ไม่เปิดเผยต่อบุคคลภายนอก)
                </p>
              </div>

              {incidentSuccessMsg && (
                <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 p-3.5 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                  <span>{incidentSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmitIncident} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ห้องปฏิบัติการที่เกิดเหตุ *
                  </label>
                  <select
                    value={incidentLabId}
                    onChange={e => handleIncidentLabChange(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-red-500"
                  >
                    {assignedLabs.map(l => (
                      <option key={l.id} value={l.id}>
                        {l.lab_code} - {l.name_th} ({l.room_number})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ประเภทอุบัติเหตุ *
                    </label>
                    <select
                      value={incidentType}
                      onChange={e => setIncidentType(e.target.value as IncidentType)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                    >
                      {Object.entries(INCIDENT_TYPE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      ระดับความรุนแรง *
                    </label>
                    <select
                      value={incidentSeverity}
                      onChange={e => setIncidentSeverity(e.target.value as IncidentSeverity)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                    >
                      <option value="low">🟢 เล็กน้อย (ควบคุมพื้นที่ได้แล้ว)</option>
                      <option value="medium">🟡 ปานกลาง (ต้องใช้ชุด Spill Kit)</option>
                      <option value="high">🟠 รุนแรง (สัมผัสสาร / ต้องการความช่วยเหลือ)</option>
                      <option value="critical">🔴 วิกฤตฉุกเฉิน (ไฟไหม้ / แก๊สพิษ / ส่งแพทย์)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      จุดเกิดเหตุในห้องแล็บ *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="เช่น โต๊ะปฏิบัติการ 3 / หน้าตู้ดูดควัน"
                      value={incidentLocation}
                      onChange={e => setIncidentLocation(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      สารเคมีที่เกี่ยวข้อง (ถ้ามี)
                    </label>
                    <input
                      type="text"
                      placeholder="เช่น กรดไฮโดรคลอริก 37%"
                      value={incidentChemical}
                      onChange={e => setIncidentChemical(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    รายละเอียดเหตุการณ์และการปฐมพยาบาลเบื้องต้น *
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="ระบุสิ่งที่เกิดขึ้น ปริมาณที่หก ผู้ได้รับบาดเจ็บ (ถ้ามี) และการกั้นพื้นที่เบื้องต้น..."
                    value={incidentDesc}
                    onChange={e => setIncidentDesc(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:border-red-500 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingIncident}
                  className="w-full bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-bold py-3 rounded-xl shadow-md shadow-red-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Send size={15} /> ส่งแจ้งเหตุฉุกเฉินถึงผู้ดูแลห้องแล็บทันที
                </button>
              </form>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock size={16} className="text-red-500" />
                  สถานะรายงานอุบัติเหตุในห้องแล็บนี้ ({labIncidents.length})
                </h4>
                {currentUser.role === 'staff' && (
                  <Link
                    href="/admin?tab=incidents"
                    className="text-xs font-bold text-[#149b5f] dark:text-emerald-400 hover:underline"
                  >
                    จัดการและปิดเคสในหน้าผู้ดูแลแล็บ →
                  </Link>
                )}
              </div>

              {labIncidents.length === 0 ? (
                <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  ยังไม่มีประวัติการแจ้งอุบัติเหตุในห้องปฏิบัติการนี้
                </div>
              ) : (
                <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                  {labIncidents.map(rep => {
                    const sev =
                      INCIDENT_SEVERITY_META[rep.severity] || INCIDENT_SEVERITY_META.medium;
                    return (
                      <div
                        key={rep.id}
                        className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-xs text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-red-600 dark:text-red-400">
                              {rep.incident_no}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sev.badgeClass}`}
                            >
                              {sev.label}
                            </span>
                          </div>
                          {rep.status === 'resolved' ? (
                            <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                              ✓ แก้ไขเรียบร้อยแล้ว
                            </span>
                          ) : (
                            <span className="bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold">
                              ⏳ รอผู้ดูแลแล็บดำเนินการ
                            </span>
                          )}
                        </div>

                        <p className="font-bold text-slate-900 dark:text-white">
                          {INCIDENT_TYPE_LABELS[rep.incident_type] || rep.incident_type}
                        </p>

                        <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={12} className="text-red-500" /> {rep.location_detail}
                          </span>
                          {rep.chemical_name && (
                            <span className="inline-flex items-center gap-1">
                              <FlaskConical size={12} className="text-amber-500" /> {rep.chemical_name}
                            </span>
                          )}
                        </div>

                        <p className="text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#131722] p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                          {rep.description}
                        </p>

                        {rep.resolution_note && (
                          <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-2.5 rounded-xl text-[11px] text-emerald-900 dark:text-emerald-200">
                            <strong>การดำเนินการโดย {rep.resolved_by || 'ผู้ดูแลแล็บ'}:</strong>{' '}
                            {rep.resolution_note}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

      {/* TAB 2: New Ticket Form (Logged-in Only) */}
      {currentUser && activeTab === 'new_ticket' && (
        <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 md:p-8 max-w-2xl shadow-xs">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-1.5 flex items-center gap-2">
            <Send size={18} className="text-[#149b5f] dark:text-emerald-400" /> แบบฟอร์มส่งคำร้องขอความช่วยเหลือ / แจ้งปัญหา
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            เรื่องที่ส่งจะถูกส่งตรงไปยังแดชบอร์ดของผู้ดูแลระบบ (Superadmin) เพื่อรับการตรวจสอบและประสานงานช่วยเหลือ
          </p>

          {successMsg && (
            <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-600 p-3.5 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
              <CheckCircle2 size={18} className="text-[#149b5f] dark:text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmitTicket} className="space-y-4 text-xs sm:text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">ประเภทคำร้อง *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-xs cursor-pointer"
              >
                <option value="chemical_request">🧪 ขอเสนอแนะสั่งซื้อสารเคมีเพิ่มเติม</option>
                <option value="safety_hazard">⚠️ แจ้งอุปกรณ์ความปลอดภัยชำรุด / ตู้ดูดควันมีปัญหา</option>
                <option value="lab_access">🔑 ขอเปิดสิทธิ์หรือเปลี่ยนห้องแล็บรับผิดชอบ</option>
                <option value="system_issue">💻 แจ้งปัญหาการใช้งานระบบ</option>
                <option value="other">📝 เรื่องอื่นๆ</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">หัวข้อเรื่อง *</label>
              <input
                type="text"
                required
                placeholder="เช่น ขอเสนอแนะสั่งซื้อสาร Dichloromethane เพิ่มเติม"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 shadow-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">รายละเอียดและข้อความ *</label>
              <textarea
                required
                rows={4}
                placeholder="ระบุรายละเอียด เช่น ปริมาณที่ต้องการ เหตุผลในการใช้งาน หรือตำแหน่งของอุปกรณ์ที่ชำรุด..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 resize-none shadow-xs"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#149b5f] hover:bg-emerald-600 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer text-xs sm:text-sm"
            >
              <Send size={15} /> ส่งคำร้องไปยัง Superadmin
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: My Tickets History (Logged-in Only) */}
      {currentUser && activeTab === 'my_tickets' && (
        <div className="space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare size={18} className="text-[#149b5f] dark:text-emerald-400" /> ประวัติและสถานะการช่วยเหลือของฉัน
          </h3>

          {tickets.length === 0 ? (
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-xs shadow-xs">
              ยังไม่มีประวัติการส่งคำร้องขอความช่วยเหลือ
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#149b5f] dark:text-emerald-400">{t.ticket_no}</span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.subject}</h4>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        ส่งเมื่อ: {new Date(t.created_at).toLocaleString('th-TH')}
                      </p>
                    </div>

                    <div>
                      {t.status === 'resolved' ? (
                        <span className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                          <CheckCircle2 size={13} /> ดำเนินการช่วยเหลือแล้ว
                        </span>
                      ) : t.status === 'in_progress' ? (
                        <span className="bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                          <Clock size={13} /> กำลังประสานงาน
                        </span>
                      ) : (
                        <span className="bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                          <Clock size={13} /> รอผู้ดูแลระบบตรวจสอบ
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#131722] p-3 rounded-xl border border-slate-200 dark:border-slate-800/60">
                    {t.message}
                  </p>

                  {t.admin_response && (
                    <div className="bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 p-3.5 rounded-xl space-y-1">
                      <p className="text-[11px] font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                        👑 คำตอบ/ความคืบหน้าจากผู้ดูแลระบบ ({t.responded_by || 'Superadmin'}):
                      </p>
                      <p className="text-xs text-purple-900 dark:text-purple-100">
                        {t.admin_response}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}

