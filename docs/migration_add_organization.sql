-- ====================================================================
-- คำสั่งอัปเกรดเพิ่มคอลัมน์สังกัดองค์กร / มหาวิทยาลัย (แบบไม่ลบข้อมูลเดิม)
-- ใช้รันใน Supabase SQL Editor หากคุณเพิ่งรัน supabase_schema.sql ไปก่อนหน้านี้แล้ว
-- ====================================================================
ALTER TABLE laboratories ADD COLUMN IF NOT EXISTS organization TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS organization TEXT;
CREATE INDEX IF NOT EXISTS idx_laboratories_organization ON laboratories(organization);
