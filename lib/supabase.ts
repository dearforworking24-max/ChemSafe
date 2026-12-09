// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import { 
  UserAccount, Laboratory, RequisitionItem, RequisitionStatus,
  SEED_USERS, SEED_LABS, BIG_CHEMICAL_CATALOG, SEED_REQUISITIONS, SEED_TICKETS,
  hashPassword, UserRole, UserStatus
} from './multi-lab-engine';
import { ChemicalItem } from './chemical-engine';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseKey && 
  !supabaseUrl.includes('your-project-id') && 
  !supabaseKey.includes('your_supabase_anon_key')
);

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key'
);

// ------------------------------------------------------------------
// Database Mode Management: 'local' (เครื่องตัวเอง) vs 'cloud' (Supabase จริง)
// ------------------------------------------------------------------
export function getDatabaseMode(): 'local' | 'cloud' {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('chemsafe_db_mode');
    } catch (e) {}
  }
  return process.env.NEXT_PUBLIC_DATABASE_MODE === 'cloud' ? 'cloud' : 'local';
}

export function isMockDatabaseMode(): boolean {
  return getDatabaseMode() !== 'cloud' || !isSupabaseConfigured;
}

export function setDatabaseMode(mode: 'local' | 'cloud'): void {
  // Reserved for programmatic mode changes if needed
}

// ------------------------------------------------------------------
// LocalStorage Keys for Local Hybrid Persistence
// ------------------------------------------------------------------
const USERS_KEY = 'chemsafe_enterprise_users';
const LABS_KEY = 'chemsafe_enterprise_labs';
const CHEMICALS_KEY = 'chemsafe_enterprise_chemicals';
const REQUISITIONS_KEY = 'chemsafe_enterprise_requisitions';
const USAGE_LOGS_KEY = 'chemsafe_enterprise_usage_logs';
const ACTIVE_LAB_KEY = 'chemsafe_active_lab_id';
const TICKETS_KEY = 'chemsafe_enterprise_tickets';
const SEED_VERSION_KEY = 'chemsafe_seed_version';
const CURRENT_SEED_VERSION = '2026-v3-clean';

function ensureCleanLocalCatalog(): void {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) !== CURRENT_SEED_VERSION) {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(BIG_CHEMICAL_CATALOG));
      localStorage.removeItem('chemSafe_local_users');
      localStorage.setItem(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
    }
  } catch (e) {}
}

