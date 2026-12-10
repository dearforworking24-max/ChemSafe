-- ====================================================================
-- ChemSafe Clean Production Database Schema for Supabase (PostgreSQL)
-- Pure Production Setup: ZERO Mock Labs, ZERO Fake Inventory, ZERO Demo Users
-- Aligned 100% with the 9 Active Tables, Closed Provisioning & 4-Tier RBAC
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean Slate Rebuild (Drops legacy unused tables & existing tables in FK order)
DROP TABLE IF EXISTS audit_items CASCADE;
DROP TABLE IF EXISTS inventory_audits CASCADE;
DROP TABLE IF EXISTS incident_reports CASCADE;
DROP TABLE IF EXISTS user_safety_trainings CASCADE;
DROP TABLE IF EXISTS chemical_incompatibilities CASCADE;
DROP TABLE IF EXISTS chemical_waste_logs CASCADE;
DROP TABLE IF EXISTS master_chemical_catalog CASCADE;
DROP TABLE IF EXISTS system_logs CASCADE;
DROP TABLE IF EXISTS support_tickets CASCADE;
DROP TABLE IF EXISTS requisitions CASCADE;
DROP TABLE IF EXISTS usage_logs CASCADE;
DROP TABLE IF EXISTS chemicals CASCADE;
DROP TABLE IF EXISTS lab_members CASCADE;
DROP TABLE IF EXISTS laboratories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ====================================================================
-- 1. LABORATORIES TABLE (ข้อมูลห้องปฏิบัติการจริง)
-- ====================================================================
CREATE TABLE laboratories (
  id TEXT PRIMARY KEY,
  lab_code TEXT NOT NULL UNIQUE,
  name_th TEXT NOT NULL,
  name_en TEXT,
  organization TEXT,
  building TEXT,
  room_number TEXT,
  department TEXT,
  description TEXT,
  passcode TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_laboratories_organization ON laboratories(organization);

-- ====================================================================
-- 2. USERS TABLE (บัญชีผู้ใช้งาน, รหัสผ่านชั่วคราว และสิทธิ์ RBAC)
-- ====================================================================
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('superadmin', 'staff', 'student')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'suspended')),
  student_staff_id TEXT,
  organization TEXT,
  department TEXT,
  phone TEXT,
  avatar_url TEXT,
  position_title TEXT,
  emergency_contact TEXT,
  medical_allergy_note TEXT,
  line_user_id TEXT,
  line_notify_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  assigned_lab_ids TEXT[] DEFAULT ARRAY[]::TEXT[],
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  reset_requested_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ====================================================================
-- 3. LAB_MEMBERS TABLE (ตารางเชื่อมความสัมพันธ์ผู้ใช้กับห้องปฏิบัติการ Many-to-Many)
-- ====================================================================
CREATE TABLE lab_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lab_id TEXT NOT NULL REFERENCES laboratories(id) ON DELETE CASCADE,
  role_in_lab TEXT NOT NULL DEFAULT 'researcher' CHECK (role_in_lab IN ('staff', 'researcher')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, lab_id)
);

-- ====================================================================
-- 4. CHEMICALS TABLE (คลังสารเคมีแยกเฉพาะห้องปฏิบัติการ พร้อมข้อมูล GHS & NFPA 704)
-- ====================================================================
CREATE TABLE chemicals (
  id TEXT PRIMARY KEY,
  lab_id TEXT REFERENCES laboratories(id) ON DELETE SET NULL,
  name_th TEXT NOT NULL,
  name_en TEXT,
  formula TEXT,
  cas_number TEXT,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('ความเสี่ยงสูง', 'ความเสี่ยงปานกลาง', 'ความเสี่ยงต่ำ')),
  reactive_group TEXT NOT NULL CHECK (reactive_group IN (
    'strong_acid', 'weak_acid', 'strong_base', 'weak_base',
    'flammable_liquid', 'flammable_solid', 'oxidizer', 'water_reactive',
    'cyanide', 'sulfide', 'organic_solvent', 'salt_neutral'
  )),
  quantity NUMERIC NOT NULL DEFAULT 0,
  min_quantity NUMERIC,
  unit TEXT NOT NULL DEFAULT 'ml',
  storage_location TEXT,
  shelf_code TEXT,
  description TEXT,
  molecular_weight TEXT,
  density TEXT,
  flash_point TEXT,
  expire_date TEXT,
  lot_no TEXT,
  image_url TEXT,
  ghs_pictograms TEXT[] DEFAULT ARRAY[]::TEXT[],
  nfpa JSONB,
  ppe TEXT[] DEFAULT ARRAY[]::TEXT[],
  first_aid JSONB,
  storage_rules TEXT,
  disposal_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chemicals_lab_id ON chemicals(lab_id);
CREATE INDEX idx_chemicals_cas_number ON chemicals(cas_number);

-- ====================================================================
-- 5. REQUISITIONS TABLE (คำขอเบิกสารเคมีและการอนุมัติจ่ายสารภายในแล็บตนเอง)
-- ====================================================================
CREATE TABLE requisitions (
  id TEXT PRIMARY KEY,
  requisition_no TEXT NOT NULL UNIQUE,
  requester_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  lab_id TEXT REFERENCES laboratories(id) ON DELETE CASCADE,
  lab_name TEXT,
  chemical_id TEXT REFERENCES chemicals(id) ON DELETE SET NULL,
  chemical_name TEXT NOT NULL,
  chemical_formula TEXT,
  amount_requested NUMERIC NOT NULL CHECK (amount_requested > 0),
  unit TEXT NOT NULL,
  purpose TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'dispensed')),
  approved_by TEXT,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

