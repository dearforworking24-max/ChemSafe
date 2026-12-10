-- ====================================================================
-- คำสั่งอัปเกรดฐานข้อมูล Supabase แบบไม่ลบข้อมูลเดิม (Non-Destructive Upgrade)
-- รองรับ: สังกัดองค์กร/มหาวิทยาลัย, คำขอรีเซ็ตรหัสผ่าน, จุดเตือนสต็อกขั้นต่ำรายสาร (Min Stock),
-- และตารางบันทึกกิจกรรมระดับระบบหลังบ้าน (System Activity Log แบบ Append-Only)
-- ====================================================================

ALTER TABLE laboratories ADD COLUMN IF NOT EXISTS organization TEXT;
CREATE INDEX IF NOT EXISTS idx_laboratories_organization ON laboratories(organization);

ALTER TABLE users ADD COLUMN IF NOT EXISTS organization TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_requested_at TIMESTAMPTZ;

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
