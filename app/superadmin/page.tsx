"use client";

import { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { hybridDB } from '@/lib/supabase';
import { 
  Laboratory, UserAccount, UserRole, UserStatus, SupportTicket,
  RequisitionItem, BIG_CHEMICAL_CATALOG, generateTempPassword,
  LAB_TEMPLATES, getTemplateChemicals
} from '@/lib/multi-lab-engine';
import { ChemicalItem } from '@/lib/chemical-engine';
import LabTemplateWizardModal from '@/components/LabTemplateWizardModal';
import { 
  ShieldCheck, Users, Building, Plus, Edit, Trash2, 
  CheckCircle, XCircle, AlertCircle, Save, X, Loader2, 
  ArrowRight, UserPlus, LifeBuoy, Send, MessageSquare, Clock, 
  CheckCircle2, BarChart3, Sparkles, AlertOctagon, Sliders,
  Download, ShieldAlert, FileText, Search, Filter, RefreshCw,
  TrendingUp, Activity, CheckSquare, PhoneCall, Award, Info, AlertTriangle
} from 'lucide-react';
import Link from 'next/link';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid
} from 'recharts';

export default function SuperadminPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'labs' | 'users' | 'catalog' | 'support'>('overview');

  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [chemicals, setChemicals] = useState<ChemicalItem[]>([]);
  const [requisitions, setRequisitions] = useState<RequisitionItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLabFilter, setSelectedLabFilter] = useState('all');
  const [selectedOrgFilter, setSelectedOrgFilter] = useState('all');
  const [labSearchQuery, setLabSearchQuery] = useState('');

  // Lab Create/Edit Wizard Modal State
  const [isLabModalOpen, setIsLabModalOpen] = useState(false);
  const [isEditingLab, setIsEditingLab] = useState(false);
  const [editingLabTarget, setEditingLabTarget] = useState<Laboratory | null>(null);

  // Assign Staff Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedStaffUser, setSelectedStaffUser] = useState<UserAccount | null>(null);
  const [selectedLabIds, setSelectedLabIds] = useState<string[]>([]);

  // Admin Provision User / Lab Owner Modal State
  const [isProvisionModalOpen, setIsProvisionModalOpen] = useState(false);
  const [provEmail, setProvEmail] = useState('');
  const [provName, setProvName] = useState('');
  const [provOrg, setProvOrg] = useState('');
  const [provRole, setProvRole] = useState<'staff' | 'student'>('staff');
  const [provLabSetupMode, setProvLabSetupMode] = useState<'self_service' | 'from_template' | 'existing'>('self_service');
  const [provTemplateId, setProvTemplateId] = useState('tpl-organic');
  const [provNewLabRoom, setProvNewLabRoom] = useState('SC-101');
  const [provLabIds, setProvLabIds] = useState<string[]>([]);
  const [provTempPass, setProvTempPass] = useState('');
  const [provError, setProvError] = useState<string | null>(null);
  const [isProvisioning, setIsProvisioning] = useState(false);
  const [adminIssuedCreds, setAdminIssuedCreds] = useState<{
    email: string;
    role: string;
    tempPassword?: string;
    note: string;
  } | null>(null);

  // Ticket Response State
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketResponseText, setTicketResponseText] = useState('');
  const [isSavingResponse, setIsSavingResponse] = useState(false);

  // Sync tab with URL search parameter
  useEffect(() => {
    if (tabParam && ['overview', 'labs', 'users', 'catalog', 'support'].includes(tabParam)) {
      setActiveTab(tabParam as 'overview' | 'labs' | 'users' | 'catalog' | 'support');
    } else if (!tabParam) {
      setActiveTab('overview');
    }
  }, [tabParam]);

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      try {
        const parsed = JSON.parse(userSession);
        if (parsed.role === 'superadmin') {
          setCurrentUser(parsed);
          setIsAuthorized(true);
          loadAllData();
        } else {
          router.push('/');
        }
      } catch (e) {
        router.push('/login');
      }
    } else {
      router.push('/login');
    }
  }, []);

  const loadAllData = async () => {
    setIsLoading(true);
    const [labsData, usersData, chemicalsData, reqsData, ticketsData] = await Promise.all([
      hybridDB.getLabs(),
      hybridDB.getUsers(),
      hybridDB.getChemicals(),
      hybridDB.getRequisitions(),
      hybridDB.getTickets(),
    ]);
    setLabs(labsData);
    setUsers(usersData);
    setChemicals(chemicalsData);
    setRequisitions(reqsData);
    setTickets(ticketsData);
    setIsLoading(false);
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    router.push(`/superadmin?tab=${tab}`);
  };

  // Lab Management Handlers
  const handleOpenAddLab = () => {
    setIsEditingLab(false);
    setEditingLabTarget(null);
    setIsLabModalOpen(true);
  };

  const handleOpenEditLab = (lab: Laboratory) => {
    setIsEditingLab(true);
    setEditingLabTarget(lab);
    setIsLabModalOpen(true);
  };

  const handleDeleteLab = async (labId: string, labName: string) => {
    if (confirm(`คุณต้องการลบหรือยกเลิกการใช้งานห้องแล็บ "${labName}" ใช่หรือไม่?`)) {
      await hybridDB.deleteLab(labId);
      await loadAllData();
    }
  };

  // Assign Staff Handlers
  const handleOpenAssignStaff = (user: UserAccount) => {
    setSelectedStaffUser(user);
    setSelectedLabIds(user.assigned_lab_ids || []);
    setIsAssignModalOpen(true);
  };

  const handleSaveAssignStaff = async () => {
    if (!selectedStaffUser) return;
    await hybridDB.updateUserRole(selectedStaffUser.id, selectedStaffUser.role, selectedLabIds);
    setIsAssignModalOpen(false);
    await loadAllData();
  };

  const toggleLabSelection = (labId: string) => {
    if (selectedLabIds.includes(labId)) {
      setSelectedLabIds(selectedLabIds.filter(id => id !== labId));
    } else {
      setSelectedLabIds([...selectedLabIds, labId]);
    }
  };

  const handleChangeRole = async (user: UserAccount, newRole: UserRole) => {
    await hybridDB.updateUserRole(user.id, newRole);
    await loadAllData();
    // แบบ A: เมื่อแต่งตั้งผู้ใช้เป็นผู้ดูแลแล็บ (staff) ให้เปิดหน้าต่างเลือกห้องแล็บที่รับผิดชอบทันที
    if (newRole === 'staff') {
      setSelectedStaffUser({ ...user, role: 'staff' });
      setSelectedLabIds(user.assigned_lab_ids || []);
      setIsAssignModalOpen(true);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: UserStatus) => {
    const nextStatus: UserStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await hybridDB.updateUserStatus(userId, nextStatus);
    await loadAllData();
  };

  const handleOpenProvisionModal = () => {
    setProvEmail('');
    setProvName('');
    setProvOrg('');
    setProvRole('staff');
    setProvLabSetupMode('self_service');
    setProvTemplateId('tpl-organic');
    setProvNewLabRoom('SC-101');
    setProvLabIds(labs[0] ? [labs[0].id] : []);
    setProvTempPass(generateTempPassword(8));
    setProvError(null);
    setIsProvisionModalOpen(true);
  };

  const toggleProvLab = (labId: string) => {
    if (provLabIds.includes(labId)) {
      setProvLabIds(provLabIds.filter(id => id !== labId));
    } else {
      setProvLabIds([...provLabIds, labId]);
    }
  };

  const handleAdminProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvError(null);
    if (provTempPass.trim().length < 6) {
      setProvError('รหัสผ่านชั่วคราวต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }
    if (provRole === 'student' && provLabIds.length === 0) {
      setProvError('สำหรับผู้ใช้งานห้องแล็บ กรุณาเลือกห้องปฏิบัติการที่จะสังกัดอย่างน้อย 1 ห้อง');
      return;
    }
    if (provRole === 'staff' && provLabSetupMode === 'from_template' && !provOrg.trim()) {
      setProvError('กรุณาระบุชื่อองค์กร / มหาวิทยาลัย สำหรับสร้างห้องแล็บจากเทมเพลต');
      return;
    }

    setIsProvisioning(true);
    try {
      let targetLabIds: string[] = [];
      let autoCreatedNote = '';

      if (provRole === 'student') {
        targetLabIds = provLabIds;
      } else if (provLabSetupMode === 'existing') {
        targetLabIds = provLabIds;
      } else if (provLabSetupMode === 'from_template') {
        const tpl = LAB_TEMPLATES.find(t => t.id === provTemplateId) || LAB_TEMPLATES[0];
        const sameCount = labs.filter(l => l.lab_code?.toUpperCase().startsWith(tpl.code_prefix)).length;
        const autoCode = `${tpl.code_prefix}-${String(sameCount + 1).padStart(2, '0')}`;
        const createdRes = await hybridDB.createLabFromTemplate({
          lab: {
            organization: provOrg.trim(),
            lab_code: autoCode,
            name_th: tpl.name_th || 'ห้องปฏิบัติการเคมี',
            name_en: tpl.name_en || 'Chemistry Laboratory',
            building: tpl.default_building || 'อาคารปฏิบัติการวิทยาศาสตร์',
            room_number: provNewLabRoom.trim() || 'SC-101',
            department: tpl.default_department || 'สาขาวิชาเคมี',
            description: tpl.description,
            is_active: true,
          },
          templateId: tpl.id,
        });
        targetLabIds = [createdRes.lab.id];
        autoCreatedNote = ` (สร้างห้องแล็บ ${createdRes.lab.lab_code} พร้อมสารตั้งต้น ${createdRes.seededCount} ชนิดผูกให้เรียบร้อยแล้ว)`;
      } else {
        targetLabIds = [];
      }

      const res = await hybridDB.provisionLabUser({
        email: provEmail,
        full_name: provName,
        role: provRole,
        organization: provOrg.trim(),
        lab_ids: targetLabIds,
        temp_password: provTempPass.trim(),
      });
      if (!res.success) {
        setProvError(res.message || 'ไม่สามารถสร้างบัญชีได้');
      } else {
        setIsProvisionModalOpen(false);
        setAdminIssuedCreds({
          email: provEmail.trim().toLowerCase(),
          role: provRole === 'staff' ? 'เจ้าของห้อง / ผู้ดูแลแล็บ (Staff)' : 'ผู้ใช้งานแล็บ (Lab User)',
          tempPassword: res.alreadyExisted ? undefined : provTempPass.trim(),
          note: res.alreadyExisted
            ? res.message || 'อัปเดตสิทธิ์เข้าห้องแล็บให้บัญชีเดิมแล้ว'
            : provRole === 'staff' && provLabSetupMode === 'self_service'
            ? 'เมื่อเจ้าของแล็บล็อกอินและเปลี่ยนรหัสผ่านเสร็จ จะสามารถกดเลือกเทมเพลตสร้างและตั้งค่าห้องแล็บของตนเองได้ทันที'
            : `ระบบจะบังคับให้ตั้งรหัสผ่านใหม่เมื่อล็อกอินครั้งแรก${autoCreatedNote}`,
        });
        await loadAllData();
      }
    } catch (err: any) {
      setProvError(err.message || 'เกิดข้อผิดพลาด');
    } finally {
      setIsProvisioning(false);
    }
  };

  const handleAdminResetPassword = async (user: UserAccount) => {
    const fresh = generateTempPassword(8);
    if (!confirm(`ต้องการออกรหัสผ่านชั่วคราวใหม่ให้ "${user.full_name}" (${user.email}) ใช่หรือไม่?`)) return;
    await hybridDB.resetUserTempPassword(user.id, fresh);
    setAdminIssuedCreds({
      email: user.email,
      role: user.role === 'staff' ? 'ผู้ดูแลห้องแล็บ (Staff)' : 'ผู้ใช้งานแล็บ (Lab User)',
      tempPassword: fresh,
      note: `รีเซ็ตรหัสผ่านชั่วคราวให้ ${user.full_name} เรียบร้อยแล้ว`,
    });
    await loadAllData();
  };

  // Ticket Handler
  const handleRespondTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setIsSavingResponse(true);

    try {
      await hybridDB.updateTicketResponse(
        selectedTicket.id,
        ticketResponseText,
        currentUser.full_name || 'Superadmin',
        'resolved'
      );
      setSelectedTicket(null);
      setTicketResponseText('');
      await loadAllData();
    } finally {
      setIsSavingResponse(false);
    }
  };

  // Export JSON Database
  const handleExportDatabase = () => {
    const exportData = {
      exportDate: new Date().toISOString(),
      system: 'ChemSafe Multi-Lab Inventory & Safety Platform',
      labs,
      users: users.map(u => ({ ...u, password_hash: '[PROTECTED]' })),
      chemicals,
      requisitions,
      tickets
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chemsafe-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Organization / University Grouping for Multi-Org Oversight
  const organizationGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        orgName: string;
        labs: Laboratory[];
        chemCount: number;
        ownerNames: Set<string>;
      }
    >();

    for (const lab of labs) {
      const orgName = (lab.organization || '').trim() || 'ไม่ระบุองค์กร / มหาวิทยาลัย';
      if (!map.has(orgName)) {
        map.set(orgName, {
          orgName,
          labs: [],
          chemCount: 0,
          ownerNames: new Set(),
        });
      }
      const group = map.get(orgName)!;
      group.labs.push(lab);
      const labChems = chemicals.filter((c: any) => c.lab_id === lab.id).length;
      group.chemCount += labChems;
      users
        .filter(u => u.role === 'staff' && u.assigned_lab_ids?.includes(lab.id))
        .forEach(s => group.ownerNames.add(s.full_name));
    }

    return Array.from(map.values());
  }, [labs, chemicals, users]);

  const filteredOrganizationGroups = useMemo(() => {
    const q = labSearchQuery.trim().toLowerCase();
    return organizationGroups
      .filter(g => selectedOrgFilter === 'all' || g.orgName === selectedOrgFilter)
      .map(g => {
        if (!q) return g;
        const matchedLabs = g.labs.filter(lab => {
          const owners = users
            .filter(u => u.role === 'staff' && u.assigned_lab_ids?.includes(lab.id))
            .map(u => u.full_name.toLowerCase())
            .join(' ');
          return (
            g.orgName.toLowerCase().includes(q) ||
            lab.lab_code.toLowerCase().includes(q) ||
            lab.name_th.toLowerCase().includes(q) ||
            (lab.name_en || '').toLowerCase().includes(q) ||
            (lab.building || '').toLowerCase().includes(q) ||
            (lab.room_number || '').toLowerCase().includes(q) ||
            (lab.department || '').toLowerCase().includes(q) ||
            owners.includes(q)
          );
        });
        return { ...g, labs: matchedLabs };
      })
      .filter(g => g.labs.length > 0);
  }, [organizationGroups, selectedOrgFilter, labSearchQuery, users]);

  // Analytics Calculations
  const labDistributionData = useMemo(() => {
    return labs.map(lab => {
      const labChems = chemicals.filter(c => c.lab_id === lab.id);
      return {
        name: lab.lab_code,
        fullName: lab.name_th,
        count: labChems.length,
        highRisk: labChems.filter(c => c.risk_level === 'ความเสี่ยงสูง').length
      };
    });
  }, [labs, chemicals]);

  const riskPieData = useMemo(() => {
    const high = chemicals.filter(c => c.risk_level === 'ความเสี่ยงสูง').length;
    const med = chemicals.filter(c => c.risk_level === 'ความเสี่ยงปานกลาง').length;
    const low = chemicals.filter(c => c.risk_level === 'ความเสี่ยงต่ำ').length;
    return [
      { name: 'ความเสี่ยงสูง (Class 3-4)', value: high, color: '#ef4444' },
      { name: 'ความเสี่ยงปานกลาง (Class 2)', value: med, color: '#f59e0b' },
      { name: 'ความเสี่ยงต่ำ (Class 1)', value: low, color: '#10b981' },
    ];
  }, [chemicals]);

  const expiringSoonCount = useMemo(() => {
    const today = new Date();
    const threshold = new Date();
    threshold.setDate(today.getDate() + 60);
    return chemicals.filter(c => {
      if (!c.expire_date) return false;
      const exp = new Date(c.expire_date);
      return exp <= threshold;
    }).length;
  }, [chemicals]);

  const lowStockAllLabsCount = useMemo(() => {
    return chemicals.filter(c => (c.quantity || 0) <= 500).length;
  }, [chemicals]);

  const staffCount = useMemo(() => users.filter(u => u.role === 'staff').length, [users]);
  const studentCount = useMemo(() => users.filter(u => u.role === 'student').length, [users]);
  const pendingReqsAllLabs = useMemo(() => requisitions.filter(r => r.status === 'pending').length, [requisitions]);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#07090e] flex items-center justify-center text-purple-500">
        <Loader2 className="animate-spin" size={36} />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50/50 dark:bg-[#07090e] text-slate-800 dark:text-slate-200 p-4 md:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-7">
        
        {/* Top Executive Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-gradient-to-r from-purple-900/10 via-indigo-900/5 to-slate-900/10 dark:from-purple-950/40 dark:via-indigo-950/20 dark:to-slate-950/30 p-6 md:p-8 rounded-3xl border border-purple-200 dark:border-purple-900/40 shadow-xs relative overflow-hidden">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-purple-100 dark:bg-purple-950/90 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800/80 px-3.5 py-1 rounded-full text-xs font-bold mb-3 shadow-xs">
              <ShieldCheck size={15} className="text-purple-600 dark:text-purple-400" />
              ศูนย์ควบคุมระบบมหาวิทยาลัย (System Owner & University Admin)
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white">
              ศูนย์บัญชาการความปลอดภัยสารเคมีส่วนกลาง
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-xs md:text-sm mt-1 max-w-2xl">
              กำกับดูแลความปลอดภัยห้องปฏิบัติการทั้งหมด, กำหนดนโยบายกลาง, ตรวจสอบของเสียอันตราย, และควบคุมสิทธิ์เจ้าหน้าที่
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 relative z-10">
            <button
              onClick={handleExportDatabase}
              className="bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold px-4 py-2.5 rounded-2xl text-xs transition-all shadow-xs flex items-center gap-2"
              title="ดาวน์โหลดฐานข้อมูลสำรอง (Backup JSON)"
            >
              <Download size={15} /> สำรองข้อมูล (Backup)
            </button>
            <button
              onClick={handleOpenAddLab}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold px-4.5 py-2.5 rounded-2xl text-xs transition-all shadow-md shadow-purple-900/30 flex items-center gap-2 cursor-pointer"
            >
              <Sparkles size={16} /> + สร้างแล็บจากเทมเพลต
            </button>
          </div>
        </div>

        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">องค์กร / ห้องปฏิบัติการ</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{labs.length}</span>
                <span className="text-xs text-slate-500">ห้องแล็บ</span>
              </div>
              <p className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-medium">
                {organizationGroups.length} องค์กร/มหาวิทยาลัย • เปิดใช้ {labs.filter(l => l.is_active).length} แห่ง
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/50 flex items-center justify-center text-purple-600 dark:text-purple-400 shadow-xs">
              <Building size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">สารเคมีในทุกแล็บ</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{chemicals.length}</span>
                <span className="text-xs text-slate-500">รายการ</span>
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                จากแคตตาล็อกกลาง 50+ สาร
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-xs">
              <Sparkles size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">ผู้ใช้งานในระบบทั้งหมด</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">{users.length}</span>
                <span className="text-xs text-slate-500">บัญชี</span>
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                ผู้ดูแลแล็บ {staffCount} • ผู้ใช้แล็บ {studentCount}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center text-amber-600 dark:text-amber-400 shadow-xs">
              <Users size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">เรื่องร้องเรียน / ตั๋วขอช่วย</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {tickets.filter(t => t.status === 'open').length}
                </span>
                <span className="text-xs text-slate-500">รอดำเนินการ</span>
              </div>
              <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 font-medium">
                ตอบแล้ว {tickets.filter(t => t.status === 'resolved').length} เรื่อง
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs">
              <LifeBuoy size={22} />
            </div>
          </div>
        </div>

        {/* Navigation Tabs Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 scrollbar-none">
          <button
            onClick={() => handleTabChange('overview')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <BarChart3 size={15} /> ภาพรวมทุกองค์กร & มหาวิทยาลัย
          </button>
          <button
            onClick={() => handleTabChange('labs')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'labs'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Building size={15} /> องค์กร & ห้องปฏิบัติการ ({labs.length})
          </button>
          <button
            onClick={() => handleTabChange('users')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'users'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Users size={15} /> ผู้ใช้งาน & แต่งตั้งผู้ดูแลแล็บ ({users.length})
          </button>
          <button
            onClick={() => handleTabChange('catalog')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'catalog'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Sparkles size={15} /> แคตตาล็อกกลาง (Master DB)
          </button>
          <button
            onClick={() => handleTabChange('support')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'support'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <LifeBuoy size={15} /> เรื่องร้องเรียน & ตั๋ว ({tickets.filter(t => t.status === 'open').length})
          </button>
        </div>

        {/* ------------------------------------------------------------- */}
        {/* TAB 1: OVERVIEW & EXECUTIVE ANALYTICS                         */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Multi-Organization Directory Summary Strip */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    🏛️ ทำเนียบองค์กรและมหาวิทยาลัยในระบบ ({organizationGroups.length} แห่ง)
                  </h3>
                  <p className="text-xs text-slate-500">
                    คลิกที่ชื่อองค์กรหรือมหาวิทยาลัยเพื่อดูรายละเอียดห้องปฏิบัติการทั้งหมดในสังกัดนั้น
                  </p>
                </div>
                <button
                  onClick={() => handleTabChange('labs')}
                  className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  ดูแยกตามองค์กรทั้งหมด <ArrowRight size={13} />
                </button>
              </div>

              {organizationGroups.length === 0 ? (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                  ยังไม่มีห้องปฏิบัติการในระบบ — ออกบัญชีเจ้าของแล็บ (Staff) เพื่อให้เข้าไปเลือกเทมเพลตสร้างแล็บเอง หรือกด &quot;+ สร้างแล็บจากเทมเพลต&quot; ด้านบนได้เลย
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {organizationGroups.map(group => (
                    <button
                      key={group.orgName}
                      type="button"
                      onClick={() => {
                        setSelectedOrgFilter(group.orgName);
                        handleTabChange('labs');
                      }}
                      className="text-left p-4 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-700 bg-slate-50/70 dark:bg-[#121622] transition-all cursor-pointer space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <strong className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          🏛️ {group.orgName}
                        </strong>
                        <span className="text-[11px] font-mono font-bold bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full shrink-0">
                          {group.labs.length} แล็บ
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {group.labs.slice(0, 4).map(l => (
                          <span
                            key={l.id}
                            className="text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300"
                          >
                            {l.lab_code}
                          </span>
                        ))}
                        {group.labs.length > 4 && (
                          <span className="text-[10px] text-slate-400">+{group.labs.length - 4}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        ผู้ดูแล {group.ownerNames.size} คน • สารเคมีรวม {group.chemCount} รายการ
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Bar Chart: Lab Chemical Distribution */}
              <div className="lg:col-span-7 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      สถิติจำนวนสารเคมีจำแนกตามห้องปฏิบัติการ
                    </h3>
                    <p className="text-xs text-slate-400">เปรียบเทียบปริมาณสต๊อกและสารความเสี่ยงสูง</p>
                  </div>
                  <span className="text-[11px] bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold px-2.5 py-1 rounded-full border border-purple-200 dark:border-purple-800/60">
                    Real-time
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={labDistributionData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="name" stroke="#888888" fontSize={11} />
                      <YAxis stroke="#888888" fontSize={11} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }}
                      />
                      <Bar dataKey="count" name="จำนวนสารทั้งหมด" fill="#9333ea" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="highRisk" name="สารความเสี่ยงสูง" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart: University Risk Level Proportion */}
              <div className="lg:col-span-5 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                    สัดส่วนระดับความเสี่ยงทั้งมหาวิทยาลัย
                  </h3>
                  <p className="text-xs text-slate-400">จำแนกตามมาตรฐานความปลอดภัยสารเคมี GHS/ESPReL</p>
                </div>
                <div className="h-56 w-full my-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={riskPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {riskPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: 'none', color: '#fff', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-center text-[11px] text-slate-400">
                  รวมทั้งหมด {chemicals.length} รายการในทุกห้องแล็บ
                </div>
              </div>
            </div>

            {/* Critical Alerts & Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Critical Compliance Warnings */}
              <div className="bg-white dark:bg-[#0e121b] border border-red-200 dark:border-red-950/60 rounded-3xl p-6 shadow-xs space-y-3">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-bold text-sm">
                  <ShieldAlert size={18} />
                  <span>การแจ้งเตือนความปลอดภัยเร่งด่วน (Safety Alerts)</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-3 bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-900/40 flex items-start justify-between">
                    <div>
                      <p className="font-bold text-red-800 dark:text-red-300">สารเคมีใกล้หมดอายุใน 60 วัน</p>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">พบสารเคมีจำนวน {expiringSoonCount} รายการ ต้องดำเนินการตัดจำหน่ายหรือใช้อย่างปลอดภัย</p>
                    </div>
                    <span className="text-red-600 font-mono font-bold text-sm">{expiringSoonCount}</span>
                  </div>

                  <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/40 flex items-start justify-between">
                    <div>
                      <p className="font-bold text-amber-800 dark:text-amber-300">สารเคมีสต็อกคงเหลือต่ำ (≤ 500 หน่วย)</p>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">พบสารเคมีใกล้หมดในคลังรวม {lowStockAllLabsCount} รายการ ควรแจ้งผู้ดูแลแล็บตรวจสอบ</p>
                    </div>
                    <span className="text-amber-600 font-mono font-bold text-sm">{lowStockAllLabsCount}</span>
                  </div>
                </div>
              </div>

              {/* Real-time Operations Summary */}
              <div className="bg-white dark:bg-[#0e121b] border border-purple-200 dark:border-purple-950/60 rounded-3xl p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 text-purple-700 dark:text-purple-300 font-bold text-sm">
                  <Activity size={18} />
                  <span>สรุปความเคลื่อนไหวการเบิกจ่ายและสิทธิ์ผู้ใช้</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 block text-[11px]">คำขอเบิกรอผู้ดูแลแล็บอนุมัติ:</span>
                    <span className="font-black font-mono text-lg text-amber-600 dark:text-amber-400">{pendingReqsAllLabs} รายการ</span>
                  </div>
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-400 block text-[11px]">ใบเบิกทั้งหมดในระบบ:</span>
                    <span className="font-black font-mono text-lg text-slate-800 dark:text-slate-200">{requisitions.length} รายการ</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => handleTabChange('users')}
                    className="bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                  >
                    จัดการสิทธิ์ผู้ดูแลแล็บ →
                  </button>
                  <Link
                    href="/requisitions"
                    className="bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors"
                  >
                    ดูประวัติการเบิกจ่ายรวม →
                  </Link>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 2: LABS MANAGEMENT (GROUPED BY ORGANIZATION / UNIVERSITY) */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'labs' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  ทำเนียบห้องปฏิบัติการแยกตามองค์กรและมหาวิทยาลัย
                </h2>
                <p className="text-xs text-slate-500">
                  ตรวจสอบว่าแต่ละองค์กรหรือมหาวิทยาลัยมีห้องแล็บใดบ้าง ใครเป็นเจ้าของแล็บ และสร้างแล็บจากเทมเพลตมาตรฐานได้ทันที
                </p>
              </div>
              <button
                onClick={handleOpenAddLab}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <Sparkles size={15} /> + สร้างแล็บจากเทมเพลต
              </button>
            </div>

            {/* Organization Filter Pills & Search */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหาชื่อมหาวิทยาลัย/องค์กร, รหัสแล็บ, ชื่อห้องแล็บ, อาคาร, หรือชื่อเจ้าของแล็บ..."
                  value={labSearchQuery}
                  onChange={e => setLabSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700/80 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                <span className="text-slate-400 font-semibold shrink-0">องค์กร/มหาวิทยาลัย:</span>
                <button
                  type="button"
                  onClick={() => setSelectedOrgFilter('all')}
                  className={`px-3 py-1.5 rounded-full font-bold shrink-0 cursor-pointer transition-colors ${
                    selectedOrgFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  ทั้งหมด ({labs.length})
                </button>
                {organizationGroups.map(g => (
                  <button
                    key={g.orgName}
                    type="button"
                    onClick={() => setSelectedOrgFilter(g.orgName)}
                    className={`px-3 py-1.5 rounded-full font-bold shrink-0 cursor-pointer transition-colors ${
                      selectedOrgFilter === g.orgName
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    🏛️ {g.orgName} ({g.labs.length})
                  </button>
                ))}
              </div>
            </div>

            {filteredOrganizationGroups.length === 0 ? (
              <div className="bg-white dark:bg-[#0e121b] border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-10 text-center space-y-3">
                <Building size={36} className="mx-auto text-purple-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {labs.length === 0 ? 'ยังไม่มีห้องปฏิบัติการในระบบ' : 'ไม่พบห้องปฏิบัติการที่ตรงกับคำค้นหา'}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  คุณสามารถออกรหัสให้เจ้าของแล็บ (Staff) เข้าไปเลือกเทมเพลตสร้างห้องแล็บของตนเอง หรือกดสร้างห้องแล็บจากเทมเพลตมาตรฐานผูกให้ทันทีก็ได้
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {filteredOrganizationGroups.map(group => (
                  <div key={group.orgName} className="space-y-3.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-sm">
                          🏛️
                        </span>
                        <div>
                          <h3 className="text-sm md:text-base font-black text-slate-900 dark:text-white">
                            {group.orgName}
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            มีห้องปฏิบัติการในสังกัด {group.labs.length} แห่ง • สารเคมีในคลังรวม {group.chemCount} รายการ
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {group.labs.map((lab) => {
                        const labChems = chemicals.filter((c: any) => c.lab_id === lab.id);
                        const assignedStaff = users.filter(u => u.role === 'staff' && u.assigned_lab_ids?.includes(lab.id));

                        return (
                          <div 
                            key={lab.id}
                            className={`bg-white dark:bg-[#0e121b] border rounded-2xl p-5 shadow-xs transition-all space-y-4 ${
                              lab.is_active 
                                ? 'border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800' 
                                : 'border-red-200 dark:border-red-950/60 opacity-60'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/80 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800/60">
                                    {lab.lab_code}
                                  </span>
                                  {lab.is_active ? (
                                    <span className="text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 font-bold px-2 py-0.5 rounded-full">เปิดใช้งาน</span>
                                  ) : (
                                    <span className="text-[10px] text-red-600 bg-red-50 dark:bg-red-950/60 font-bold px-2 py-0.5 rounded-full">ปิดชั่วคราว</span>
                                  )}
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-sm mt-1.5">{lab.name_th}</h3>
                                <p className="text-[11px] text-slate-400">{lab.name_en}</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleOpenEditLab(lab)}
                                  className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                  title="แก้ไขห้องแล็บ"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteLab(lab.id, lab.name_th)}
                                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="ลบห้องแล็บ"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                              <p><span className="text-slate-400">สถานที่:</span> {lab.building} ({lab.room_number})</p>
                              <p><span className="text-slate-400">คณะ/สาขา:</span> {lab.department}</p>
                              <p><span className="text-slate-400">รายการสารเคมี:</span> <strong className="text-slate-900 dark:text-white">{labChems.length}</strong> ชนิด</p>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate pr-2">
                                เจ้าของแล็บ: {assignedStaff.length > 0 ? assignedStaff.map(s => s.full_name).join(', ') : 'ยังไม่มีผู้ดูแล'}
                              </span>
                              <button
                                onClick={() => {
                                  hybridDB.setActiveLabId(lab.id);
                                  router.push('/admin');
                                }}
                                className="text-purple-600 dark:text-purple-400 hover:underline font-bold text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                เข้าดูสต๊อก <ArrowRight size={11} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 3: USERS & RBAC MANAGEMENT (Direct Provisioning)          */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">จัดการบัญชีผู้ใช้และออกรหัสเจ้าของห้องปฏิบัติการ</h2>
                <p className="text-xs text-slate-500">ระบบปิดการสมัครสมาชิกสาธารณะ แอดมินสามารถออกบัญชีเจ้าของแล็บ (Staff) หรือผู้ใช้แล็บพร้อมรหัสผ่านชั่วคราวได้ที่นี่</p>
              </div>
              <button
                onClick={handleOpenProvisionModal}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <UserPlus size={15} /> + ออกบัญชีผู้ใช้ / เจ้าของแล็บ
              </button>
            </div>

            {adminIssuedCreds && (
              <div className="bg-purple-50 dark:bg-purple-950/35 border border-purple-300 dark:border-purple-700/70 rounded-2xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-purple-900 dark:text-purple-200 text-sm">🔑 ข้อมูลบัญชีสำหรับส่งมอบให้ผู้ใช้งาน ({adminIssuedCreds.role})</strong>
                  <button onClick={() => setAdminIssuedCreds(null)} className="text-slate-400 hover:text-slate-600">
                    <X size={16} />
                  </button>
                </div>
                <div className="bg-white dark:bg-[#0b0e16] border border-purple-200 dark:border-purple-800/60 rounded-xl p-3 font-mono space-y-1">
                  <p>อีเมลเข้าสู่ระบบ: <strong className="text-purple-700 dark:text-purple-300">{adminIssuedCreds.email}</strong></p>
                  {adminIssuedCreds.tempPassword && (
                    <p>รหัสผ่านชั่วคราว: <strong className="text-amber-600 dark:text-amber-400 text-sm">{adminIssuedCreds.tempPassword}</strong></p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-purple-800 dark:text-purple-300">{adminIssuedCreds.note}</span>
                  {adminIssuedCreds.tempPassword && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `บัญชีเข้าใช้งาน ChemSafe (${adminIssuedCreds.role})\nอีเมล: ${adminIssuedCreds.email}\nรหัสผ่านชั่วคราว: ${adminIssuedCreds.tempPassword}`
                        );
                        alert('คัดลอกข้อมูลบัญชีแล้ว');
                      }}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs cursor-pointer shrink-0"
                    >
                      คัดลอกรหัสส่งให้ผู้ใช้
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">ชื่อ - นามสกุล</th>
                      <th className="p-4">อีเมล / รหัสประจำตัว</th>
                      <th className="p-4">บทบาท (Role)</th>
                      <th className="p-4">ห้องแล็บที่สังกัด / ดูแล</th>
                      <th className="p-4">สถานะบัญชี</th>
                      <th className="p-4 text-right">การจัดการรหัสผ่าน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {users.map((user) => {
                      const isSelf = user.id === currentUser?.id;
                      const assignedLabObjects = labs.filter(l => user.assigned_lab_ids?.includes(l.id));

                      return (
                        <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-slate-900 dark:text-white">{user.full_name}</p>
                              {isSelf && (
                                <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-bold">
                                  บัญชีของคุณ
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              {user.organization ? `🏛️ ${user.organization} • ` : ''}{user.department}
                            </p>
                          </td>
                          <td className="p-4 font-mono text-slate-600 dark:text-slate-400">
                            {user.email}
                            {user.student_staff_id && <p className="text-[10px] text-slate-400">ID: {user.student_staff_id}</p>}
                          </td>
                          <td className="p-4">
                            <select
                              value={user.role}
                              disabled={isSelf}
                              onChange={(e) => handleChangeRole(user, e.target.value as UserRole)}
                              className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-purple-700 dark:text-purple-300 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <option value="superadmin">👑 แอดมินระบบ (Admin)</option>
                              <option value="staff">👩‍🔬 ผู้ดูแลแล็บ (Staff)</option>
                              <option value="student">🧪 ผู้ใช้งานแล็บ (Lab User)</option>
                            </select>
                          </td>
                          <td className="p-4">
                            {user.role === 'superadmin' ? (
                              <span className="text-[11px] text-purple-600 dark:text-purple-400 font-semibold">ควบคุมทุกห้องแล็บ</span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {assignedLabObjects.length > 0 ? (
                                  assignedLabObjects.map(l => (
                                    <span key={l.id} className="text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-md">
                                      {l.lab_code}
                                    </span>
                                  ))
                                  ) : user.role === 'staff' ? (
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">✨ รอเจ้าของแล็บเลือกเทมเพลตสร้างเอง</span>
                                  ) : (
                                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">⚠️ ยังไม่ผูกห้องแล็บ</span>
                                  )}
                                <button
                                  onClick={() => handleOpenAssignStaff(user)}
                                  className="text-purple-600 dark:text-purple-400 hover:underline font-bold text-[11px] ml-1 cursor-pointer"
                                >
                                  แก้ไขแล็บ
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                disabled={isSelf}
                                onClick={() => handleToggleUserStatus(user.id, user.status)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                                  user.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                                    : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800/60'
                                }`}
                              >
                                {user.status === 'active' ? '✓ ปกติ' : '✕ ระงับสิทธิ์'}
                              </button>
                              {user.must_change_password && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">⏳ รอเปลี่ยนรหัส</span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            {!isSelf ? (
                              <button
                                onClick={() => handleAdminResetPassword(user)}
                                className="text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                รีเซ็ตรหัสชั่วคราว
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[10px]">-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 4: MASTER CHEMICAL CATALOG (3NF CENTRAL TEMPLATE DB)      */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'catalog' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">แคตตาล็อกกลางมาตรฐานสารเคมีสากล (Master Catalog)</h2>
                <p className="text-xs text-slate-500">ฐานข้อมูลมาตรฐาน 50+ สารเคมีสำหรับให้ทุกแล็บดึงไปใช้งานโดยไม่ต้องคีย์ข้อมูลซ้ำ</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="ค้นหาชื่อสาร, CAS Number, สูตรเคมี..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 w-64"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {BIG_CHEMICAL_CATALOG
                .filter(c => {
                  if (!searchQuery) return true;
                  const q = searchQuery.toLowerCase();
                  return c.name_th.toLowerCase().includes(q) || 
                         c.name_en.toLowerCase().includes(q) || 
                         c.formula.toLowerCase().includes(q) || 
                         c.cas_number.includes(q);
                })
                .map((chem, idx) => (
                  <div key={idx} className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4.5 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/50 font-bold">
                          CAS: {chem.cas_number}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs mt-1.5">{chem.name_th}</h4>
                        <p className="text-[11px] text-slate-400 font-mono">{chem.name_en}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        chem.risk_level === 'ความเสี่ยงสูง'
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                          : chem.risk_level === 'ความเสี่ยงปานกลาง'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                      }`}>
                        {chem.risk_level}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/80 text-[11px] space-y-1">
                      <p><span className="text-slate-400">สูตรเคมี:</span> <strong className="font-mono text-slate-800 dark:text-slate-200">{chem.formula}</strong></p>
                      <p><span className="text-slate-400">มวลโมเลกุล:</span> {chem.molecular_weight}</p>
                      <p><span className="text-slate-400">กลุ่มปฏิกิริยา:</span> {chem.reactive_group}</p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-slate-400">GHS: {chem.ghs_pictograms?.join(', ') || 'ปลอดภัย'}</span>
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">✓ Template พร้อมใช้</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* TAB 5: SUPPORT TICKETS & HELPDESK                             */}
        {/* ------------------------------------------------------------- */}
        {activeTab === 'support' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">ศูนย์ช่วยเหลือและข้อร้องเรียน (Support Tickets)</h2>
              <p className="text-xs text-slate-500">ตอบรับคำร้องขอสารเคมีพิเศษ, แจ้งซ่อมตู้ดูดควัน (Fume Hood), และประสานงานฝ่ายอาคาร</p>
            </div>

            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400">{t.ticket_no}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.status === 'open' 
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400' 
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        }`}>
                          {t.status === 'open' ? 'รอดำเนินการ' : '✓ ตอบเรียบร้อย'}
                        </span>
                      </div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-sm mt-1">{t.subject}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">จาก: {t.user_name} ({t.user_email}) • {t.lab_name}</p>
                    </div>

                    {t.status === 'open' && (
                      <button
                        onClick={() => {
                          setSelectedTicket(t);
                          setTicketResponseText('');
                        }}
                        className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <MessageSquare size={14} /> ตอบกลับตั๋วนี้
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                    {t.message}
                  </p>

                  {t.admin_response && (
                    <div className="bg-purple-50 dark:bg-purple-950/30 p-3 rounded-xl border border-purple-200 dark:border-purple-900/40 text-xs space-y-1">
                      <p className="font-bold text-purple-900 dark:text-purple-200">ข้อความตอบกลับจากผู้ดูแลระบบ ({t.responded_by}):</p>
                      <p className="text-purple-800 dark:text-purple-300">{t.admin_response}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL: CREATE / EDIT LAB VIA TEMPLATE WIZARD                  */}
      {/* ------------------------------------------------------------- */}
      <LabTemplateWizardModal
        isOpen={isLabModalOpen}
        mode={isEditingLab ? 'edit' : 'create'}
        editingLab={isEditingLab ? editingLabTarget : null}
        allowSelectOwner={true}
        staffUsers={users.filter(u => u.role === 'staff')}
        existingLabs={labs}
        onClose={() => setIsLabModalOpen(false)}
        onCompleted={async (savedLab, seededCount) => {
          setIsLabModalOpen(false);
          await loadAllData();
          if (!isEditingLab && seededCount > 0) {
            alert(`สร้างห้องแล็บ ${savedLab.name_th} (${savedLab.lab_code}) พร้อมชุดสารตั้งต้น ${seededCount} ชนิด (ยอดเริ่มต้น 0) เรียบร้อยแล้ว!`);
          }
        }}
      />

      {/* ------------------------------------------------------------- */}
      {/* MODAL: ASSIGN STAFF TO LABS                                   */}
      {/* ------------------------------------------------------------- */}
      {isAssignModalOpen && selectedStaffUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">กำหนดห้องแล็บที่ดูแล</h3>
                <p className="text-xs text-purple-600 dark:text-purple-400">{selectedStaffUser.full_name}</p>
              </div>
              <button onClick={() => setIsAssignModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {labs.map((l) => (
                <label
                  key={l.id}
                  className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                    selectedLabIds.includes(l.id)
                      ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800 font-bold text-purple-900 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p>{l.lab_code} - {l.name_th}</p>
                    <p className="text-[10px] text-slate-400">{l.room_number}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedLabIds.includes(l.id)}
                    onChange={() => toggleLabSelection(l.id)}
                    className="accent-purple-600 w-4 h-4"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                onClick={() => setIsAssignModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-slate-600 dark:text-slate-400"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSaveAssignStaff}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl text-xs"
              >
                บันทึกการมอบหมาย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: ADMIN PROVISION NEW STAFF / LAB USER                   */}
      {/* ------------------------------------------------------------- */}
      {isProvisionModalOpen && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <UserPlus size={16} className="text-purple-500" /> ออกบัญชีผู้ใช้ / เจ้าของห้องแล็บใหม่
              </h3>
              <button onClick={() => setIsProvisionModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            {provError && (
              <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 p-3 rounded-xl text-red-600 dark:text-red-300">
                {provError}
              </div>
            )}

            <form onSubmit={handleAdminProvisionSubmit} className="space-y-3.5">
              <div>
                <label className="font-bold block mb-1">บทบาทบัญชีที่ต้องการออก *</label>
                <select
                  value={provRole}
                  onChange={e => setProvRole(e.target.value as 'staff' | 'student')}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2.5 font-bold"
                >
                  <option value="staff">👩‍🔬 เจ้าของห้อง / ผู้ดูแลแล็บ (Staff)</option>
                  <option value="student">🧪 ผู้ใช้งานห้องแล็บ (Lab User)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">อีเมลเข้าใช้งาน *</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@rsu.ac.th"
                    value={provEmail}
                    onChange={e => setProvEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>

                <div>
                  <label className="font-bold block mb-1">องค์กร / มหาวิทยาลัย</label>
                  <input
                    type="text"
                    placeholder="เช่น มหาวิทยาลัยรังสิต (RSU)"
                    value={provOrg}
                    onChange={e => setProvOrg(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">ชื่อเรียกเบื้องต้น (ผู้ใช้แก้ไขเองเมื่อล็อกอินครั้งแรก)</label>
                <input
                  type="text"
                  placeholder="เช่น อ.ดร. สมศรี ดูแลแล็บเคมี"
                  value={provName}
                  onChange={e => setProvName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">รหัสผ่านชั่วคราว *</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={provTempPass}
                    onChange={e => setProvTempPass(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 font-mono font-bold text-amber-600 dark:text-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setProvTempPass(generateTempPassword(8))}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RefreshCw size={13} /> สุ่ม
                  </button>
                </div>
              </div>

              {provRole === 'staff' ? (
                <div className="space-y-2.5 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/80 dark:border-purple-900/50 rounded-2xl p-3.5">
                  <label className="font-bold block text-purple-900 dark:text-purple-200">
                    รูปแบบการตั้งค่าห้องปฏิบัติการให้เจ้าของแล็บ
                  </label>

                  <label className="flex items-start gap-2 p-2 rounded-xl bg-white dark:bg-[#111520] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name="provLabSetupMode"
                      checked={provLabSetupMode === 'self_service'}
                      onChange={() => setProvLabSetupMode('self_service')}
                      className="mt-0.5 accent-purple-600"
                    />
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        ✨ ให้เจ้าของแล็บล็อกอินไปเลือกเทมเพลตสร้างแล็บเอง (แนะนำ)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        แอดมินออกแค่รหัสผ่าน เจ้าของแล็บเข้าไปเลือกประเภทแล็บและแก้ไขข้อมูลเองได้ทั้งหมด
                      </p>
                    </div>
                  </label>

                  <label className="flex items-start gap-2 p-2 rounded-xl bg-white dark:bg-[#111520] border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <input
                      type="radio"
                      name="provLabSetupMode"
                      checked={provLabSetupMode === 'from_template'}
                      onChange={() => setProvLabSetupMode('from_template')}
                      className="mt-0.5 accent-purple-600"
                    />
                    <div className="flex-1 space-y-2">
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          🚀 เสกห้องแล็บใหม่จากเทมเพลตผูกให้ทันที
                        </p>
                        <p className="text-[11px] text-slate-500">
                          สร้างห้องแล็บพร้อมชุดสารเคมีตั้งต้น (ยอด 0) ผูกให้บัญชีนี้พร้อมใช้งานทันที
                        </p>
                      </div>
                      {provLabSetupMode === 'from_template' && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                          <select
                            value={provTemplateId}
                            onChange={e => setProvTemplateId(e.target.value)}
                            className="sm:col-span-2 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 font-semibold"
                          >
                            {LAB_TEMPLATES.map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name_th || 'ห้องแล็บเปล่า'} ({getTemplateChemicals(t.id).length} สาร)
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="เลขห้อง เช่น SC-101"
                            value={provNewLabRoom}
                            onChange={e => setProvNewLabRoom(e.target.value)}
                            className="bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5"
                          />
                        </div>
                      )}
                    </div>
                  </label>

                  {labs.length > 0 && (
                    <label className="flex items-start gap-2 p-2 rounded-xl bg-white dark:bg-[#111520] border border-slate-200 dark:border-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="provLabSetupMode"
                        checked={provLabSetupMode === 'existing'}
                        onChange={() => setProvLabSetupMode('existing')}
                        className="mt-0.5 accent-purple-600"
                      />
                      <div className="flex-1 space-y-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          🏢 ผูกกับห้องปฏิบัติการที่มีอยู่แล้วในระบบ ({provLabIds.length} ห้อง)
                        </p>
                        {provLabSetupMode === 'existing' && (
                          <div className="space-y-1 max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2">
                            {labs.map(l => (
                              <label key={l.id} className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer">
                                <span>
                                  {l.organization ? `[${l.organization}] ` : ''}{l.lab_code} - {l.name_th}
                                </span>
                                <input
                                  type="checkbox"
                                  checked={provLabIds.includes(l.id)}
                                  onChange={() => toggleProvLab(l.id)}
                                  className="accent-purple-600 w-4 h-4"
                                />
                              </label>
                            ))}
                          </div>
                        )}
                      </div>
                    </label>
                  )}
                </div>
              ) : (
                labs.length > 0 && (
                  <div>
                    <label className="font-bold block mb-1">ผูกสิทธิ์ห้องปฏิบัติการ ({provLabIds.length} ห้อง) *</label>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2">
                      {labs.map(l => (
                        <label key={l.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer">
                          <span>
                            {l.organization ? `[${l.organization}] ` : ''}{l.lab_code} - {l.name_th}
                          </span>
                          <input
                            type="checkbox"
                            checked={provLabIds.includes(l.id)}
                            onChange={() => toggleProvLab(l.id)}
                            className="accent-purple-600 w-4 h-4"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                )
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsProvisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isProvisioning}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isProvisioning ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  ยืนยันออกบัญชี
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: TICKET RESPONSE                                        */}
      {/* ------------------------------------------------------------- */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">ตอบกลับคำร้องขอความช่วยเหลือ</h3>
                <p className="text-xs text-slate-400">{selectedTicket.ticket_no}: {selectedTicket.subject}</p>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRespondTicket} className="space-y-3.5 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">ข้อความจากผู้ร้องขอ ({selectedTicket.user_name}):</p>
                <p className="text-slate-600 dark:text-slate-400">{selectedTicket.message}</p>
              </div>

              <div>
                <label className="font-bold block mb-1">ข้อความตอบกลับจากผู้ดูแลระบบ *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="เช่น รับเรื่องแล้ว ประสานงานทีมวิศวกรรมอาคารเข้าตรวจเช็คระบบลมในวันพรุ่งนี้..."
                  value={ticketResponseText}
                  onChange={(e) => setTicketResponseText(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSavingResponse}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5"
                >
                  {isSavingResponse ? <Loader2 className="animate-spin" size={14} /> : <Send size={14} />} ส่งคำตอบกลับ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </main>
  );
}