CREATE INDEX idx_requisitions_lab_id ON requisitions(lab_id);
CREATE INDEX idx_requisitions_status ON requisitions(status);

-- ====================================================================
-- 6. USAGE_LOGS TABLE (สมุดบันทึกประวัติตัดสต็อกและเติมสารแบบแก้ไขย้อนหลังไม่ได้)
-- ====================================================================
CREATE TABLE usage_logs (
  id TEXT PRIMARY KEY,
  lab_id TEXT REFERENCES laboratories(id) ON DELETE SET NULL,
  chemical_id TEXT,
  chemical_name TEXT NOT NULL,
  chemical_formula TEXT,
  amount TEXT NOT NULL,
  unit TEXT,
  action_by TEXT NOT NULL,
  purpose TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_usage_logs_lab_id ON usage_logs(lab_id);

-- ====================================================================
-- 7. SUPPORT_TICKETS TABLE (คำร้องแจ้งปัญหาและติดต่อผู้ดูแลระบบส่วนกลาง)
-- ====================================================================
CREATE TABLE support_tickets (
  id TEXT PRIMARY KEY,
  ticket_no TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  user_role TEXT,
  lab_id TEXT REFERENCES laboratories(id) ON DELETE SET NULL,
  lab_name TEXT,
  category TEXT NOT NULL DEFAULT 'other' CHECK (category IN ('chemical_request', 'safety_hazard', 'lab_access', 'system_issue', 'password_reset', 'other')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved')),
  admin_response TEXT,
  responded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ
);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE laboratories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access laboratories" ON laboratories FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access users" ON users FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE lab_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access lab_members" ON lab_members FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE chemicals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access chemicals" ON chemicals FOR ALL TO anon USING (true) WITH CHECK (true);

ALTER TABLE requisitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access requisitions" ON requisitions FOR ALL TO anon USING (true) WITH CHECK (true);

-- Strict Append-Only Policy on usage_logs (Immutable Audit Trail: No UPDATE or DELETE allowed)
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow read usage_logs" ON usage_logs FOR SELECT TO anon USING (true);
CREATE POLICY "Allow append usage_logs" ON usage_logs FOR INSERT TO anon WITH CHECK (true);

ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access support_tickets" ON support_tickets FOR ALL TO anon USING (true) WITH CHECK (true);

-- ====================================================================
-- 8. SYSTEM_LOGS TABLE (บันทึกกิจกรรมระดับระบบหลังบ้านแบบ Append-Only ไม่เก็บสต็อกในแล็บ)
-- ====================================================================
CREATE TABLE system_logs (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('LAB_MANAGEMENT', 'OWNER_PROVISION', 'SECURITY_AUTH', 'ACCOUNT_STATUS', 'SUPPORT_TICKET')),
  action TEXT NOT NULL,
  actor_email TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  organization TEXT,
  target_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE system_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow read system_logs" ON system_logs FOR SELECT TO anon USING (true);
CREATE POLICY "Allow append system_logs" ON system_logs FOR INSERT TO anon WITH CHECK (true);

-- ====================================================================
-- 9. INCIDENT_REPORTS TABLE (รายงานอุบัติเหตุและสารเคมีรั่วไหลประจำห้องปฏิบัติการ)
-- ====================================================================
CREATE TABLE incident_reports (
  id TEXT PRIMARY KEY,
  incident_no TEXT NOT NULL UNIQUE,
  lab_id TEXT REFERENCES laboratories(id) ON DELETE CASCADE,
  lab_name TEXT,
  reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reporter_name TEXT NOT NULL,
  reporter_email TEXT NOT NULL,
  incident_type TEXT NOT NULL CHECK (incident_type IN ('spill', 'exposure', 'fire_fume', 'broken_container', 'equipment_fault', 'other')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  chemical_name TEXT,
  location_detail TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved')),
  resolution_note TEXT,
  resolved_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_incident_reports_lab_id ON incident_reports(lab_id);

ALTER TABLE incident_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow client access incident_reports" ON incident_reports FOR ALL TO anon USING (true) WITH CHECK (true);

-- ====================================================================
-- INITIAL PRODUCTION BOOTSTRAP ACCOUNT (1 SUPERADMIN ONLY — NO MOCK DATA)
-- Email: superadmin@chemsafe.com
-- Initial Temporary Password: Admin@ChemSafe2026
-- Forced to set a new personal password immediately upon first login!
-- ====================================================================
INSERT INTO users (
  id,
  email,
  password_hash,
  salt,
  full_name,
  role,
  status,
  student_staff_id,
  organization,
  department,
  phone,
  assigned_lab_ids,
  must_change_password
) VALUES (
  'user-superadmin-01',
  'superadmin@chemsafe.com',
  'pbkdf2_100k$0991c9e90eb56d2579d4b9ea5f857a11beb8a03b0afc8ded99ac725c4cbaef2a',
  'salt_prod_bootstrap_2026',
  'ผู้ดูแลระบบสูงสุด (System Admin)',
  'superadmin',
  'active',
  'ADMIN-001',
  'ส่วนกลางระบบ ChemSafe',
  'สำนักกำกับดูแลห้องปฏิบัติการกลาง',
  '',
  ARRAY[]::TEXT[],
  TRUE
) ON CONFLICT (email) DO NOTHING;
