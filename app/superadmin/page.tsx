"use client";

import { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { hybridDB } from '@/lib/supabase';
import {
  Laboratory,
  UserAccount,
  UserStatus,
  SupportTicket,
  SystemActivityLog,
  SystemActivityCategory,
  generateTempPassword,
  LAB_TEMPLATES,
  getTemplateChemicals,
} from '@/lib/multi-lab-engine';
import { getPublicReferenceChemicals } from '@/lib/supabase';
import LabTemplateWizardModal from '@/components/LabTemplateWizardModal';
import {
  ShieldCheck,
  Users,
  Building,
  Edit,
  Trash2,
  X,
  Loader2,
  ArrowRight,
  UserPlus,
  LifeBuoy,
  Send,
  BarChart3,
  Sparkles,
  Download,
  FileText,
  Search,
  RefreshCw,
  Activity,
  Lock,
  Power,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

type SuperadminTab = 'overview' | 'labs' | 'users' | 'catalog' | 'logs' | 'support';

export default function SuperadminPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeTab, setActiveTab] = useState<SuperadminTab>('overview');

  const [labs, setLabs] = useState<Laboratory[]>([]);
  const [backofficeUsers, setBackofficeUsers] = useState<UserAccount[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [systemLogs, setSystemLogs] = useState<SystemActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedOrgFilter, setSelectedOrgFilter] = useState('all');
  const [labSearchQuery, setLabSearchQuery] = useState('');
  const [logCategoryFilter, setLogCategoryFilter] = useState<'all' | SystemActivityCategory>('all');
  const [logSearchQuery, setLogSearchQuery] = useState('');

  // Lab Create/Edit Wizard Modal
  const [isLabModalOpen, setIsLabModalOpen] = useState(false);
  const [isEditingLab, setIsEditingLab] = useState(false);
  const [editingLabTarget, setEditingLabTarget] = useState<Laboratory | null>(null);

  // Assign Staff to Labs Modal
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedStaffUser, setSelectedStaffUser] = useState<UserAccount | null>(null);
  const [selectedLabIds, setSelectedLabIds] = useState<string[]>([]);

  // Provision Lab Owner (Staff ONLY — Superadmin never touches private end-users)
  const [isProvisionModalOpen, setIsProvisionModalOpen] = useState(false);
  const [provEmail, setProvEmail] = useState('');
  const [provName, setProvName] = useState('');
  const [provOrg, setProvOrg] = useState('');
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

  // Ticket Response Modal
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketResponseText, setTicketResponseText] = useState('');
  const [isSavingResponse, setIsSavingResponse] = useState(false);

  const referenceCatalog = useMemo(() => getPublicReferenceChemicals(), []);

  useEffect(() => {
    if (
      tabParam &&
      ['overview', 'labs', 'users', 'catalog', 'logs', 'support'].includes(tabParam)
    ) {
      setActiveTab(tabParam as SuperadminTab);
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
          loadBackofficeData();
        } else {
          router.push('/');
        }
      } catch {
        router.push('/login');
      }
    } else {
      router.push('/login');
    }
  }, []);

  // Strictly loads Back-Office metadata ONLY (NEVER queries private lab stock, requisitions, or student lab users)
  const loadBackofficeData = async () => {
    setIsLoading(true);
    const [labsData, usersData, ticketsData, logsData] = await Promise.all([
      hybridDB.getLabs(),
      hybridDB.getUsers(),
      hybridDB.getTickets(),
      hybridDB.getSystemLogs(),
    ]);
    setLabs(labsData);
    setBackofficeUsers(usersData.filter(u => u.role === 'superadmin' || u.role === 'staff'));
    setTickets(ticketsData);
    setSystemLogs(logsData);
    setIsLoading(false);
  };

  const handleTabChange = (tab: SuperadminTab) => {
    setActiveTab(tab);
    router.push(`/superadmin?tab=${tab}`);
  };

  const staffUsers = useMemo(
    () => backofficeUsers.filter(u => u.role === 'staff'),
    [backofficeUsers]
  );

  // Group labs by Organization / University (Zero private chemical stock counts)
  const organizationGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        orgName: string;
        labs: Laboratory[];
        activeCount: number;
        ownerNames: Set<string>;
      }
    >();

    for (const lab of labs) {
      const orgName = (lab.organization || '').trim() || 'ไม่ระบุองค์กร / มหาวิทยาลัย';
      if (!map.has(orgName)) {
        map.set(orgName, {
          orgName,
          labs: [],
          activeCount: 0,
          ownerNames: new Set(),
        });
      }
      const group = map.get(orgName)!;
      group.labs.push(lab);
      if (lab.is_active) group.activeCount += 1;
      staffUsers
        .filter(s => s.assigned_lab_ids?.includes(lab.id))
        .forEach(s => group.ownerNames.add(s.full_name));
    }

    return Array.from(map.values());
  }, [labs, staffUsers]);

  const filteredOrganizationGroups = useMemo(() => {
    const q = labSearchQuery.trim().toLowerCase();
    return organizationGroups
      .filter(g => selectedOrgFilter === 'all' || g.orgName === selectedOrgFilter)
      .map(g => {
        if (!q) return g;
        const matchedLabs = g.labs.filter(lab => {
          const owners = staffUsers
            .filter(u => u.assigned_lab_ids?.includes(lab.id))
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
  }, [organizationGroups, selectedOrgFilter, labSearchQuery, staffUsers]);

  const orgChartData = useMemo(() => {
    return organizationGroups.map(g => ({
      name: g.orgName.length > 22 ? `${g.orgName.slice(0, 22)}…` : g.orgName,
      labsCount: g.labs.length,
      ownersCount: g.ownerNames.size,
    }));
  }, [organizationGroups]);

  const filteredLogs = useMemo(() => {
    const q = logSearchQuery.trim().toLowerCase();
    return systemLogs.filter(log => {
      if (logCategoryFilter !== 'all' && log.category !== logCategoryFilter) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.target_label.toLowerCase().includes(q) ||
        log.actor_email.toLowerCase().includes(q) ||
        (log.organization || '').toLowerCase().includes(q)
      );
    });
  }, [systemLogs, logCategoryFilter, logSearchQuery]);

  // Handlers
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

  const handleToggleLabActive = async (lab: Laboratory) => {
    const nextState = !lab.is_active;
    await hybridDB.updateLab(lab.id, { is_active: nextState });
    await hybridDB.logSystemActivity({
      category: 'LAB_MANAGEMENT',
      action: nextState ? 'เปิดใช้งานห้องปฏิบัติการ' : 'ระงับการใช้งานห้องปฏิบัติการชั่วคราว',
      organization: lab.organization,
      target_label: `${lab.lab_code} - ${lab.name_th}`,
    });
    await loadBackofficeData();
  };

  const handleDeleteLab = async (lab: Laboratory) => {
    if (confirm(`ยืนยันการลบห้องปฏิบัติการ "${lab.lab_code} - ${lab.name_th}" ออกจากระบบหลังบ้านใช่หรือไม่?`)) {
      await hybridDB.deleteLab(lab.id);
      await hybridDB.logSystemActivity({
        category: 'LAB_MANAGEMENT',
        action: 'ลบโครงสร้างห้องปฏิบัติการออกจากระบบ',
        organization: lab.organization,
        target_label: `${lab.lab_code} - ${lab.name_th}`,
      });
      await loadBackofficeData();
    }
  };

  const handleOpenAssignStaff = (user: UserAccount) => {
    setSelectedStaffUser(user);
    setSelectedLabIds(user.assigned_lab_ids || []);
    setIsAssignModalOpen(true);
  };

  const toggleLabSelection = (labId: string) => {
    setSelectedLabIds(prev =>
      prev.includes(labId) ? prev.filter(id => id !== labId) : [...prev, labId]
    );
  };

  const handleSaveAssignStaff = async () => {
    if (!selectedStaffUser) return;
    await hybridDB.updateUserRole(selectedStaffUser.id, 'staff', selectedLabIds);
    await hybridDB.logSystemActivity({
      category: 'OWNER_PROVISION',
      action: `ปรับปรุงสิทธิ์ห้องแล็บที่ดูแล (${selectedLabIds.length} ห้อง)`,
      organization: selectedStaffUser.organization,
      target_label: `${selectedStaffUser.full_name} (${selectedStaffUser.email})`,
    });
    setIsAssignModalOpen(false);
    await loadBackofficeData();
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: UserStatus) => {
    const nextStatus: UserStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await hybridDB.updateUserStatus(userId, nextStatus);
    await loadBackofficeData();
  };

  const handleOpenProvisionModal = () => {
    setProvEmail('');
    setProvName('');
    setProvOrg('');
    setProvLabSetupMode('self_service');
    setProvTemplateId('tpl-organic');
    setProvNewLabRoom('SC-101');
    setProvLabIds(labs[0] ? [labs[0].id] : []);
    setProvTempPass(generateTempPassword(10));
    setProvError(null);
    setIsProvisionModalOpen(true);
  };

  const toggleProvLab = (labId: string) => {
    setProvLabIds(prev =>
      prev.includes(labId) ? prev.filter(id => id !== labId) : [...prev, labId]
    );
  };

  const handleAdminProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProvError(null);
    if (provTempPass.trim().length < 8) {
      setProvError('รหัสผ่านชั่วคราวต้องมีอย่างน้อย 8 ตัวอักษร');
      return;
    }
    if (provLabSetupMode === 'from_template' && !provOrg.trim()) {
      setProvError('กรุณาระบุชื่อองค์กร / มหาวิทยาลัย สำหรับสร้างห้องแล็บจากเทมเพลต');
      return;
    }

    setIsProvisioning(true);
    try {
      let targetLabIds: string[] = [];
      let autoCreatedNote = '';

      if (provLabSetupMode === 'existing') {
        targetLabIds = provLabIds;
      } else if (provLabSetupMode === 'from_template') {
        const tpl = LAB_TEMPLATES.find(t => t.id === provTemplateId) || LAB_TEMPLATES[0];
        const sameCount = labs.filter(l =>
          l.lab_code?.toUpperCase().startsWith(tpl.code_prefix)
        ).length;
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
        autoCreatedNote = ` (สร้างโครงสร้างห้องแล็บ ${createdRes.lab.lab_code} ผูกให้เรียบร้อยแล้ว)`;
      }

      const res = await hybridDB.provisionLabUser({
        email: provEmail,
        full_name: provName,
        role: 'staff',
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
          role: 'เจ้าของห้อง / ผู้ดูแลแล็บ (Staff)',
          tempPassword: res.alreadyExisted ? undefined : provTempPass.trim(),
          note: res.alreadyExisted
            ? res.message || 'อัปเดตสิทธิ์ให้บัญชีเจ้าของแล็บเดิมแล้ว'
            : provLabSetupMode === 'self_service'
            ? 'เมื่อเจ้าของแล็บล็อกอินและตั้งรหัสส่วนตัวเสร็จ จะสามารถเลือกเทมเพลตสร้างและดูแลห้องแล็บของตนเองได้ทันที'
            : `บังคับตั้งรหัสผ่านใหม่เมื่อล็อกอินครั้งแรก${autoCreatedNote}`,
        });
        await loadBackofficeData();
      }
    } catch (err: any) {
      setProvError(err.message || 'เกิดข้อผิดพลาด');
    } finally {
      setIsProvisioning(false);
    }
  };

  const handleAdminResetPassword = async (user: UserAccount) => {
    const fresh = generateTempPassword(10);
    if (
      !confirm(
        `ต้องการออกรหัสผ่านชั่วคราวชุดใหม่ให้เจ้าของห้องแล็บ "${user.full_name}" (${user.email}) ใช่หรือไม่?`
      )
    )
      return;
    await hybridDB.resetUserTempPassword(user.id, fresh);
    setAdminIssuedCreds({
      email: user.email,
      role: 'เจ้าของห้อง / ผู้ดูแลแล็บ (Staff)',
      tempPassword: fresh,
      note: `รีเซ็ตรหัสผ่านชั่วคราวให้ ${user.full_name} เรียบร้อยแล้ว`,
    });
    await loadBackofficeData();
  };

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
      await hybridDB.logSystemActivity({
        category: 'SUPPORT_TICKET',
        action: `ตอบกลับและปิดคำร้อง ${selectedTicket.ticket_no}`,
        target_label: selectedTicket.subject,
      });
      setSelectedTicket(null);
      setTicketResponseText('');
      await loadBackofficeData();
    } finally {
      setIsSavingResponse(false);
    }
  };

  const handleExportLogsCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = ['วันเวลา', 'หมวดหมู่', 'กิจกรรมระบบ', 'องค์กร/มหาวิทยาลัย', 'เป้าหมาย', 'ผู้ดำเนินการ'];
    const rows = filteredLogs.map(l => [
      `"${new Date(l.created_at).toLocaleString('th-TH')}"`,
      `"${l.category}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${(l.organization || '-').replace(/"/g, '""')}"`,
      `"${l.target_label.replace(/"/g, '""')}"`,
      `"${l.actor_email}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chemsafe-system-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getLogCategoryBadge = (cat: SystemActivityCategory) => {
    switch (cat) {
      case 'LAB_MANAGEMENT':
        return (
          <span className="bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
            🏢 โครงสร้างแล็บ
          </span>
        );
      case 'OWNER_PROVISION':
        return (
          <span className="bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
            👩‍🔬 เจ้าของแล็บ
          </span>
        );
      case 'SECURITY_AUTH':
        return (
          <span className="bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
            🔑 ความปลอดภัยรหัสผ่าน
          </span>
        );
      case 'ACCOUNT_STATUS':
        return (
          <span className="bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
            🛡️ สถานะสิทธิ์
          </span>
        );
      default:
        return (
          <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 px-2 py-0.5 rounded-md text-[10px] font-bold">
            💬 คำร้องระบบ
          </span>
        );
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center text-purple-500">
        <Loader2 className="animate-spin" size={34} />
      </div>
    );
  }

  const openTicketCount = tickets.filter(t => t.status === 'open').length;
  const resetReqStaffCount = staffUsers.filter(s => Boolean(s.reset_requested_at)).length;

  return (
    <main className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] p-4 md:p-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Back-Office Privacy Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-800 px-3 py-1 rounded-full text-[11px] font-bold">
              <Lock size={13} /> ระบบผู้ดูแลส่วนกลางหลังบ้าน (Platform Back-Office • Tenant Data Isolated)
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">
              ศูนย์กำกับดูแลระบบหลังบ้าน ChemSafe
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              ดูแลโครงสร้างองค์กร/มหาวิทยาลัย, บัญชีเจ้าของห้องแล็บ (Staff), แคตตาล็อกมาตรฐานกลาง และกิจกรรมระบบ (ไม่เข้าถึงสต็อกหรือข้อมูลผู้ใช้ย่อยภายในแล็บ)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handleOpenProvisionModal}
              className="bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 font-bold px-4 py-2.5 rounded-2xl text-xs flex items-center gap-2 cursor-pointer"
            >
              <UserPlus size={15} /> + ออกบัญชีเจ้าของแล็บ
            </button>
            <button
              onClick={handleOpenAddLab}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold px-4.5 py-2.5 rounded-2xl text-xs shadow-md shadow-purple-900/25 flex items-center gap-2 cursor-pointer"
            >
              <Sparkles size={16} /> + สร้างแล็บจากเทมเพลต
            </button>
          </div>
        </div>

        {/* 4 Back-Office KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">องค์กร &amp; ห้องปฏิบัติการ</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {organizationGroups.length}
                </span>
                <span className="text-xs text-slate-500">องค์กร</span>
              </div>
              <p className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 font-medium">
                รวม {labs.length} ห้องแล็บ (เปิดใช้ {labs.filter(l => l.is_active).length})
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800/50 flex items-center justify-center text-purple-600 dark:text-purple-400">
              <Building size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">บัญชีเจ้าของห้องแล็บ (Staff)</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {staffUsers.length}
                </span>
                <span className="text-xs text-slate-500">บัญชี</span>
              </div>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                {resetReqStaffCount > 0
                  ? `🔑 ขอรีเซ็ตรหัส ${resetReqStaffCount} บัญชี`
                  : `ใช้งานปกติ ${staffUsers.filter(s => s.status === 'active').length} บัญชี`}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Users size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">แคตตาล็อก &amp; เทมเพลตกลาง</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {referenceCatalog.length}
                </span>
                <span className="text-xs text-slate-500">สารมาตรฐาน</span>
              </div>
              <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                พร้อมเทมเพลตแล็บ {LAB_TEMPLATES.length} รูปแบบ
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Sparkles size={22} />
            </div>
          </div>

          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">ตั๋วแจ้งปัญหา &amp; คำขอระบบ</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {openTicketCount}
                </span>
                <span className="text-xs text-slate-500">รอดำเนินการ</span>
              </div>
              <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 font-medium">
                ดำเนินการแล้ว {tickets.filter(t => t.status === 'resolved').length} เรื่อง
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800/50 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <LifeBuoy size={22} />
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 scrollbar-none">
          {[
            { id: 'overview' as const, label: 'ภาพรวมระบบ & องค์กร', icon: <BarChart3 size={15} /> },
            { id: 'labs' as const, label: `องค์กร & ห้องปฏิบัติการ (${labs.length})`, icon: <Building size={15} /> },
            {
              id: 'users' as const,
              label: `บัญชีเจ้าของแล็บ (${staffUsers.length})`,
              icon: <Users size={15} />,
              badge: resetReqStaffCount > 0 ? resetReqStaffCount : undefined,
            },
            { id: 'catalog' as const, label: 'แคตตาล็อกกลาง (Master DB)', icon: <Sparkles size={15} /> },
            { id: 'logs' as const, label: `บันทึกกิจกรรมระบบ (${systemLogs.length})`, icon: <FileText size={15} /> },
            {
              id: 'support' as const,
              label: 'เรื่องร้องเรียน & ตั๋วระบบ',
              icon: <LifeBuoy size={15} />,
              badge: openTicketCount > 0 ? openTicketCount : undefined,
            },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                activeTab === t.id
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/25'
                  : 'bg-white dark:bg-[#0e121b] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge && (
                <span className="bg-red-500 text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* ============================================================= */}
        {/* TAB 1: BACK-OFFICE OVERVIEW                                   */}
        {/* ============================================================= */}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Organization Directory Cards */}
            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    🏛️ ทำเนียบองค์กรและมหาวิทยาลัยในระบบ ({organizationGroups.length} แห่ง)
                  </h3>
                  <p className="text-xs text-slate-500">
                    คลิกที่ชื่อองค์กรหรือมหาวิทยาลัยเพื่อดูโครงสร้างห้องปฏิบัติการและผู้รับผิดชอบ
                  </p>
                </div>
                <button
                  onClick={() => handleTabChange('labs')}
                  className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  จัดการโครงสร้างแล็บทั้งหมด <ArrowRight size={13} />
                </button>
              </div>

              {organizationGroups.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 text-center">
                  ยังไม่มีองค์กรหรือห้องปฏิบัติการในระบบ — สามารถออกบัญชีเจ้าของแล็บ (Staff) ให้เข้าไปเลือกเทมเพลตสร้างแล็บเองได้เลย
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
                        เปิดใช้งาน {group.activeCount}/{group.labs.length} ห้อง • เจ้าของแล็บ {group.ownerNames.size} คน
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Chart + Recent System Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs">
                <div className="mb-4">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    จำนวนห้องปฏิบัติการและเจ้าของแล็บ จำแนกตามองค์กร/มหาวิทยาลัย
                  </h3>
                  <p className="text-xs text-slate-400">ข้อมูลโครงสร้างระดับแพลตฟอร์ม (ไม่แสดงสต็อกสารเคมีภายในแล็บ)</p>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={orgChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="name" stroke="#888888" fontSize={11} />
                      <YAxis allowDecimals={false} stroke="#888888" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderRadius: '12px',
                          border: 'none',
                          color: '#fff',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="labsCount" name="จำนวนห้องแล็บ" fill="#9333ea" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="ownersCount" name="จำนวนเจ้าของแล็บ" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Activity size={16} className="text-purple-500" /> กิจกรรมระบบล่าสุด
                    </h3>
                    <p className="text-xs text-slate-400">เหตุการณ์ระดับหลังบ้าน (System Activity)</p>
                  </div>
                  <button
                    onClick={() => handleTabChange('logs')}
                    className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
                  >
                    ดูทั้งหมด →
                  </button>
                </div>

                <div className="space-y-2.5 flex-1">
                  {systemLogs.length === 0 ? (
                    <p className="text-xs text-slate-400 py-8 text-center">ยังไม่มีบันทึกกิจกรรมระบบ</p>
                  ) : (
                    systemLogs.slice(0, 5).map(log => (
                      <div
                        key={log.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {getLogCategoryBadge(log.category)}
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(log.created_at).toLocaleDateString('th-TH')}
                          </span>
                        </div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">{log.action}</p>
                        <p className="text-[11px] text-slate-500 truncate">{log.target_label}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 2: ORGANIZATIONS & LABS STRUCTURE (NO STOCK PEEKING)      */}
        {/* ============================================================= */}
        {activeTab === 'labs' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  ทำเนียบห้องปฏิบัติการแยกตามองค์กรและมหาวิทยาลัย
                </h2>
                <p className="text-xs text-slate-500">
                  จัดการข้อมูลสังกัด อาคาร สถานะเปิด-ปิด และเจ้าของห้องแล็บ (ไม่แสดงยอดสต็อกสารเคมีภายในแล็บ)
                </p>
              </div>
              <button
                onClick={handleOpenAddLab}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <Sparkles size={15} /> + สร้างแล็บจากเทมเพลต
              </button>
            </div>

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
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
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
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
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
                  ไม่พบห้องปฏิบัติการในระบบ
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  ออกรหัสให้เจ้าของแล็บ (Staff) เข้าไปเลือกเทมเพลตสร้างห้องแล็บของตนเอง หรือกดสร้างห้องแล็บจากเทมเพลตมาตรฐานผูกให้ทันที
                </p>
              </div>
            ) : (
              <div className="space-y-8">
                {filteredOrganizationGroups.map(group => (
                  <div key={group.orgName} className="space-y-3.5">
                    <div className="flex items-center gap-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
                      <span className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 flex items-center justify-center font-bold text-sm">
                        🏛️
                      </span>
                      <div>
                        <h3 className="text-sm md:text-base font-black text-slate-900 dark:text-white">
                          {group.orgName}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          ห้องปฏิบัติการในสังกัด {group.labs.length} แห่ง • เจ้าของแล็บดูแล {group.ownerNames.size} คน
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {group.labs.map(lab => {
                        const assignedStaff = staffUsers.filter(u =>
                          u.assigned_lab_ids?.includes(lab.id)
                        );

                        return (
                          <div
                            key={lab.id}
                            className={`bg-white dark:bg-[#0e121b] border rounded-2xl p-5 shadow-xs transition-all space-y-4 ${
                              lab.is_active
                                ? 'border-slate-200 dark:border-slate-800 hover:border-purple-300 dark:hover:border-purple-800'
                                : 'border-red-200 dark:border-red-950/60 opacity-65'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/80 px-2 py-0.5 rounded-md border border-purple-200 dark:border-purple-800/60">
                                    {lab.lab_code}
                                  </span>
                                  {lab.is_active ? (
                                    <span className="text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 font-bold px-2 py-0.5 rounded-full">
                                      เปิดใช้งาน
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-red-600 bg-red-50 dark:bg-red-950/60 font-bold px-2 py-0.5 rounded-full">
                                      ปิดชั่วคราว
                                    </span>
                                  )}
                                </div>
                                <h3 className="font-bold text-slate-900 dark:text-white text-sm mt-1.5">
                                  {lab.name_th}
                                </h3>
                                <p className="text-[11px] text-slate-400">{lab.name_en}</p>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleToggleLabActive(lab)}
                                  className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                                  title={lab.is_active ? 'ระงับห้องแล็บชั่วคราว' : 'เปิดใช้งานห้องแล็บ'}
                                >
                                  <Power size={14} />
                                </button>
                                <button
                                  onClick={() => handleOpenEditLab(lab)}
                                  className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                                  title="แก้ไขโครงสร้างห้องแล็บ"
                                >
                                  <Edit size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteLab(lab)}
                                  className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg cursor-pointer"
                                  title="ลบห้องแล็บ"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>

                            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                              <p>
                                <span className="text-slate-400">สถานที่:</span> {lab.building} ({lab.room_number})
                              </p>
                              <p>
                                <span className="text-slate-400">คณะ/สาขา:</span> {lab.department}
                              </p>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                เจ้าของแล็บ:{' '}
                                {assignedStaff.length > 0
                                  ? assignedStaff.map(s => s.full_name).join(', ')
                                  : 'ยังไม่มีผู้ดูแล'}
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1 shrink-0">
                                <Lock size={11} /> สต็อกแยกเฉพาะแล็บ
                              </span>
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

        {/* ============================================================= */}
        {/* TAB 3: LAB OWNERS (STAFF) MANAGEMENT ONLY (NO STUDENT USERS)  */}
        {/* ============================================================= */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  จัดการบัญชีเจ้าของห้องปฏิบัติการ (Lab Owners / Staff)
                </h2>
                <p className="text-xs text-slate-500">
                  เพื่อความเป็นส่วนตัวของแต่ละห้องปฏิบัติการ แอดมินส่วนกลางจะดูแลเฉพาะบัญชีระดับเจ้าของห้องแล็บ (Staff) เท่านั้น ส่วนสมาชิกผู้ใช้งานย่อยในแล็บจะถูกดูแลโดยเจ้าของแล็บแต่ละห้องโดยตรง
                </p>
              </div>
              <button
                onClick={handleOpenProvisionModal}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
              >
                <UserPlus size={15} /> + ออกบัญชีเจ้าของห้องแล็บ
              </button>
            </div>

            {adminIssuedCreds && (
              <div className="bg-purple-50 dark:bg-purple-950/35 border border-purple-300 dark:border-purple-700/70 rounded-2xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <strong className="text-purple-900 dark:text-purple-200 text-sm">
                    🔑 ข้อมูลบัญชีสำหรับส่งมอบให้ {adminIssuedCreds.role}
                  </strong>
                  <button onClick={() => setAdminIssuedCreds(null)} className="text-slate-400 hover:text-slate-600">
                    <X size={16} />
                  </button>
                </div>
                <div className="bg-white dark:bg-[#0b0e16] border border-purple-200 dark:border-purple-800/60 rounded-xl p-3 font-mono space-y-1">
                  <p>
                    อีเมลเข้าสู่ระบบ:{' '}
                    <strong className="text-purple-700 dark:text-purple-300">{adminIssuedCreds.email}</strong>
                  </p>
                  {adminIssuedCreds.tempPassword && (
                    <p>
                      รหัสผ่านชั่วคราว:{' '}
                      <strong className="text-amber-600 dark:text-amber-400 text-sm">
                        {adminIssuedCreds.tempPassword}
                      </strong>
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-purple-800 dark:text-purple-300">{adminIssuedCreds.note}</span>
                  {adminIssuedCreds.tempPassword && (
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `บัญชีเจ้าของห้องปฏิบัติการ ChemSafe\nอีเมล: ${adminIssuedCreds.email}\nรหัสผ่านชั่วคราว: ${adminIssuedCreds.tempPassword}`
                        );
                        alert('คัดลอกข้อมูลบัญชีแล้ว');
                      }}
                      className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3.5 py-1.5 rounded-xl text-xs cursor-pointer shrink-0"
                    >
                      คัดลอกรหัสส่งให้เจ้าของแล็บ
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
                      <th className="p-4">ชื่อผู้รับผิดชอบ / องค์กร</th>
                      <th className="p-4">อีเมลบัญชี</th>
                      <th className="p-4">บทบาทระบบ</th>
                      <th className="p-4">ห้องปฏิบัติการที่รับผิดชอบ</th>
                      <th className="p-4">สถานะบัญชี</th>
                      <th className="p-4 text-right">การจัดการรหัสผ่าน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {backofficeUsers.map(user => {
                      const isSelf = user.id === currentUser?.id;
                      const assignedLabObjects = labs.filter(l => user.assigned_lab_ids?.includes(l.id));

                      return (
                        <tr key={user.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30">
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-slate-900 dark:text-white">{user.full_name}</p>
                              {isSelf && (
                                <span className="text-[10px] bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-bold">
                                  บัญชีแอดมินของคุณ
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-400">
                              {user.organization ? `🏛️ ${user.organization} • ` : ''}
                              {user.department}
                            </p>
                          </td>
                          <td className="p-4 font-mono text-slate-600 dark:text-slate-400">{user.email}</td>
                          <td className="p-4">
                            {user.role === 'superadmin' ? (
                              <span className="bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                👑 แอดมินระบบหลังบ้าน
                              </span>
                            ) : (
                              <span className="bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                👩‍🔬 เจ้าของห้องแล็บ (Staff)
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            {user.role === 'superadmin' ? (
                              <span className="text-[11px] text-slate-400">ผู้ดูแลระบบหลังบ้านส่วนกลาง</span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1.5">
                                {assignedLabObjects.length > 0 ? (
                                  assignedLabObjects.map(l => (
                                    <span
                                      key={l.id}
                                      className="text-[10px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 px-2 py-0.5 rounded-md"
                                    >
                                      {l.lab_code}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                                    ✨ รอเจ้าของแล็บเลือกเทมเพลตสร้างเอง
                                  </span>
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
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                                  user.status === 'active'
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                                    : 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border border-red-200 dark:border-red-800/60'
                                }`}
                              >
                                {user.status === 'active' ? '✓ ปกติ' : '✕ ระงับสิทธิ์'}
                              </button>
                              {user.reset_requested_at && (
                                <span className="bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 border border-orange-300 dark:border-orange-800 px-2 py-0.5 rounded-full text-[10px] font-bold animate-pulse">
                                  🔑 แจ้งขอรีเซ็ตรหัส
                                </span>
                              )}
                              {user.must_change_password && (
                                <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                                  ⏳ รอตั้งรหัสใหม่
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-right">
                            {!isSelf ? (
                              <button
                                onClick={() => handleAdminResetPassword(user)}
                                className="text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                              >
                                ออกรหัสชั่วคราวใหม่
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

        {/* ============================================================= */}
        {/* TAB 4: MASTER CHEMICAL REFERENCE CATALOG                      */}
        {/* ============================================================= */}
        {activeTab === 'catalog' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  แคตตาล็อกกลางมาตรฐานสารเคมีสากล (Master Reference DB)
                </h2>
                <p className="text-xs text-slate-500">
                  ฐานข้อมูลอ้างอิงมาตรฐาน {referenceCatalog.length} ชนิดสำหรับใช้ในเทมเพลตสร้างห้องแล็บ
                </p>
              </div>
              <input
                type="text"
                placeholder="ค้นหาชื่อสาร, CAS Number, สูตรเคมี..."
                value={catalogSearch}
                onChange={e => setCatalogSearch(e.target.value)}
                className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 w-64"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {referenceCatalog
                .filter(c => {
                  if (!catalogSearch) return true;
                  const q = catalogSearch.toLowerCase();
                  return (
                    c.name_th.toLowerCase().includes(q) ||
                    c.name_en.toLowerCase().includes(q) ||
                    c.formula.toLowerCase().includes(q) ||
                    c.cas_number.includes(q)
                  );
                })
                .map(chem => (
                  <div
                    key={chem.id}
                    className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4.5 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800/50 font-bold">
                          CAS: {chem.cas_number}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-white text-xs mt-1.5">{chem.name_th}</h4>
                        <p className="text-[11px] text-slate-400 font-mono">{chem.name_en}</p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          chem.risk_level === 'ความเสี่ยงสูง'
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400'
                            : chem.risk_level === 'ความเสี่ยงปานกลาง'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        }`}
                      >
                        {chem.risk_level}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        {chem.formula}
                      </span>
                      <span>กลุ่ม: {chem.reactive_group}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 5: SYSTEM ACTIVITY LOGS (BACK-OFFICE AUDIT TRAIL)         */}
        {/* ============================================================= */}
        {activeTab === 'logs' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  บันทึกกิจกรรมระดับระบบหลังบ้าน (System Activity Log)
                </h2>
                <p className="text-xs text-slate-500">
                  ตรวจสอบประวัติการสร้างห้องแล็บ การออกบัญชีเจ้าของแล็บ การรีเซ็ตรหัสผ่าน และการจัดการระบบส่วนกลาง
                </p>
              </div>
              <button
                onClick={handleExportLogsCSV}
                className="bg-white dark:bg-[#0e121b] hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Download size={14} className="text-purple-500" /> ส่งออก CSV
              </button>
            </div>

            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-2xl p-4 space-y-3">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="ค้นหากิจกรรมระบบ, ชื่อองค์กร/มหาวิทยาลัย, อีเมลผู้ดำเนินการ..."
                  value={logSearchQuery}
                  onChange={e => setLogSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700/80 rounded-xl py-2 pl-9 pr-4 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
                {[
                  { id: 'all' as const, label: 'ทุกหมวดหมู่' },
                  { id: 'LAB_MANAGEMENT' as const, label: '🏢 โครงสร้างแล็บ' },
                  { id: 'OWNER_PROVISION' as const, label: '👩‍🔬 เจ้าของแล็บ' },
                  { id: 'SECURITY_AUTH' as const, label: '🔑 ความปลอดภัยรหัสผ่าน' },
                  { id: 'ACCOUNT_STATUS' as const, label: '🛡️ สถานะสิทธิ์' },
                  { id: 'SUPPORT_TICKET' as const, label: '💬 คำร้องระบบ' },
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setLogCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-full font-bold shrink-0 cursor-pointer ${
                      logCategoryFilter === cat.id
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-4">วัน-เวลา</th>
                      <th className="p-4">หมวดหมู่</th>
                      <th className="p-4">กิจกรรมที่ดำเนินการ</th>
                      <th className="p-4">องค์กร / มหาวิทยาลัย</th>
                      <th className="p-4">รายการอ้างอิง</th>
                      <th className="p-4">ผู้ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredLogs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-10 text-center text-slate-400">
                          ไม่พบบันทึกกิจกรรมระบบที่ตรงกับตัวกรอง
                        </td>
                      </tr>
                    ) : (
                      filteredLogs.map(log => (
                        <tr key={log.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-900/30">
                          <td className="p-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {new Date(log.created_at).toLocaleString('th-TH')}
                          </td>
                          <td className="p-4 whitespace-nowrap">{getLogCategoryBadge(log.category)}</td>
                          <td className="p-4 font-bold text-slate-900 dark:text-white">{log.action}</td>
                          <td className="p-4 text-slate-600 dark:text-slate-300">
                            {log.organization || '-'}
                          </td>
                          <td className="p-4 font-mono text-slate-600 dark:text-slate-400">{log.target_label}</td>
                          <td className="p-4 font-mono text-[11px] text-purple-600 dark:text-purple-400">
                            {log.actor_email}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================= */}
        {/* TAB 6: HELPDESK & SYSTEM SUPPORT TICKETS                      */}
        {/* ============================================================= */}
        {activeTab === 'support' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                ศูนย์รับเรื่องแจ้งปัญหาและคำร้องระบบหลังบ้าน
              </h2>
              <p className="text-xs text-slate-500">
                รวมคำร้องแจ้งปัญหาเทคนิคและคำขอรีเซ็ตรหัสผ่านของเจ้าของห้องแล็บ
              </p>
            </div>

            {tickets.length === 0 ? (
              <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center text-xs text-slate-400">
                ยังไม่มีรายการคำร้องแจ้งปัญหาในขณะนี้
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map(t => (
                  <div
                    key={t.id}
                    className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-xs"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-purple-600 dark:text-purple-400">
                            {t.ticket_no}
                          </span>
                          {t.category === 'password_reset' && (
                            <span className="bg-orange-100 dark:bg-orange-950/70 text-orange-800 dark:text-orange-300 px-2 py-0.5 rounded-full text-[10px] font-bold">
                              🔑 คำขอรีเซ็ตรหัสผ่าน
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              t.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {t.status === 'resolved' ? '✓ ดำเนินการแล้ว' : '⏳ รอตอบกลับ'}
                          </span>
                        </div>
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">{t.subject}</h4>
                        <p className="text-[11px] text-slate-400">
                          ผู้ส่ง: {t.user_name} ({t.user_email}) • {new Date(t.created_at).toLocaleString('th-TH')}
                        </p>
                      </div>

                      {t.status !== 'resolved' && (
                        <button
                          onClick={() => {
                            setSelectedTicket(t);
                            setTicketResponseText('');
                          }}
                          className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2 rounded-xl text-xs cursor-pointer shrink-0"
                        >
                          ตอบกลับ / ปิดงาน
                        </button>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-800/80">
                      {t.message}
                    </p>

                    {t.admin_response && (
                      <div className="bg-purple-50 dark:bg-purple-950/30 p-3 rounded-xl border border-purple-200 dark:border-purple-900/40 text-xs space-y-1">
                        <p className="font-bold text-purple-900 dark:text-purple-200">
                          ข้อความตอบกลับจากแอดมิน ({t.responded_by}):
                        </p>
                        <p className="text-purple-800 dark:text-purple-300">{t.admin_response}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: CREATE / EDIT LAB VIA TEMPLATE WIZARD */}
      <LabTemplateWizardModal
        isOpen={isLabModalOpen}
        mode={isEditingLab ? 'edit' : 'create'}
        editingLab={isEditingLab ? editingLabTarget : null}
        allowSelectOwner={true}
        staffUsers={staffUsers}
        existingLabs={labs}
        onClose={() => setIsLabModalOpen(false)}
        onCompleted={async () => {
          setIsLabModalOpen(false);
          await loadBackofficeData();
        }}
      />

      {/* MODAL: ASSIGN LAB OWNER (STAFF) TO LABS */}
      {isAssignModalOpen && selectedStaffUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">กำหนดห้องแล็บที่รับผิดชอบ</h3>
                <p className="text-xs text-purple-600 dark:text-purple-400">{selectedStaffUser.full_name}</p>
              </div>
              <button onClick={() => setIsAssignModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {labs.map(l => (
                <label
                  key={l.id}
                  className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer ${
                    selectedLabIds.includes(l.id)
                      ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800 font-bold text-purple-900 dark:text-purple-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div>
                    <p>
                      {l.organization ? `[${l.organization}] ` : ''}
                      {l.lab_code} - {l.name_th}
                    </p>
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
                className="px-4 py-2 rounded-xl text-xs text-slate-600 dark:text-slate-400 cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleSaveAssignStaff}
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl text-xs cursor-pointer"
              >
                บันทึกการมอบหมาย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PROVISION NEW LAB OWNER (STAFF ONLY) */}
      {isProvisionModalOpen && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                <UserPlus size={16} className="text-purple-500" /> ออกบัญชีเจ้าของห้องปฏิบัติการ (Staff)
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold block mb-1">อีเมลเจ้าของห้องแล็บ *</label>
                  <input
                    type="email"
                    required
                    placeholder="owner@rsu.ac.th"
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
                <label className="font-bold block mb-1">ชื่อเรียกเบื้องต้น (เจ้าของแล็บแก้ไขเองเมื่อล็อกอินครั้งแรก)</label>
                <input
                  type="text"
                  placeholder="เช่น อ.ดร. สมศรี ผู้ดูแลแล็บเคมี"
                  value={provName}
                  onChange={e => setProvName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">รหัสผ่านชั่วคราว (เข้ารหัส PBKDF2 100,000 รอบ) *</label>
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
                    onClick={() => setProvTempPass(generateTempPassword(10))}
                    className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RefreshCw size={13} /> สุ่ม
                  </button>
                </div>
              </div>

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
                      แอดมินออกแค่รหัสผ่าน เจ้าของแล็บเข้าไปเลือกเทมเพลตและออกรหัสให้สมาชิกในแล็บเองทั้งหมด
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
                        🚀 เสกโครงสร้างห้องแล็บใหม่จากเทมเพลตผูกให้ทันที
                      </p>
                      <p className="text-[11px] text-slate-500">
                        สร้างห้องแล็บพร้อมชุดสารตั้งต้น (ยอด 0) ผูกให้บัญชีนี้พร้อมใช้งานทันที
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
                            <label
                              key={l.id}
                              className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                            >
                              <span>
                                {l.organization ? `[${l.organization}] ` : ''}
                                {l.lab_code} - {l.name_th}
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

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsProvisionModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isProvisioning}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isProvisioning ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  ยืนยันออกบัญชีเจ้าของแล็บ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TICKET RESPONSE */}
      {selectedTicket && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm">ตอบกลับคำร้องระบบ</h3>
                <p className="text-xs text-slate-400">
                  {selectedTicket.ticket_no}: {selectedTicket.subject}
                </p>
              </div>
              <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-slate-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRespondTicket} className="space-y-3.5 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">
                  ข้อความจากผู้ร้องขอ ({selectedTicket.user_name}):
                </p>
                <p className="text-slate-600 dark:text-slate-400">{selectedTicket.message}</p>
              </div>

              <div>
                <label className="font-bold block mb-1">ข้อความตอบกลับจากผู้ดูแลระบบหลังบ้าน *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="ระบุผลการดำเนินการ..."
                  value={ticketResponseText}
                  onChange={e => setTicketResponseText(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={isSavingResponse}
                  className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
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
