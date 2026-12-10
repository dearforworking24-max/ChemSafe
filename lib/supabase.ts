// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';
import {
  UserAccount,
  Laboratory,
  RequisitionItem,
  RequisitionStatus,
  SEED_USERS,
  SEED_LABS,
  BIG_CHEMICAL_CATALOG,
  SEED_REQUISITIONS,
  SEED_TICKETS,
  hashPassword,
  verifyPassword,
  evaluatePasswordStrength,
  UserRole,
  UserStatus,
  SystemActivityLog,
  SystemActivityCategory,
  LabIncidentReport,
  IncidentStatus,
  buildStarterChemicalsForLab,
} from './multi-lab-engine';
import { ChemicalItem, getEffectiveMinQuantity } from './chemical-engine';
import { dispatchLineOaAlert } from './line-oa-client';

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
// Strict Database Mode Isolation:
// - 'cloud' (Production): Pure Supabase PostgreSQL ONLY. Zero Mock seed data, zero demo quick-login, zero localStorage fallback.
// - 'local' (Test / Demo): Mock seed data + localStorage persistence for offline testing & rehearsal.
// ------------------------------------------------------------------
export function getDatabaseMode(): 'local' | 'cloud' {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('chemsafe_db_mode');
    } catch (e) {}
  }

  const explicitMode = (process.env.NEXT_PUBLIC_DATABASE_MODE || '').trim().toLowerCase();
  if (explicitMode === 'cloud' || explicitMode === 'production') {
    return 'cloud';
  }
  if (explicitMode === 'local' || explicitMode === 'demo' || explicitMode === 'mock') {
    return 'local';
  }

  // On Production deployments (e.g. Vercel), automatically run in pure Cloud mode whenever Supabase keys exist
  if (process.env.NODE_ENV === 'production' && isSupabaseConfigured) {
    return 'cloud';
  }

  return 'local';
}

export function isMockDatabaseMode(): boolean {
  return getDatabaseMode() === 'local';
}

// ------------------------------------------------------------------
// Public Standard Reference Chemicals (Lab-Agnostic SDS Encyclopedia for Guests)
// Never exposes internal laboratory IDs, room numbers, cabinet shelves, lot numbers, or stock quantities.
// ------------------------------------------------------------------
export function getPublicReferenceChemicals(): ChemicalItem[] {
  const seenCas = new Set<string>();
  const list: ChemicalItem[] = [];
  for (const item of BIG_CHEMICAL_CATALOG) {
    const key = item.cas_number || item.id;
    if (seenCas.has(key)) continue;
    seenCas.add(key);
    list.push({
      id: item.id,
      name_th: item.name_th,
      name_en: item.name_en,
      formula: item.formula,
      cas_number: item.cas_number,
      risk_level: item.risk_level,
      reactive_group: item.reactive_group,
      quantity: 0,
      unit: item.unit,
      storage_location: 'อ้างอิงตามข้อกำหนดการจัดเก็บมาตรฐาน GHS',
      shelf_code: '',
      description: item.description,
      molecular_weight: item.molecular_weight,
      density: item.density,
      flash_point: item.flash_point,
      ghs_pictograms: item.ghs_pictograms,
      nfpa: item.nfpa,
      ppe: item.ppe,
      first_aid: item.first_aid,
      storage_rules: item.storage_rules,
      disposal_instructions: item.disposal_instructions,
    });
  }
  return list;
}

// ------------------------------------------------------------------
// LocalStorage Keys (Used ONLY when getDatabaseMode() === 'local')
// ------------------------------------------------------------------
const USERS_KEY = 'chemsafe_enterprise_users';
const LABS_KEY = 'chemsafe_enterprise_labs';
const CHEMICALS_KEY = 'chemsafe_enterprise_chemicals';
const REQUISITIONS_KEY = 'chemsafe_enterprise_requisitions';
const USAGE_LOGS_KEY = 'chemsafe_enterprise_usage_logs';
const ACTIVE_LAB_KEY = 'chemsafe_active_lab_id';
const TICKETS_KEY = 'chemsafe_enterprise_tickets';
const SYSTEM_LOGS_KEY = 'chemsafe_enterprise_system_logs';
const INCIDENTS_KEY = 'chemsafe_enterprise_incidents';
const SEED_VERSION_KEY = 'chemsafe_seed_version';
const CURRENT_SEED_VERSION = '2026-v6-backoffice-pbkdf2';

function getCurrentActor(): { email: string; role: UserRole } {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('chemSafeUser');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          email: parsed.email || 'system@chemsafe.com',
          role: (parsed.role || 'superadmin') as UserRole,
        };
      }
    } catch (e) {}
  }
  return { email: 'system@chemsafe.com', role: 'superadmin' };
}