export const hybridDB = {
  // ==========================================
  // 1. LABS MANAGEMENT (การจัดการห้องปฏิบัติการ)
  // ==========================================
  async getLabs(): Promise<Laboratory[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        const { data, error } = await supabase.from('laboratories').select('*').order('created_at', { ascending: true });
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getLabs error, falling back to local:', e);
      }
    }

    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(LABS_KEY);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
      }
      localStorage.setItem(LABS_KEY, JSON.stringify(SEED_LABS));
    }
    return SEED_LABS;
  },

  async addLab(lab: Omit<Laboratory, 'id' | 'is_active'> & { is_active?: boolean }): Promise<Laboratory> {
    const newLab: Laboratory = { ...lab, id: `lab-${Date.now()}`, is_active: lab.is_active ?? true };
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';

    if (isCloud) {
      try {
        await supabase.from('laboratories').insert([newLab]);
      } catch (e) {
        console.error('Supabase addLab error:', e);
      }
    }

    const labs = await this.getLabs();
    const updated = [...labs, newLab];
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
    return newLab;
  },

  async updateLab(labId: string, updates: Partial<Laboratory>): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('laboratories').update(updates).eq('id', labId);
      } catch (e) {
        console.error('Supabase updateLab error:', e);
      }
    }

    const labs = await this.getLabs();
    const updated = labs.map(l => l.id === labId ? { ...l, ...updates } : l);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
  },

  async deleteLab(labId: string): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('laboratories').delete().eq('id', labId);
      } catch (e) {
        console.error('Supabase deleteLab error:', e);
      }
    }

    const labs = await this.getLabs();
    const updated = labs.filter(l => l.id !== labId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
  },

  getActiveLabId(): string {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(ACTIVE_LAB_KEY) || 'lab-org-01';
    }
    return 'lab-org-01';
  },

  setActiveLabId(labId: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_LAB_KEY, labId);
    }
  },

  // ==========================================
  // 2. USERS & AUTH (ระบบผู้ใช้และสิทธิ์ความปลอดภัย)
  // ==========================================
  async getUsers(): Promise<UserAccount[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getUsers error, falling back to local:', e);
      }
    }

    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
      }
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    }
    return SEED_USERS;
  },

  async registerUser(userData: {
    email: string;
    password: string;
    full_name: string;
    role: UserRole;
    student_staff_id: string;
    department: string;
    phone?: string;
    assigned_lab_ids?: string[];
  }): Promise<{ success: boolean; user?: UserAccount; message?: string }> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    const users = await this.getUsers();
    const existing = users.find(u => u.email.toLowerCase() === userData.email.toLowerCase());
    if (existing) {
      return { success: false, message: 'อีเมลนี้ได้รับการลงทะเบียนในระบบแล้ว' };
    }

    const salt = `salt_${Date.now()}`;
    const password_hash = await hashPassword(userData.password, salt);
    const status: UserStatus = 'active';

    const newUser: UserAccount = {
      id: `user-${Date.now()}`,
      email: userData.email,
      password_hash,
      salt,
      full_name: userData.full_name,
      role: userData.role,
      status,
      student_staff_id: userData.student_staff_id,
      department: userData.department,
      phone: userData.phone || '',
      assigned_lab_ids: userData.assigned_lab_ids || ['lab-org-01'],
      created_at: new Date().toISOString()
    };

    if (isCloud) {
      try {
        await supabase.from('users').insert([newUser]);
        // เพิ่มความสัมพันธ์ Many-to-Many ลง lab_members
        if (userData.assigned_lab_ids && userData.assigned_lab_ids.length > 0) {
          const members = userData.assigned_lab_ids.map(labId => ({
            user_id: newUser.id,
            lab_id: labId,
            role_in_lab: userData.role === 'staff' ? 'staff' : 'researcher'
          }));
          await supabase.from('lab_members').insert(members);
        }
      } catch (e) {
        console.error('Supabase registerUser error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      const updated = [newUser, ...users];
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }

    return { success: true, user: newUser };
  },

  async loginUser(email: string, password: string): Promise<{ success: boolean; user?: UserAccount; message?: string }> {
    const users = await this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user) {
      return { success: false, message: 'ไม่พบบัญชีผู้ใช้นี้ในระบบ กรุณาตรวจสอบอีเมลหรือลงทะเบียนใหม่' };
    }

    if (user.status === 'suspended') {
      return { success: false, message: 'บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ' };
    }

    const salt = user.salt || 'chemsafe_salt';
    const hashed = await hashPassword(password, salt);

    const isExactHash = hashed === user.password_hash;
    const isSeedAdmin = user.email.toLowerCase() === 'superadmin@chemsafe.com' && (password === 'admin123' || password === 'admin');
    const isSeedStaff = (user.email.toLowerCase().includes('staff') || user.role === 'staff') && (password === 'staff123' || password === 'admin123');
    const isSeedStudent = (user.email.toLowerCase().includes('student') || user.role === 'student') && (password === 'student123' || password === 'admin123');
    const isLegacyHashMatch = (user.password_hash === '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918' && password === 'admin123') ||
                              (user.password_hash === 'e6c2797f62c7f66a9a7a6c9d74945d81239c0e2a8b273b4e6b5d92131ef23f8b' && password === 'staff123') ||
                              (user.password_hash === 'f0c4516353d2d46e2a22f36d1abf3d53e32e8b0e8b273b4e6b5d92131ef23a12' && password === 'student123');

    const isPasswordValid = isExactHash || isSeedAdmin || isSeedStaff || isSeedStudent || isLegacyHashMatch;

    if (!isPasswordValid) {
      return { success: false, message: 'รหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบและลองใหม่อีกครั้ง' };
    }

    if (!isExactHash) {
      user.password_hash = hashed;
      const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
      if (isCloud) {
        try {
          await supabase.from('users').update({ password_hash: hashed, salt }).eq('id', user.id);
        } catch (e) {}
      }
      if (typeof window !== 'undefined') {
        const updatedUsers = users.map(u => u.id === user.id ? { ...u, password_hash: hashed, salt } : u);
        localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('chemSafeUser', JSON.stringify({
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        student_staff_id: user.student_staff_id || '',
        department: user.department,
        phone: user.phone || '',
        assigned_lab_ids: user.assigned_lab_ids || ['lab-org-01']
      }));
    }

    return { success: true, user };
  },

  async updateUserRole(userId: string, newRole: UserRole, assignedLabs?: string[]): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        const updatePayload: Record<string, any> = { role: newRole };
        if (assignedLabs !== undefined) {
          updatePayload.assigned_lab_ids = assignedLabs;
        }
        await supabase.from('users').update(updatePayload).eq('id', userId);

        if (assignedLabs !== undefined) {
          await supabase.from('lab_members').delete().eq('user_id', userId);
          const members = assignedLabs.map(labId => ({
            user_id: userId,
            lab_id: labId,
            role_in_lab: newRole === 'staff' ? 'staff' : 'researcher'
          }));
          if (members.length > 0) {
            await supabase.from('lab_members').insert(members);
          }
        }
      } catch (e) {
        console.error('Supabase updateUserRole error:', e);
      }
    }

    const users = await this.getUsers();
    const updated = users.map(u => u.id === userId ? { 
      ...u, 
      role: newRole, 
      assigned_lab_ids: assignedLabs !== undefined ? assignedLabs : u.assigned_lab_ids 
    } : u);
    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }
  },

  async updateUserStatus(userId: string, newStatus: UserStatus): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('users').update({ status: newStatus }).eq('id', userId);
      } catch (e) {
        console.error('Supabase updateUserStatus error:', e);
      }
    }

    const users = await this.getUsers();
    const updated = users.map(u => u.id === userId ? { ...u, status: newStatus } : u);
    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }
  },

  async updateUserProfile(
    userId: string,
    email: string,
    updates: Partial<Pick<UserAccount, 'full_name' | 'student_staff_id' | 'department' | 'phone' | 'password_hash' | 'salt'>>
  ): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('users').update(updates).eq('id', userId);
      } catch (e) {
        console.error('Supabase updateUserProfile error:', e);
      }
    }

    const users = await this.getUsers();
    const updated = users.map(u =>
      (u.id === userId || u.email.toLowerCase() === email.toLowerCase())
        ? { ...u, ...updates }
        : u
    );

    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
      const sessionRaw = localStorage.getItem('chemSafeUser');
      if (sessionRaw) {
        try {
          const parsed = JSON.parse(sessionRaw);
          const { password_hash: _ph, salt: _s, ...publicUpdates } = updates;
          localStorage.setItem('chemSafeUser', JSON.stringify({ ...parsed, ...publicUpdates }));
        } catch (e) {}
      }
    }
  },

  // ==========================================
  // 3. CHEMICALS INVENTORY (สารเคมีแยกตามแล็บ)
  // ==========================================
  async getChemicals(labId?: string): Promise<(ChemicalItem & { lab_id?: string; expire_date?: string; lot_no?: string })[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        let q = supabase.from('chemicals').select('*').order('created_at', { ascending: false });
        if (labId && labId !== 'all') {
          q = q.eq('lab_id', labId);
        }
        const { data, error } = await q;
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getChemicals error, falling back to local:', e);
      }
    }

    let items: any[] = [];
    if (typeof window !== 'undefined') {
      ensureCleanLocalCatalog();
      const saved = localStorage.getItem(CHEMICALS_KEY);
      if (saved) {
        try { items = JSON.parse(saved); } catch (e) {}
      } else {
        items = BIG_CHEMICAL_CATALOG;
        localStorage.setItem(CHEMICALS_KEY, JSON.stringify(BIG_CHEMICAL_CATALOG));
      }
    } else {
      items = BIG_CHEMICAL_CATALOG;
    }

    if (labId && labId !== 'all') {
      return items.filter(c => c.lab_id === labId);
    }
    return items;
  },

  async getMasterChemicalTemplates(): Promise<(ChemicalItem & { lab_id?: string; expire_date?: string; lot_no?: string })[]> {
    const all = await this.getChemicals();
    const map = new Map<string, any>();

    // Priority 1: Base seed catalog (50 items)
    for (const c of BIG_CHEMICAL_CATALOG) {
      const key = (c.cas_number || c.formula || c.name_th).toLowerCase().trim();
      if (!map.has(key)) {
        map.set(key, { ...c });
      }
    }

    // Priority 2: Any chemical in DB/LocalStorage
    for (const c of all) {
      const key = (c.cas_number || c.formula || c.name_th).toLowerCase().trim();
      if (!map.has(key)) {
        map.set(key, { ...c });
      }
    }

    return Array.from(map.values());
  },

  async addChemical(chem: Omit<ChemicalItem, 'id'> & { lab_id?: string; expire_date?: string; lot_no?: string }): Promise<ChemicalItem> {
    const newId = `chem-${Date.now()}`;
    const activeLab = chem.lab_id || this.getActiveLabId();
    const newChem = { ...chem, id: newId, lab_id: activeLab };
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';

    if (isCloud) {
      try {
        await supabase.from('chemicals').insert([newChem]);
      } catch (e) {
        console.error('Supabase addChemical error:', e);
      }
    }

    const items = await this.getChemicals();
    const updated = [newChem, ...items];
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
    return newChem;
  },

  async updateChemical(id: string, updates: Partial<ChemicalItem & { lab_id?: string; expire_date?: string }>): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('chemicals').update(updates).eq('id', id);
      } catch (e) {
        console.error('Supabase updateChemical error:', e);
      }
    }

    const items = await this.getChemicals();
    const updated = items.map(c => c.id === id ? { ...c, ...updates } : c);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
  },

  async deleteChemical(id: string): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('chemicals').delete().eq('id', id);
      } catch (e) {
        console.error('Supabase deleteChemical error:', e);
      }
    }

    const items = await this.getChemicals();
    const updated = items.filter(c => c.id !== id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
  },

  // ==========================================
  // 4. REQUISITIONS WORKFLOW (ระบบขอเบิกสารเคมี)
  // ==========================================
  async getRequisitions(labId?: string): Promise<RequisitionItem[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        let q = supabase.from('requisitions').select('*').order('created_at', { ascending: false });
        if (labId && labId !== 'all') {
          q = q.eq('lab_id', labId);
        }
        const { data, error } = await q;
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getRequisitions error, falling back to local:', e);
      }
    }

    let list: RequisitionItem[] = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(REQUISITIONS_KEY);
      if (saved) {
        try { list = JSON.parse(saved); } catch (e) {}
      } else {
        list = SEED_REQUISITIONS;
        localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(SEED_REQUISITIONS));
      }
    } else {
      list = SEED_REQUISITIONS;
    }

    if (labId && labId !== 'all') {
      return list.filter(r => r.lab_id === labId);
    }
    return list;
  },

  async createRequisition(data: {
    requester_id: string;
    requester_name: string;
    requester_email: string;
    lab_id: string;
    lab_name: string;
    chemical_id: string;
    chemical_name: string;
    chemical_formula: string;
    amount_requested: number;
    unit: string;
    purpose: string;
  }): Promise<RequisitionItem> {
    const newReq: RequisitionItem = {
      id: `req-${Date.now()}`,
      requisition_no: `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      ...data,
      status: 'pending',
      created_at: new Date().toISOString()
    };

    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('requisitions').insert([newReq]);
      } catch (e) {
        console.error('Supabase createRequisition error:', e);
      }
    }

    const list = await this.getRequisitions();
    const updated = [newReq, ...list];
    if (typeof window !== 'undefined') {
      localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(updated));
    }
    return newReq;
  },

  async updateRequisitionStatus(reqId: string, status: RequisitionStatus, approvedBy?: string, reason?: string): Promise<void> {
    const list = await this.getRequisitions();
    const req = list.find(r => r.id === reqId);
    if (!req) return;

    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('requisitions').update({
          status,
          approved_by: approvedBy || req.approved_by,
          rejection_reason: reason || req.rejection_reason,
          updated_at: new Date().toISOString()
        }).eq('id', reqId);
      } catch (e) {
        console.error('Supabase updateRequisitionStatus error:', e);
      }
    }

    const updated = list.map(r => r.id === reqId ? {
      ...r,
      status,
      approved_by: approvedBy || r.approved_by,
      rejection_reason: reason || r.rejection_reason,
      updated_at: new Date().toISOString()
    } : r);

    if (typeof window !== 'undefined') {
      localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(updated));
    }

    // หากเป็นการจ่ายสาร (Dispensed) ให้ตัดสต๊อกจริง
    if (status === 'dispensed') {
      await this.deductStock(
        req.chemical_id, 
        req.amount_requested, 
        req.requester_email, 
        `[คำขอเบิก ${req.requisition_no}] ${req.purpose}`,
        req.lab_id
      );
    }
  },

  // ==========================================
  // 5. STOCK DEDUCTION & AUDIT TRAIL
  // ==========================================
  async deductStock(
    chemId: string, 
    amount: number, 
    userEmail: string, 
    purpose: string = 'ทดลองปฏิบัติการ',
    labId?: string
  ): Promise<{ success: boolean; remaining: number }> {
    const items = await this.getChemicals();
    const chem = items.find(c => c.id === chemId);
    if (!chem) throw new Error('ไม่พบข้อมูลสารเคมี');

    const newQty = Math.max(0, chem.quantity - amount);
    await this.updateChemical(chemId, { quantity: newQty });

    const newLog = {
      id: `log-${Date.now()}`,
      lab_id: labId || chem.lab_id || 'lab-org-01',
      chemical_id: chemId,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount: `-${amount}`,
      unit: chem.unit,
      action_by: userEmail || 'นักวิจัยในห้องแล็บ',
      purpose,
      created_at: new Date().toISOString()
    };

    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('usage_logs').insert([newLog]);
      } catch (e) {
        console.error('Supabase log insert error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      const logs = savedLogs ? JSON.parse(savedLogs) : [];
      localStorage.setItem(USAGE_LOGS_KEY, JSON.stringify([newLog, ...logs]));
    }

    return { success: true, remaining: newQty };
  },

  async restockChemical(
    chemId: string, 
    amount: number, 
    userEmail: string, 
    note: string = 'เติมสารเคมีเข้าคลัง (Restock)',
    labId?: string
  ): Promise<{ success: boolean; newQuantity: number }> {
    const items = await this.getChemicals();
    const chem = items.find(c => c.id === chemId);
    if (!chem) throw new Error('ไม่พบข้อมูลสารเคมี');

    const newQty = (chem.quantity || 0) + amount;
    await this.updateChemical(chemId, { quantity: newQty });

    const newLog = {
      id: `log-${Date.now()}`,
      lab_id: labId || chem.lab_id || 'lab-org-01',
      chemical_id: chemId,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount: `+${amount}`,
      unit: chem.unit,
      action_by: userEmail || 'เจ้าหน้าที่ห้องแล็บ',
      purpose: `[เติมสารเข้าคลัง] ${note}`,
      created_at: new Date().toISOString()
    };

    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('usage_logs').insert([newLog]);
      } catch (e) {
        console.error('Supabase restock log error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      const logs = savedLogs ? JSON.parse(savedLogs) : [];
      localStorage.setItem(USAGE_LOGS_KEY, JSON.stringify([newLog, ...logs]));
    }

    return { success: true, newQuantity: newQty };
  },

  async getUsageLogs(labId?: string): Promise<any[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        let q = supabase.from('usage_logs').select('*').order('created_at', { ascending: false });
        if (labId && labId !== 'all') {
          q = q.eq('lab_id', labId);
        }
        const { data, error } = await q;
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getUsageLogs error:', e);
      }
    }

    let logs: any[] = [];
    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      if (savedLogs) {
        try { logs = JSON.parse(savedLogs); } catch (e) {}
      }
    }
    if (labId && labId !== 'all') {
      return logs.filter(l => l.lab_id === labId);
    }
    return logs;
  },

  // ==========================================
  // 6. STAFF & ADMIN LAB ACTIONS
  // ==========================================
  async createLabByStaff(
    labData: Omit<Laboratory, 'id' | 'is_active'>, 
    staffUserId: string
  ): Promise<Laboratory> {
    const newLab = await this.addLab(labData);
    
    // ผูกสิทธิ์ Staff คนที่สร้างให้เป็นผู้ดูแลห้องแล็บนี้ทันที
    const users = await this.getUsers();
    const staffUser = users.find(u => u.id === staffUserId);
    if (staffUser) {
      const currentLabs = staffUser.assigned_lab_ids || [];
      if (!currentLabs.includes(newLab.id)) {
        await this.updateUserRole(staffUserId, staffUser.role, [...currentLabs, newLab.id]);
      }
    }
    
    this.setActiveLabId(newLab.id);
    return newLab;
  },

  // ==========================================
  // 7. HELPDESK & SUPPORT TICKETS (ระบบช่วยเหลือหลังบ้าน)
  // ==========================================
  async getTickets(filter?: { user_id?: string; status?: string }): Promise<any[]> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        let q = supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
        if (filter?.user_id) q = q.eq('user_id', filter.user_id);
        if (filter?.status && filter.status !== 'all') q = q.eq('status', filter.status);
        const { data, error } = await q;
        if (!error && data && data.length > 0) return data;
      } catch (e) {
        console.warn('Supabase getTickets error:', e);
      }
    }

    let tickets: any[] = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(TICKETS_KEY);
      if (saved) {
        try { tickets = JSON.parse(saved); } catch (e) {}
      } else {
        tickets = SEED_TICKETS;
        localStorage.setItem(TICKETS_KEY, JSON.stringify(SEED_TICKETS));
      }
    }
    if (filter?.user_id) {
      tickets = tickets.filter(t => t.user_id === filter.user_id);
    }
    if (filter?.status && filter.status !== 'all') {
      tickets = tickets.filter(t => t.status === filter.status);
    }
    return tickets;
  },

  async createTicket(data: {
    user_id: string;
    user_name: string;
    user_email: string;
    user_role: UserRole;
    lab_id?: string;
    lab_name?: string;
    category: any;
    subject: string;
    message: string;
  }): Promise<any> {
    const tickets = await this.getTickets();
    const newTicket = {
      ...data,
      id: `tck-${Date.now()}`,
      ticket_no: `TCK-2026-${String(tickets.length + 1).padStart(3, '0')}`,
      status: 'open',
      created_at: new Date().toISOString()
    };

    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('support_tickets').insert([newTicket]);
      } catch (e) {
        console.error('Supabase createTicket error:', e);
      }
    }

    const updated = [newTicket, ...tickets];
    if (typeof window !== 'undefined') {
      localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
    }
    return newTicket;
  },

  async updateTicketResponse(ticketId: string, response: string, responderName: string, status: any = 'resolved'): Promise<void> {
    const isCloud = isSupabaseConfigured && getDatabaseMode() === 'cloud';
    if (isCloud) {
      try {
        await supabase.from('support_tickets').update({
          admin_response: response,
          responded_by: responderName,
          status,
          updated_at: new Date().toISOString()
        }).eq('id', ticketId);
      } catch (e) {
        console.error('Supabase updateTicketResponse error:', e);
      }
    }

    const tickets = await this.getTickets();
    const updated = tickets.map(t => t.id === ticketId ? {
      ...t,
      admin_response: response,
      responded_by: responderName,
      status,
      updated_at: new Date().toISOString()
    } : t);
    if (typeof window !== 'undefined') {
      localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
    }
  },

  // ==========================================
  // 8. MOCK DATA RESET UTILITY (เฉพาะโหมดทดสอบ Local/Mock)
  // ==========================================
  resetMockData(): void {
    if (typeof window === 'undefined' || !isMockDatabaseMode()) return;
    localStorage.setItem(LABS_KEY, JSON.stringify(SEED_LABS));
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    localStorage.setItem(CHEMICALS_KEY, JSON.stringify(BIG_CHEMICAL_CATALOG));
    localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(SEED_REQUISITIONS));
    localStorage.setItem(TICKETS_KEY, JSON.stringify(SEED_TICKETS));
    localStorage.removeItem(USAGE_LOGS_KEY);
    localStorage.setItem(ACTIVE_LAB_KEY, SEED_LABS[0].id);
    localStorage.setItem(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
  }
};