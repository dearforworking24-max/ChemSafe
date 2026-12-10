import { ChemicalItem } from '../chemical-engine';
export type { ChemicalItem };

export type UserRole = 'superadmin' | 'staff' | 'student' | 'guest';
export type UserStatus = 'active' | 'pending' | 'suspended';
export type RequisitionStatus = 'pending' | 'approved' | 'rejected' | 'dispensed';

export interface UserAccount {
  id: string;
  email: string;
  password_hash: string;
  salt: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  student_staff_id: string;
  organization?: string;
  department: string;
  phone?: string;
  avatar_url?: string;
  position_title?: string;
  emergency_contact?: string;
  medical_allergy_note?: string;
  line_user_id?: string;
  line_notify_enabled?: boolean;
  assigned_lab_ids?: string[];
  must_change_password?: boolean;
  reset_requested_at?: string | null;
  created_at: string;
}

export interface Laboratory {
  id: string;
  lab_code: string;
  name_th: string;
  name_en: string;
  organization?: string;
  building: string;
  room_number: string;
  department: string;
  description: string;
  is_active: boolean;
  passcode?: string;
}

export interface LabTemplate {
  id: string;
  code_prefix: string;
  badge: string;
  name_th: string;
  name_en: string;
  default_building: string;
  default_department: string;
  description: string;
  color_theme: 'emerald' | 'blue' | 'purple' | 'amber' | 'teal' | 'slate';
  source_lab_id?: string;
  cas_whitelist?: string[];
}

export interface RequisitionItem {
  id: string;
  requisition_no: string;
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
  status: RequisitionStatus;
  approved_by?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at?: string;
}

export type TicketCategory =
  | 'chemical_request'
  | 'safety_hazard'
  | 'lab_access'
  | 'system_issue'
  | 'password_reset'
  | 'other';
export type TicketStatus = 'open' | 'in_progress' | 'resolved';

export type SystemActivityCategory =
  | 'LAB_MANAGEMENT'
  | 'OWNER_PROVISION'
  | 'SECURITY_AUTH'
  | 'ACCOUNT_STATUS'
  | 'SUPPORT_TICKET';

export interface SystemActivityLog {
  id: string;
  category: SystemActivityCategory;
  action: string;
  actor_email: string;
  actor_role: UserRole;
  organization?: string;
  target_label: string;
  created_at: string;
}

export type IncidentType =
  | 'spill'
  | 'exposure'
  | 'fire_fume'
  | 'broken_container'
  | 'equipment_fault'
  | 'other';

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentStatus = 'open' | 'investigating' | 'resolved';

export interface LabIncidentReport {
  id: string;
  incident_no: string;
  lab_id: string;
  lab_name?: string;
  reporter_id?: string;
  reporter_name: string;
  reporter_email: string;
  incident_type: IncidentType;
  severity: IncidentSeverity;
  chemical_name?: string;
  location_detail: string;
  description: string;
  status: IncidentStatus;
  resolution_note?: string;
  resolved_by?: string;
  created_at: string;
  resolved_at?: string;
}

export interface SupportTicket {
  id: string;
  ticket_no: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: UserRole;
  lab_id?: string;
  lab_name?: string;
  category: TicketCategory;
  subject: string;
  message: string;
  status: TicketStatus;
  admin_response?: string;
  responded_by?: string;
  created_at: string;
  updated_at?: string;
}