function ensureCleanLocalCatalog(): void {
  if (typeof window === 'undefined' || !isMockDatabaseMode()) return;
  try {
    if (localStorage.getItem(SEED_VERSION_KEY) !== CURRENT_SEED_VERSION) {
      localStorage.setItem(LABS_KEY, JSON.stringify(SEED_LABS));
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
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
    if (getDatabaseMode() === 'cloud') {
      const { data, error } = await supabase
        .from('laboratories')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) {
        console.error('Supabase getLabs error:', error.message);
        return [];
      }
      return data || [];
    }

    if (typeof window !== 'undefined') {
      ensureCleanLocalCatalog();
      const saved = localStorage.getItem(LABS_KEY);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
      localStorage.setItem(LABS_KEY, JSON.stringify(SEED_LABS));
    }
    return SEED_LABS;
  },

  async addLab(lab: Omit<Laboratory, 'id' | 'is_active'> & { is_active?: boolean }): Promise<Laboratory> {
    const newLab: Laboratory = {
      ...lab,
      organization: lab.organization?.trim() || 'ไม่ระบุองค์กร / มหาวิทยาลัย',
      id: `lab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      is_active: lab.is_active ?? true,
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('laboratories').insert([newLab]);
      if (error) {
        if (error.message.includes('organization')) {
          const { organization: _org, ...fallbackLab } = newLab;
          const retry = await supabase.from('laboratories').insert([fallbackLab]);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }
      await this.logSystemActivity({
        category: 'LAB_MANAGEMENT',
        action: 'สร้างห้องปฏิบัติการใหม่',
        organization: newLab.organization,
        target_label: `${newLab.lab_code} - ${newLab.name_th}`,
      });
      return newLab;
    }

    const labs = await this.getLabs();
    const updated = [...labs, newLab];
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
    await this.logSystemActivity({
      category: 'LAB_MANAGEMENT',
      action: 'สร้างห้องปฏิบัติการใหม่',
      organization: newLab.organization,
      target_label: `${newLab.lab_code} - ${newLab.name_th}`,
    });
    return newLab;
  },

  async createLabFromTemplate(params: {
    lab: Omit<Laboratory, 'id' | 'is_active'> & { is_active?: boolean };
    templateId?: string;
    ownerUserId?: string;
  }): Promise<{ lab: Laboratory; seededCount: number }> {
    const created = await this.addLab(params.lab);
    this.setActiveLabId(created.id);

    const starterChemicals = buildStarterChemicalsForLab(created.id, params.templateId);

    if (starterChemicals.length > 0) {
      if (getDatabaseMode() === 'cloud') {
        const { error } = await supabase.from('chemicals').insert(starterChemicals);
        if (error) {
          if (error.message.includes('min_quantity')) {
            const stripped = starterChemicals.map(({ min_quantity: _m, ...rest }: any) => rest);
            await supabase.from('chemicals').insert(stripped);
          } else {
            console.error('Supabase starter template chemicals insert error:', error.message);
          }
        }
      } else {
        const existingChems = await this.getChemicals();
        const updatedChems = [...starterChemicals, ...existingChems];
        if (typeof window !== 'undefined') {
          localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updatedChems));
        }
      }
    }

    if (params.ownerUserId) {
      const users = await this.getUsers();
      const ownerUser = users.find(u => u.id === params.ownerUserId);
      if (ownerUser && ownerUser.role === 'staff') {
        const mergedLabs = Array.from(new Set([...(ownerUser.assigned_lab_ids || []), created.id]));
        await this.updateUserRole(ownerUser.id, 'staff', mergedLabs);
        if (!ownerUser.organization && created.organization) {
          try {
            await this.updateUserProfile(ownerUser.id, ownerUser.email, { organization: created.organization });
          } catch (e) {}
        }
        if (typeof window !== 'undefined') {
          const raw = localStorage.getItem('chemSafeUser');
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (parsed.id === ownerUser.id) {
                localStorage.setItem(
                  'chemSafeUser',
                  JSON.stringify({
                    ...parsed,
                    assigned_lab_ids: mergedLabs,
                    organization: parsed.organization || created.organization || '',
                  })
                );
              }
            } catch (e) {}
          }
        }
      }
    }

    return { lab: created, seededCount: starterChemicals.length };
  },

  async applyTemplateToLab(labId: string, templateId: string): Promise<number> {
    if (!labId || !templateId || templateId === 'tpl-blank') return 0;
    const currentLabChemicals = await this.getChemicals(labId);
    const existingCas = new Set(currentLabChemicals.map(c => c.cas_number).filter(Boolean));
    const toInsert = buildStarterChemicalsForLab(labId, templateId, existingCas);
    if (toInsert.length === 0) return 0;

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('chemicals').insert(toInsert);
      if (error) {
        if (error.message.includes('min_quantity')) {
          const stripped = toInsert.map(({ min_quantity: _m, ...rest }: any) => rest);
          const retry = await supabase.from('chemicals').insert(stripped);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }
      return toInsert.length;
    }

    const allChems = await this.getChemicals();
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify([...toInsert, ...allChems]));
    }
    return toInsert.length;
  },

  async createLabByStaff(
    lab: Omit<Laboratory, 'id' | 'is_active'> & { is_active?: boolean },
    staffUserId?: string,
    templateId?: string
  ): Promise<Laboratory> {
    const res = await this.createLabFromTemplate({
      lab,
      templateId,
      ownerUserId: staffUserId,
    });
    return res.lab;
  },

  async updateLab(labId: string, updates: Partial<Laboratory>): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('laboratories').update(updates).eq('id', labId);
      if (error) {
        if (error.message.includes('organization')) {
          const { organization: _org, ...fallbackUpdates } = updates;
          const retry = await supabase.from('laboratories').update(fallbackUpdates).eq('id', labId);
          if (retry.error) throw new Error(retry.error.message);
          return;
        }
        throw new Error(error.message);
      }
      return;
    }

    const labs = await this.getLabs();
    const updated = labs.map(l => (l.id === labId ? { ...l, ...updates } : l));
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
  },

  async deleteLab(labId: string): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('laboratories').delete().eq('id', labId);
      if (error) throw new Error(error.message);
      return;
    }

    const labs = await this.getLabs();
    const updated = labs.filter(l => l.id !== labId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(LABS_KEY, JSON.stringify(updated));
    }
  },

  getActiveLabId(): string {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(ACTIVE_LAB_KEY) || (isMockDatabaseMode() ? 'lab-org-01' : '');
    }
    return isMockDatabaseMode() ? 'lab-org-01' : '';
  },

  setActiveLabId(labId: string): void {
    if (typeof window !== 'undefined') {
      if (labId) {
        localStorage.setItem(ACTIVE_LAB_KEY, labId);
      } else {
        localStorage.removeItem(ACTIVE_LAB_KEY);
      }
    }
  },

  // ==========================================
  // 2. USERS, AUTH & ACCOUNT PROVISIONING
  // ==========================================
  async getUsers(): Promise<UserAccount[]> {
    if (getDatabaseMode() === 'cloud') {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Supabase getUsers error:', error.message);
        return [];
      }
      return data || [];
    }

    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(USERS_KEY);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    }
    return SEED_USERS;
  },

  // Provision a Lab User or Staff account by Lab Owner (Staff) or Admin (Superadmin)
  async provisionLabUser(params: {
    email: string;
    full_name?: string;
    role: 'student' | 'staff';
    lab_ids: string[];
    temp_password: string;
    student_staff_id?: string;
    organization?: string;
    department?: string;
  }): Promise<{
    success: boolean;
    alreadyExisted?: boolean;
    user?: UserAccount;
    message?: string;
  }> {
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, message: 'กรุณาระบุอีเมลผู้ใช้งาน' };
    }

    const users = await this.getUsers();
    const existing = users.find(u => u.email.toLowerCase() === cleanEmail);

    if (existing) {
      if (existing.role === 'superadmin') {
        return { success: false, message: 'อีเมลนี้เป็นผู้ดูแลระบบส่วนกลางอยู่แล้ว' };
      }
      const mergedLabs = Array.from(new Set([...(existing.assigned_lab_ids || []), ...params.lab_ids]));
      await this.updateUserRole(existing.id, existing.role, mergedLabs);
      return {
        success: true,
        alreadyExisted: true,
        user: { ...existing, assigned_lab_ids: mergedLabs },
        message: 'พบบัญชีอีเมลนี้ในระบบแล้ว ระบบได้เพิ่มสิทธิ์เข้าใช้งานห้องปฏิบัติการนี้ให้ทันที (ใช้รหัสผ่านเดิมของผู้ใช้)',
      };
    }

    const salt = `salt_${Date.now()}`;
    const password_hash = await hashPassword(params.temp_password, salt);
    const defaultName = params.full_name?.trim() || cleanEmail.split('@')[0];

    const newUser: UserAccount = {
      id: `user-${Date.now()}`,
      email: cleanEmail,
      password_hash,
      salt,
      full_name: defaultName,
      role: params.role,
      status: 'active',
      student_staff_id: params.student_staff_id?.trim() || '',
      organization: params.organization?.trim() || '',
      department: params.department?.trim() || '',
      phone: '',
      assigned_lab_ids: params.lab_ids,
      must_change_password: true,
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('users').insert([newUser]);
      if (error) {
        if (error.message.includes('organization')) {
          const { organization: _org, ...fallbackUser } = newUser;
          const retry = await supabase.from('users').insert([fallbackUser]);
          if (retry.error) {
            return { success: false, message: `ไม่สามารถสร้างบัญชีได้: ${retry.error.message}` };
          }
        } else {
          return { success: false, message: `ไม่สามารถสร้างบัญชีได้: ${error.message}` };
        }
      }
      if (params.lab_ids.length > 0) {
        const members = params.lab_ids.map(labId => ({
          user_id: newUser.id,
          lab_id: labId,
          role_in_lab: params.role === 'staff' ? 'staff' : 'researcher',
        }));
        await supabase.from('lab_members').insert(members);
      }
      if (params.role === 'staff') {
        await this.logSystemActivity({
          category: 'OWNER_PROVISION',
          action: 'ออกบัญชีเจ้าของห้องแล็บ (Staff)',
          organization: newUser.organization,
          target_label: `${newUser.full_name} (${newUser.email})`,
        });
      }
      return { success: true, alreadyExisted: false, user: newUser };
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify([newUser, ...users]));
    }
    if (params.role === 'staff') {
      await this.logSystemActivity({
        category: 'OWNER_PROVISION',
        action: 'ออกบัญชีเจ้าของห้องแล็บ (Staff)',
        organization: newUser.organization,
        target_label: `${newUser.full_name} (${newUser.email})`,
      });
    }
    return { success: true, alreadyExisted: false, user: newUser };
  },

  async resetUserTempPassword(userId: string, tempPassword: string): Promise<void> {
    const salt = `salt_${Date.now()}`;
    const password_hash = await hashPassword(tempPassword, salt);
    const users = await this.getUsers();
    const target = users.find(u => u.id === userId);

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase
        .from('users')
        .update({ password_hash, salt, must_change_password: true, reset_requested_at: null })
        .eq('id', userId);
      if (error) {
        if (error.message.includes('reset_requested_at')) {
          const retry = await supabase
            .from('users')
            .update({ password_hash, salt, must_change_password: true })
            .eq('id', userId);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(error.message);
        }
      }
      if (target && target.role === 'staff') {
        await this.logSystemActivity({
          category: 'SECURITY_AUTH',
          action: 'ออกรหัสผ่านชั่วคราวใหม่ให้เจ้าของแล็บ',
          organization: target.organization,
          target_label: `${target.full_name} (${target.email})`,
        });
      }
      return;
    }

    const updated = users.map(u =>
      u.id === userId ? { ...u, password_hash, salt, must_change_password: true, reset_requested_at: null } : u
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }
    if (target && target.role === 'staff') {
      await this.logSystemActivity({
        category: 'SECURITY_AUTH',
        action: 'ออกรหัสผ่านชั่วคราวใหม่ให้เจ้าของแล็บ',
        organization: target.organization,
        target_label: `${target.full_name} (${target.email})`,
      });
    }
  },

  async removeUserFromLab(userId: string, labId: string): Promise<void> {
    const users = await this.getUsers();
    const target = users.find(u => u.id === userId);
    if (!target) return;

    const remainingLabs = (target.assigned_lab_ids || []).filter(id => id !== labId);

    if (getDatabaseMode() === 'cloud') {
      await supabase.from('users').update({ assigned_lab_ids: remainingLabs }).eq('id', userId);
      await supabase.from('lab_members').delete().eq('user_id', userId).eq('lab_id', labId);
      return;
    }

    const updated = users.map(u =>
      u.id === userId ? { ...u, assigned_lab_ids: remainingLabs } : u
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }
  },

  async loginUser(email: string, password: string): Promise<{ success: boolean; user?: UserAccount; message?: string }> {
    const isMock = isMockDatabaseMode();
    const users = await this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());

    if (!user) {
      return { success: false, message: 'ไม่พบบัญชีผู้ใช้นี้ในระบบ กรุณาติดต่อผู้ดูแลห้องปฏิบัติการเพื่อออกบัญชีเข้าใช้งาน' };
    }

    if (user.status === 'suspended') {
      return { success: false, message: 'บัญชีนี้ถูกระงับการใช้งานชั่วคราว กรุณาติดต่อผู้ดูแลระบบ' };
    }

    const salt = user.salt || 'chemsafe_salt';
    const check = await verifyPassword(password, salt, user.password_hash);

    // Legacy mock seed shortcut ONLY allowed in Mock/Demo mode, NEVER in Production Cloud mode
    const isMockSeedShortcut =
      isMock &&
      ((user.password_hash === '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918' && password === 'admin123') ||
        (user.password_hash === 'e6c2797f62c7f66a9a7a6c9d74945d81239c0e2a8b273b4e6b5d92131ef23f8b' && password === 'staff123') ||
        (user.password_hash === 'f0c4516353d2d46e2a22f36d1abf3d53e32e8b0e8b273b4e6b5d92131ef23a12' && password === 'student123'));

    if (!check.valid && !isMockSeedShortcut) {
      return { success: false, message: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' };
    }

    // Transparently upgrade legacy SHA-256 hashes (or mock shortcut) to PBKDF2-100k upon login
    if (check.needsUpgrade || (isMock && isMockSeedShortcut)) {
      const upgradedHash = await hashPassword(password, salt);
      user.password_hash = upgradedHash;
      if (getDatabaseMode() === 'cloud') {
        await supabase.from('users').update({ password_hash: upgradedHash, salt }).eq('id', user.id);
      } else if (typeof window !== 'undefined') {
        const updatedUsers = users.map(u => (u.id === user.id ? { ...u, password_hash: upgradedHash, salt } : u));
        localStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem(
        'chemSafeUser',
        JSON.stringify({
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          student_staff_id: user.student_staff_id || '',
          organization: user.organization || '',
          department: user.department || '',
          phone: user.phone || '',
          avatar_url: user.avatar_url || '',
          position_title: user.position_title || '',
          emergency_contact: user.emergency_contact || '',
          medical_allergy_note: user.medical_allergy_note || '',
          line_user_id: user.line_user_id || '',
          line_notify_enabled: user.line_notify_enabled !== false,
          assigned_lab_ids: user.assigned_lab_ids || [],
          must_change_password: Boolean(user.must_change_password),
        })
      );
    }

    return { success: true, user };
  },

  async updateUserRole(userId: string, newRole: UserRole, assignedLabs?: string[]): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const updatePayload: Record<string, any> = { role: newRole };
      if (assignedLabs !== undefined) {
        updatePayload.assigned_lab_ids = assignedLabs;
      }
      const { error } = await supabase.from('users').update(updatePayload).eq('id', userId);
      if (error) throw new Error(error.message);

      if (assignedLabs !== undefined) {
        await supabase.from('lab_members').delete().eq('user_id', userId);
        const members = assignedLabs.map(labId => ({
          user_id: userId,
          lab_id: labId,
          role_in_lab: newRole === 'staff' ? 'staff' : 'researcher',
        }));
        if (members.length > 0) {
          await supabase.from('lab_members').insert(members);
        }
      }
      return;
    }

    const users = await this.getUsers();
    const updated = users.map(u =>
      u.id === userId
        ? {
            ...u,
            role: newRole,
            assigned_lab_ids: assignedLabs !== undefined ? assignedLabs : u.assigned_lab_ids,
          }
        : u
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    }
  },

  async updateUserStatus(userId: string, newStatus: UserStatus): Promise<void> {
    const users = await this.getUsers();
    const target = users.find(u => u.id === userId);

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('users').update({ status: newStatus }).eq('id', userId);
      if (error) throw new Error(error.message);
    } else {
      const updated = users.map(u => (u.id === userId ? { ...u, status: newStatus } : u));
      if (typeof window !== 'undefined') {
        localStorage.setItem(USERS_KEY, JSON.stringify(updated));
      }
    }

    if (target && target.role === 'staff') {
      await this.logSystemActivity({
        category: 'ACCOUNT_STATUS',
        action: newStatus === 'suspended' ? 'ระงับสิทธิ์บัญชีเจ้าของแล็บ' : 'เปิดใช้งานบัญชีเจ้าของแล็บอีกครั้ง',
        organization: target.organization,
        target_label: `${target.full_name} (${target.email})`,
      });
    }
  },

  async changeUserPasswordSecurely(params: {
    userId: string;
    email: string;
    currentPassword: string;
    newPassword: string;
  }): Promise<{ success: boolean; message?: string }> {
    if (!params.currentPassword) {
      return { success: false, message: 'กรุณากรอกรหัสผ่านปัจจุบันเพื่อยืนยันตัวตนก่อนเปลี่ยนรหัสผ่าน' };
    }
    if (params.currentPassword === params.newPassword) {
      return { success: false, message: 'รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านปัจจุบัน' };
    }
    const strength = evaluatePasswordStrength(params.newPassword);
    if (!strength.valid) {
      return { success: false, message: strength.errorMessage };
    }

    const users = await this.getUsers();
    const target = users.find(
      u => u.id === params.userId || u.email.toLowerCase() === params.email.trim().toLowerCase()
    );
    if (!target) {
      return { success: false, message: 'ไม่พบบัญชีผู้ใช้ในระบบ' };
    }

    const isMock = isMockDatabaseMode();
    const salt = target.salt || 'chemsafe_salt';
    const check = await verifyPassword(params.currentPassword, salt, target.password_hash);
    const isMockSeedShortcut =
      isMock &&
      ((target.password_hash === '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918' &&
        params.currentPassword === 'admin123') ||
        (target.password_hash === 'e6c2797f62c7f66a9a7a6c9d74945d81239c0e2a8b273b4e6b5d92131ef23f8b' &&
          params.currentPassword === 'staff123') ||
        (target.password_hash === 'f0c4516353d2d46e2a22f36d1abf3d53e32e8b0e8b273b4e6b5d92131ef23a12' &&
          params.currentPassword === 'student123'));

    if (!check.valid && !isMockSeedShortcut) {
      return { success: false, message: 'รหัสผ่านปัจจุบันไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' };
    }

    const freshSalt = `salt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const freshHash = await hashPassword(params.newPassword, freshSalt);
    await this.updateUserProfile(target.id, target.email, {
      password_hash: freshHash,
      salt: freshSalt,
      must_change_password: false,
      reset_requested_at: null,
    });

    return { success: true };
  },

  async completePasswordResetByEmailOtp(
    email: string,
    newPassword: string
  ): Promise<{ success: boolean; message?: string }> {
    const strength = evaluatePasswordStrength(newPassword);
    if (!strength.valid) {
      return { success: false, message: strength.errorMessage };
    }

    const users = await this.getUsers();
    const target = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!target) {
      return { success: false, message: 'ไม่พบบัญชีอีเมลนี้ในระบบ' };
    }

    const freshSalt = `salt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const freshHash = await hashPassword(newPassword, freshSalt);
    await this.updateUserProfile(target.id, target.email, {
      password_hash: freshHash,
      salt: freshSalt,
      must_change_password: false,
      reset_requested_at: null,
    });

    if (target.role === 'staff' || target.role === 'superadmin') {
      await this.logSystemActivity({
        category: 'SECURITY_AUTH',
        action: 'รีเซ็ตรหัสผ่านสำเร็จผ่านระบบยืนยัน OTP ทางอีเมล',
        organization: target.organization,
        target_label: `${target.full_name} (${target.email})`,
        actorOverride: { email: target.email, role: target.role },
      });
    }

    return { success: true };
  },

  async requestInAppPasswordReset(
    email: string,
    note?: string
  ): Promise<{ success: boolean; message: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const users = await this.getUsers();
    const target = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!target) {
      return {
        success: false,
        message: 'ไม่พบบัญชีอีเมลนี้ในระบบ กรุณาตรวจสอบอีเมลหรือติดต่อผู้ดูแลห้องปฏิบัติการ',
      };
    }
    if (target.role === 'superadmin') {
      return {
        success: false,
        message: 'บัญชีแอดมินระบบส่วนกลาง กรุณาใช้ระบบยืนยันรหัส OTP ทางอีเมลในการรีเซ็ตรหัสผ่าน',
      };
    }

    const nowIso = new Date().toISOString();
    await this.updateUserProfile(target.id, target.email, {
      reset_requested_at: nowIso,
    });

    if (target.role === 'staff') {
      await this.createTicket({
        user_id: target.id,
        user_name: target.full_name,
        user_email: target.email,
        user_role: 'staff',
        category: 'password_reset',
        subject: `คำขอรีเซ็ตรหัสผ่านเจ้าของห้องแล็บ (${target.organization || target.email})`,
        message: note?.trim()
          ? `ผู้ดูแลแล็บส่งคำขอรีเซ็ตรหัสผ่าน: ${note.trim()}`
          : 'เจ้าของห้องปฏิบัติการแจ้งลืมรหัสผ่าน กรุณากดปุ่ม "รีเซ็ตรหัสชั่วคราว" ในแท็บบัญชีเจ้าของห้องแล็บแล้วส่งรหัสให้ผู้ใช้',
      });
      await this.logSystemActivity({
        category: 'SECURITY_AUTH',
        action: 'เจ้าของห้องแล็บส่งคำขอรีเซ็ตรหัสผ่านถึงแอดมิน',
        organization: target.organization,
        target_label: `${target.full_name} (${target.email})`,
        actorOverride: { email: target.email, role: 'staff' },
      });
      return {
        success: true,
        message:
          'ส่งคำขอรีเซ็ตรหัสผ่านไปยังผู้ดูแลระบบส่วนกลาง (Admin) เรียบร้อยแล้ว แอดมินจะออกรหัสผ่านชั่วคราวใหม่ให้คุณ',
      };
    }

    return {
      success: true,
      message:
        'ส่งแจ้งเตือนคำขอรีเซ็ตรหัสผ่านไปยังเจ้าของห้องปฏิบัติการที่คุณสังกัดเรียบร้อยแล้ว เจ้าของแล็บจะเห็นป้ายแจ้งเตือนและออกรหัสชั่วคราวใหม่ให้คุณได้ทันที',
    };
  },

  async updateUserProfile(
    userId: string,
    email: string,
    updates: Partial<
      Pick<
        UserAccount,
        | 'full_name'
        | 'student_staff_id'
        | 'organization'
        | 'department'
        | 'phone'
        | 'avatar_url'
        | 'position_title'
        | 'emergency_contact'
        | 'medical_allergy_note'
        | 'line_user_id'
        | 'line_notify_enabled'
        | 'password_hash'
        | 'salt'
        | 'must_change_password'
        | 'reset_requested_at'
      >
    >
  ): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('users').update(updates).eq('id', userId);
      if (error) {
        const optionalCols = [
          'organization',
          'reset_requested_at',
          'avatar_url',
          'position_title',
          'emergency_contact',
          'medical_allergy_note',
          'line_user_id',
          'line_notify_enabled',
        ];
        if (optionalCols.some(col => error.message.includes(col))) {
          const fallbackUpdates: Record<string, any> = { ...updates };
          for (const col of optionalCols) {
            delete fallbackUpdates[col];
          }
          if (Object.keys(fallbackUpdates).length > 0) {
            const retry = await supabase.from('users').update(fallbackUpdates).eq('id', userId);
            if (retry.error) throw new Error(retry.error.message);
          }
        } else {
          throw new Error(error.message);
        }
      }
    } else {
      const users = await this.getUsers();
      const updated = users.map(u =>
        u.id === userId || u.email.toLowerCase() === email.toLowerCase() ? { ...u, ...updates } : u
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem(USERS_KEY, JSON.stringify(updated));
      }
    }

    if (typeof window !== 'undefined') {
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
  async getMasterChemicalTemplates(): Promise<ChemicalItem[]> {
    return getPublicReferenceChemicals();
  },

  async getChemicals(
    labId?: string
  ): Promise<(ChemicalItem & { lab_id?: string; expire_date?: string; lot_no?: string })[]> {
    if (getDatabaseMode() === 'cloud') {
      let q = supabase.from('chemicals').select('*').order('created_at', { ascending: false });
      if (labId && labId !== 'all') {
        q = q.eq('lab_id', labId);
      }
      const { data, error } = await q;
      if (error) {
        console.error('Supabase getChemicals error:', error.message);
        return [];
      }
      return data || [];
    }

    let items: any[] = [];
    if (typeof window !== 'undefined') {
      ensureCleanLocalCatalog();
      const saved = localStorage.getItem(CHEMICALS_KEY);
      if (saved) {
        try {
          items = JSON.parse(saved);
        } catch (e) {}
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

  async addChemical(chem: Omit<ChemicalItem, 'id'> & { lab_id: string }): Promise<any> {
    const newChem = { ...chem, id: `chem-${Date.now()}` };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('chemicals').insert([newChem]);
      if (error) {
        if (error.message.includes('min_quantity')) {
          const { min_quantity: _m, ...stripped } = newChem as any;
          const retry = await supabase.from('chemicals').insert([stripped]);
          if (retry.error) throw new Error(retry.error.message);
          return newChem;
        }
        throw new Error(error.message);
      }
      return newChem;
    }

    const items = await this.getChemicals();
    const updated = [newChem, ...items];
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
    return newChem;
  },

  async updateChemical(id: string, updates: Partial<ChemicalItem> & { lab_id?: string }): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('chemicals').update(updates).eq('id', id);
      if (error) {
        if (error.message.includes('min_quantity')) {
          const { min_quantity: _m, ...stripped } = updates as any;
          if (Object.keys(stripped).length > 0) {
            const retry = await supabase.from('chemicals').update(stripped).eq('id', id);
            if (retry.error) throw new Error(retry.error.message);
          }
          return;
        }
        throw new Error(error.message);
      }
      return;
    }

    const items = await this.getChemicals();
    const updated = items.map(c => (c.id === id ? { ...c, ...updates } : c));
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
  },

  async deleteChemical(id: string): Promise<void> {
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('chemicals').delete().eq('id', id);
      if (error) throw new Error(error.message);
      return;
    }

    const items = await this.getChemicals();
    const updated = items.filter(c => c.id !== id);
    if (typeof window !== 'undefined') {
      localStorage.setItem(CHEMICALS_KEY, JSON.stringify(updated));
    }
  },

  // ==========================================
  // 4. REQUISITIONS (ระบบขอเบิก-อนุมัติสารเคมี)
  // ==========================================
  async getRequisitions(labId?: string): Promise<RequisitionItem[]> {
    if (getDatabaseMode() === 'cloud') {
      let q = supabase.from('requisitions').select('*').order('created_at', { ascending: false });
      if (labId && labId !== 'all') {
        q = q.eq('lab_id', labId);
      }
      const { data, error } = await q;
      if (error) {
        console.error('Supabase getRequisitions error:', error.message);
        return [];
      }
      return data || [];
    }

    let reqs: RequisitionItem[] = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(REQUISITIONS_KEY);
      if (saved) {
        try {
          reqs = JSON.parse(saved);
        } catch (e) {}
      } else {
        reqs = SEED_REQUISITIONS;
        localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(SEED_REQUISITIONS));
      }
    } else {
      reqs = SEED_REQUISITIONS;
    }

    if (labId && labId !== 'all') {
      return reqs.filter(r => r.lab_id === labId);
    }
    return reqs;
  },

  // Helper: Send LINE OA Flex Message alert to active Lab Owners (Staff) of a specific lab
  async notifyLabStaffViaLine(
    labId: string | undefined,
    buildPayload: (labLabel: string) => {
      badge: string;
      badgeColor: 'emerald' | 'amber' | 'red' | 'blue' | 'purple';
      title: string;
      details: string[];
    }
  ): Promise<void> {
    if (!labId) return;
    try {
      const [users, labs] = await Promise.all([this.getUsers(), this.getLabs()]);
      const lab = labs.find(l => l.id === labId);
      const labLabel = lab ? `${lab.lab_code} (${lab.name_th})` : labId;
      const eligibleStaff = users.filter(
        u =>
          u.role === 'staff' &&
          u.status !== 'suspended' &&
          Array.isArray(u.assigned_lab_ids) &&
          u.assigned_lab_ids.includes(labId) &&
          u.line_notify_enabled !== false
      );
      const base = buildPayload(labLabel);

      if (eligibleStaff.length === 0) {
        if (isMockDatabaseMode()) {
          void dispatchLineOaAlert({
            recipientName: `ผู้ดูแลแล็บ ${labLabel}`,
            ...base,
          });
        }
        return;
      }

      const linkedStaff = eligibleStaff.filter(s => Boolean(s.line_user_id?.trim()));
      if (linkedStaff.length > 0) {
        for (const staff of linkedStaff) {
          void dispatchLineOaAlert({
            toLineUserId: staff.line_user_id,
            recipientName: staff.full_name,
            ...base,
          });
        }
      } else if (isMockDatabaseMode()) {
        // In Demo mode without a real LINE User ID yet, show 1 clean preview card for the lab owner
        void dispatchLineOaAlert({
          recipientName: eligibleStaff[0].full_name,
          ...base,
        });
      }
    } catch (e) {}
  },

  async createRequisition(
    data: Omit<RequisitionItem, 'id' | 'requisition_no' | 'status' | 'created_at'>
  ): Promise<RequisitionItem> {
    const reqs = await this.getRequisitions();
    const newReq: RequisitionItem = {
      ...data,
      requester_id: data.requester_id || (null as any),
      id: `req-${Date.now()}`,
      requisition_no: `REQ-${new Date().getFullYear()}-${String(reqs.length + 1).padStart(3, '0')}`,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('requisitions').insert([newReq]);
      if (error) throw new Error(error.message);
    } else {
      const updated = [newReq, ...reqs];
      if (typeof window !== 'undefined') {
        localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(updated));
      }
    }

    void this.notifyLabStaffViaLine(newReq.lab_id, labLabel => ({
      badge: 'คำขอเบิกสารเคมีใหม่',
      badgeColor: 'blue',
      title: `${newReq.chemical_name} (${newReq.amount_requested} ${newReq.unit})`,
      details: [
        `เลขที่ใบเบิก: ${newReq.requisition_no}`,
        `ห้องปฏิบัติการ: ${labLabel}`,
        `ผู้ขอเบิก: ${newReq.requester_name}`,
        `วัตถุประสงค์: ${newReq.purpose}`,
      ],
    }));

    return newReq;
  },

  async updateRequisitionStatus(
    reqId: string,
    status: RequisitionStatus,
    approverName?: string,
    rejectionReason?: string
  ): Promise<void> {
    const reqs = await this.getRequisitions();
    const targetReq = reqs.find(r => r.id === reqId);
    if (!targetReq) return;

    const updates: Partial<RequisitionItem> = {
      status,
      approved_by: approverName || targetReq.approved_by,
      rejection_reason: rejectionReason,
      updated_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('requisitions').update(updates).eq('id', reqId);
      if (error) throw new Error(error.message);
    } else {
      const updatedList = reqs.map(r => (r.id === reqId ? { ...r, ...updates } : r));
      if (typeof window !== 'undefined') {
        localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(updatedList));
      }
    }

    if (status === 'dispensed') {
      await this.deductStock(
        targetReq.chemical_id,
        targetReq.amount_requested,
        `${targetReq.requester_name} (อนุมัติโดย: ${approverName || 'เจ้าหน้าที่'})`,
        `[ใบเบิก ${targetReq.requisition_no}] ${targetReq.purpose}`,
        targetReq.lab_id
      );
    }

    if (status === 'approved' || status === 'dispensed' || status === 'rejected') {
      void (async () => {
        try {
          const users = await this.getUsers();
          const requester = users.find(
            u =>
              (targetReq.requester_id && u.id === targetReq.requester_id) ||
              u.email.toLowerCase() === String(targetReq.requester_email || '').toLowerCase()
          );
          if (requester && requester.line_notify_enabled === false) return;

          const statusMeta =
            status === 'approved'
              ? {
                  badge: 'อนุมัติคำขอเบิกสารแล้ว',
                  badgeColor: 'emerald' as const,
                  title: `${targetReq.chemical_name} (${targetReq.amount_requested} ${targetReq.unit})`,
                }
              : status === 'dispensed'
              ? {
                  badge: 'จ่ายสารและตัดสต็อกแล้ว',
                  badgeColor: 'emerald' as const,
                  title: `รับสาร ${targetReq.chemical_name} เรียบร้อย`,
                }
              : {
                  badge: 'ไม่อนุมัติคำขอเบิกสาร',
                  badgeColor: 'red' as const,
                  title: `ปฏิเสธใบเบิก ${targetReq.requisition_no}`,
                };

          const details = [
            `เลขที่ใบเบิก: ${targetReq.requisition_no}`,
            `สารเคมี: ${targetReq.chemical_name} (${targetReq.amount_requested} ${targetReq.unit})`,
            `ผู้ดำเนินการ: ${approverName || 'ผู้ดูแลห้องปฏิบัติการ'}`,
          ];
          if (status === 'rejected' && rejectionReason) {
            details.push(`เหตุผล: ${rejectionReason}`);
          }

          await dispatchLineOaAlert({
            toLineUserId: requester?.line_user_id,
            recipientName: requester?.full_name || targetReq.requester_name,
            ...statusMeta,
            details,
          });
        } catch (e) {}
      })();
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
      lab_id: labId || chem.lab_id || null,
      chemical_id: chemId,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount: `-${amount}`,
      unit: chem.unit,
      action_by: userEmail || 'ผู้ดูแลห้องปฏิบัติการ',
      purpose,
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('usage_logs').insert([newLog]);
      if (error) console.error('Supabase log insert error:', error.message);
    } else if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      const logs = savedLogs ? JSON.parse(savedLogs) : [];
      localStorage.setItem(USAGE_LOGS_KEY, JSON.stringify([newLog, ...logs]));
    }

    const minQty = getEffectiveMinQuantity(chem);
    if (newQty <= minQty) {
      void this.notifyLabStaffViaLine(labId || chem.lab_id, labLabel => ({
        badge: newQty === 0 ? 'สารเคมีหมดสต็อก (Out of Stock)' : 'เตือนสต็อกสารเคมีต่ำ (Low Stock)',
        badgeColor: newQty === 0 ? 'red' : 'amber',
        title: `${chem.name_th} (${chem.formula})`,
        details: [
          `ห้องปฏิบัติการ: ${labLabel}`,
          `คงเหลือปัจจุบัน: ${newQty.toLocaleString()} ${chem.unit} (เกณฑ์ขั้นต่ำ ${minQty.toLocaleString()} ${chem.unit})`,
          `ตำแหน่งตู้เก็บ: ${chem.storage_location}`,
        ],
      }));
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
      lab_id: labId || chem.lab_id || null,
      chemical_id: chemId,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount: `+${amount}`,
      unit: chem.unit,
      action_by: userEmail || 'ผู้ดูแลห้องปฏิบัติการ',
      purpose: `[เติมสารเข้าคลัง] ${note}`,
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('usage_logs').insert([newLog]);
      if (error) console.error('Supabase restock log error:', error.message);
      return { success: true, newQuantity: newQty };
    }

    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      const logs = savedLogs ? JSON.parse(savedLogs) : [];
      localStorage.setItem(USAGE_LOGS_KEY, JSON.stringify([newLog, ...logs]));
    }

    return { success: true, newQuantity: newQty };
  },

  async disposeChemical(
    chemId: string,
    reason: string,
    note: string,
    userEmail: string,
    labId?: string
  ): Promise<{ success: boolean; disposedAmount: number }> {
    const items = await this.getChemicals();
    const chem = items.find(c => c.id === chemId);
    if (!chem) throw new Error('ไม่พบข้อมูลสารเคมีที่ต้องการตัดจำหน่าย');

    const disposedAmount = chem.quantity || 0;
    await this.updateChemical(chemId, { quantity: 0 });

    const newLog = {
      id: `log-${Date.now()}`,
      lab_id: labId || chem.lab_id || null,
      chemical_id: chemId,
      chemical_name: chem.name_th,
      chemical_formula: chem.formula,
      amount: `-${disposedAmount} (ตัดจำหน่าย)`,
      unit: chem.unit,
      action_by: userEmail || 'ผู้ดูแลห้องปฏิบัติการ',
      purpose: `[ตัดจำหน่ายของเสียเคมี: ${reason}] ${note?.trim() || 'ส่งกำจัดของเสียอันตรายตามข้อกำหนด GHS'}`,
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('usage_logs').insert([newLog]);
      if (error) console.error('Supabase dispose log error:', error.message);
      return { success: true, disposedAmount };
    }

    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      const logs = savedLogs ? JSON.parse(savedLogs) : [];
      localStorage.setItem(USAGE_LOGS_KEY, JSON.stringify([newLog, ...logs]));
    }

    return { success: true, disposedAmount };
  },

  async getUsageLogs(labId?: string): Promise<any[]> {
    if (getDatabaseMode() === 'cloud') {
      let q = supabase.from('usage_logs').select('*').order('created_at', { ascending: false });
      if (labId && labId !== 'all') {
        q = q.eq('lab_id', labId);
      }
      const { data, error } = await q;
      if (error) {
        console.error('Supabase getUsageLogs error:', error.message);
        return [];
      }
      return data || [];
    }

    let logs: any[] = [];
    if (typeof window !== 'undefined') {
      const savedLogs = localStorage.getItem(USAGE_LOGS_KEY);
      if (savedLogs) {
        try {
          logs = JSON.parse(savedLogs);
        } catch (e) {}
      }
    }
    if (labId && labId !== 'all') {
      return logs.filter(l => l.lab_id === labId);
    }
    return logs;
  },

  // ==========================================
  // 5B. LAB INCIDENT & SPILL REPORTS (รายงานอุบัติเหตุ / สารเคมีรั่วไหลในห้องแล็บ)
  // Scoped strictly to each lab's assigned members & owners (never exposed to Guest or Superadmin)
  // ==========================================
  async getIncidentReports(labId?: string): Promise<LabIncidentReport[]> {
    if (getDatabaseMode() === 'cloud') {
      let q = supabase.from('incident_reports').select('*').order('created_at', { ascending: false });
      if (labId && labId !== 'all') {
        q = q.eq('lab_id', labId);
      }
      const { data, error } = await q;
      if (error) {
        console.error('Supabase getIncidentReports error:', error.message);
        return [];
      }
      return data || [];
    }

    let reports: LabIncidentReport[] = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(INCIDENTS_KEY);
      if (saved) {
        try {
          reports = JSON.parse(saved);
        } catch (e) {}
      }
    }
    if (labId && labId !== 'all') {
      return reports.filter(r => r.lab_id === labId);
    }
    return reports;
  },

  async createIncidentReport(
    data: Omit<LabIncidentReport, 'id' | 'incident_no' | 'status' | 'created_at'>
  ): Promise<LabIncidentReport> {
    const existing = await this.getIncidentReports();
    const newReport: LabIncidentReport = {
      ...data,
      id: `inc-${Date.now()}`,
      incident_no: `INC-${new Date().getFullYear()}-${String(existing.length + 1).padStart(3, '0')}`,
      status: 'open',
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('incident_reports').insert([newReport]);
      if (error) throw new Error(error.message);
    } else if (typeof window !== 'undefined') {
      localStorage.setItem(INCIDENTS_KEY, JSON.stringify([newReport, ...existing]));
    }

    const severityLabel =
      newReport.severity === 'critical'
        ? 'วิกฤต (Critical)'
        : newReport.severity === 'high'
        ? 'รุนแรง (High)'
        : newReport.severity === 'medium'
        ? 'ปานกลาง (Medium)'
        : 'เล็กน้อย (Low)';

    void this.notifyLabStaffViaLine(newReport.lab_id, labLabel => ({
      badge: `🚨 แจ้งเหตุฉุกเฉินในแล็บ • ${severityLabel}`,
      badgeColor: newReport.severity === 'low' ? 'amber' : 'red',
      title: `${newReport.chemical_name ? `[${newReport.chemical_name}] ` : ''}${newReport.description.slice(0, 80)}`,
      details: [
        `รหัสเหตุการณ์: ${newReport.incident_no}`,
        `ห้องปฏิบัติการ: ${labLabel}`,
        `จุดเกิดเหตุ: ${newReport.location_detail}`,
        `ผู้แจ้งเหตุ: ${newReport.reporter_name} (${newReport.reporter_email})`,
      ],
    }));

    return newReport;
  },

  async resolveIncidentReport(
    incidentId: string,
    resolutionNote: string,
    resolverName: string,
    status: IncidentStatus = 'resolved'
  ): Promise<void> {
    const resolvedAt = new Date().toISOString();
    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase
        .from('incident_reports')
        .update({
          status,
          resolution_note: resolutionNote,
          resolved_by: resolverName,
          resolved_at: resolvedAt,
        })
        .eq('id', incidentId);
      if (error) throw new Error(error.message);
      return;
    }

    const existing = await this.getIncidentReports();
    const updated = existing.map(r =>
      r.id === incidentId
        ? {
            ...r,
            status,
            resolution_note: resolutionNote,
            resolved_by: resolverName,
            resolved_at: resolvedAt,
          }
        : r
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(INCIDENTS_KEY, JSON.stringify(updated));
    }
  },

  // ==========================================
  // 6. HELPDESK & SUPPORT TICKETS
  // ==========================================
  async getTickets(filter?: { user_id?: string; status?: string }): Promise<any[]> {
    if (getDatabaseMode() === 'cloud') {
      let q = supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
      if (filter?.user_id) q = q.eq('user_id', filter.user_id);
      if (filter?.status && filter.status !== 'all') q = q.eq('status', filter.status);
      const { data, error } = await q;
      if (error) {
        console.error('Supabase getTickets error:', error.message);
        return [];
      }
      return data || [];
    }

    let tickets: any[] = [];
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(TICKETS_KEY);
      if (saved) {
        try {
          tickets = JSON.parse(saved);
        } catch (e) {}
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
      user_id: data.user_id || null,
      lab_id: data.lab_id || null,
      id: `tck-${Date.now()}`,
      ticket_no: `TCK-${new Date().getFullYear()}-${String(tickets.length + 1).padStart(3, '0')}`,
      status: 'open',
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase.from('support_tickets').insert([newTicket]);
      if (error) throw new Error(error.message);
      return newTicket;
    }

    const updated = [newTicket, ...tickets];
    if (typeof window !== 'undefined') {
      localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
    }
    return newTicket;
  },

  async updateTicketResponse(
    ticketId: string,
    response: string,
    responderName: string,
    status: any = 'resolved'
  ): Promise<void> {
    const updatedAt = new Date().toISOString();

    if (getDatabaseMode() === 'cloud') {
      const { error } = await supabase
        .from('support_tickets')
        .update({
          admin_response: response,
          responded_by: responderName,
          status,
          updated_at: updatedAt,
        })
        .eq('id', ticketId);
      if (error) throw new Error(error.message);
      return;
    }

    const tickets = await this.getTickets();
    const updated = tickets.map(t =>
      t.id === ticketId
        ? {
            ...t,
            admin_response: response,
            responded_by: responderName,
            status,
            updated_at: updatedAt,
          }
        : t
    );
    if (typeof window !== 'undefined') {
      localStorage.setItem(TICKETS_KEY, JSON.stringify(updated));
    }
  },

  // ==========================================
  // 7. BACK-OFFICE SYSTEM ACTIVITY LOGS (Superadmin Only — No Private Lab Stock)
  // ==========================================
  async logSystemActivity(params: {
    category: SystemActivityCategory;
    action: string;
    organization?: string;
    target_label: string;
    actorOverride?: { email: string; role: UserRole };
  }): Promise<void> {
    const actor = params.actorOverride || getCurrentActor();
    const entry: SystemActivityLog = {
      id: `syslog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: params.category,
      action: params.action,
      actor_email: actor.email,
      actor_role: actor.role,
      organization: params.organization || '',
      target_label: params.target_label,
      created_at: new Date().toISOString(),
    };

    if (getDatabaseMode() === 'cloud') {
      try {
        await supabase.from('system_logs').insert([entry]);
      } catch (e) {}
      return;
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(SYSTEM_LOGS_KEY);
        const existing: SystemActivityLog[] = raw ? JSON.parse(raw) : [];
        localStorage.setItem(SYSTEM_LOGS_KEY, JSON.stringify([entry, ...existing].slice(0, 300)));
      } catch (e) {}
    }
  },

  async getSystemLogs(): Promise<SystemActivityLog[]> {
    if (getDatabaseMode() === 'cloud') {
      const { data, error } = await supabase
        .from('system_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) {
        return [];
      }
      return data || [];
    }

    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(SYSTEM_LOGS_KEY);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
      const initialDemoLogs: SystemActivityLog[] = [
        {
          id: 'syslog-seed-01',
          category: 'LAB_MANAGEMENT',
          action: 'ลงทะเบียนองค์กรและห้องปฏิบัติการเริ่มต้นในระบบ',
          actor_email: 'superadmin@chemsafe.com',
          actor_role: 'superadmin',
          organization: 'มหาวิทยาลัยรังสิต (RSU)',
          target_label: 'LAB-ORG-01, LAB-ANA-02',
          created_at: '2026-01-05T09:00:00.000Z',
        },
        {
          id: 'syslog-seed-02',
          category: 'OWNER_PROVISION',
          action: 'แต่งตั้งบัญชีเจ้าของห้องปฏิบัติการ (Staff)',
          actor_email: 'superadmin@chemsafe.com',
          actor_role: 'superadmin',
          organization: 'มหาวิทยาลัยรังสิต (RSU)',
          target_label: 'ดร. สมชาย มุ่งมั่น (staff.somchai@chemsafe.com)',
          created_at: '2026-01-10T10:30:00.000Z',
        },
      ];
      localStorage.setItem(SYSTEM_LOGS_KEY, JSON.stringify(initialDemoLogs));
      return initialDemoLogs;
    }
    return [];
  },

  // ==========================================
  // 8. MOCK DATA RESET UTILITY (Test / Demo Only)
  // ==========================================
  resetMockData(): void {
    if (typeof window === 'undefined' || !isMockDatabaseMode()) return;
    localStorage.setItem(LABS_KEY, JSON.stringify(SEED_LABS));
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    localStorage.setItem(CHEMICALS_KEY, JSON.stringify(BIG_CHEMICAL_CATALOG));
    localStorage.setItem(REQUISITIONS_KEY, JSON.stringify(SEED_REQUISITIONS));
    localStorage.setItem(TICKETS_KEY, JSON.stringify(SEED_TICKETS));
    localStorage.removeItem(USAGE_LOGS_KEY);
    localStorage.removeItem(SYSTEM_LOGS_KEY);
    localStorage.removeItem(INCIDENTS_KEY);
    localStorage.setItem(ACTIVE_LAB_KEY, SEED_LABS[0].id);
    localStorage.setItem(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
  },
};
