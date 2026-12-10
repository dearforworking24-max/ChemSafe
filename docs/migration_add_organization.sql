-- ====================================================================
-- คำสั่งอัปเกรดฐานข้อมูล Supabase แบบไม่ลบข้อมูลเดิม (Non-Destructive Upgrade)
-- รองรับ: สังกัดองค์กร/มหาวิทยาลัย, โปรไฟล์ส่วนตัว & รูปโปรไฟล์, การแจ้งเตือน LINE OA,
-- คำขอรีเซ็ตรหัสผ่าน, จุดเตือนสต็อกขั้นต่ำรายสาร (Min Stock), System Activity Log,
-- และตารางรายงานอุบัติเหตุ/สารเคมีรั่วไหลประจำห้องปฏิบัติการ (incident_reports)
-- ====================================================================

ALTER TABLE laboratories ADD COLUMN IF NOT EXISTS organization TEXT;
CREATE INDEX IF NOT EXISTS idx_laboratories_organization ON laboratories(organization);

ALTER TABLE users ADD COLUMN IF NOT EXISTS organization TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS position_title TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS medical_allergy_note TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS line_user_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS line_notify_enabled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS min_quantity NUMERIC;

ALTER TABLE support_tickets DROP CONSTRAINT IF EXISTS support_tickets_category_check;
ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_category_check
  CHECK (category IN ('chemical_request', 'safety_hazard', 'lab_access', 'system_issue', 'password_reset', 'other'));

CREATE TABLE IF NOT EXISTS system_logs (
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
DROP POLICY IF EXISTS "Allow read system_logs" ON system_logs;
DROP POLICY IF EXISTS "Allow append system_logs" ON system_logs;
CREATE POLICY "Allow read system_logs" ON system_logs FOR SELECT TO anon USING (true);
CREATE POLICY "Allow append system_logs" ON system_logs FOR INSERT TO anon WITH CHECK (true);

CREATE TABLE IF NOT EXISTS incident_reports (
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

CREATE INDEX IF NOT EXISTS idx_incident_reports_lab_id ON incident_reports(lab_id);

ALTER TABLE incident_reports ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow client access incident_reports" ON incident_reports;
CREATE POLICY "Allow client access incident_reports" ON incident_reports FOR ALL TO anon USING (true) WITH CHECK (true);
