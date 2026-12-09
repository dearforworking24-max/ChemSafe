# ChemSafe — ระบบบริหารจัดการคลังสารเคมีและความปลอดภัยห้องปฏิบัติการ

โปรเจคจบระดับปริญญาตรี (Senior Project) ระบบเว็บแอปพลิเคชันสำหรับบริหารจัดการคลังสารเคมี การเบิกจ่าย และการตรวจสอบความปลอดภัยห้องปฏิบัติการแบบหลายห้องแล็บ (Multi-Lab Inventory & Safety Management System) อ้างอิงมาตรฐานสากล **GHS**, **NFPA 704**, และตารางความเข้ากันได้ของสารเคมี **NOAA CAMEO**

---

## 1. สิทธิ์ผู้ใช้งาน 4 ระดับ (Role-Based Access Control)

| ระดับผู้ใช้ | สิทธิ์การใช้งานหลัก |
| :--- | :--- |
| **1. ผู้ใช้ทั่วไป (`guest`)** | เข้าใช้งานได้ทันทีโดยไม่ต้องล็อกอิน: ค้นหาสารเคมีและดูเอกสารความปลอดภัย SDS พร้อมภาพโครงสร้างโมเลกุล 2D (`/search`), สแกน QR Code บนขวดสารเพื่อดูข้อควรระวัง (`/scanner`), ตรวจสอบความเข้ากันได้ของสารคู่ผสม (`/check`), และอ่านคู่มือรับมือเหตุฉุกเฉิน (`/help`) |
| **2. ผู้ใช้งานแล็บ (`student`)** | สิทธิ์ทั้งหมดของผู้ใช้ทั่วไป + ส่งคำขอเบิกสารเคมีตามห้องปฏิบัติการ (`/requisitions`), ติดตามสถานะการอนุมัติ, และส่งคำร้องแจ้งปัญหาถึงผู้ดูแลระบบ |
| **3. ผู้ดูแลแล็บ (`staff`)** | จัดการคลังสารเคมี **เฉพาะห้องปฏิบัติการที่ได้รับมอบหมาย** (`/admin`), นำเข้าสารจากแคตตาล็อกมาตรฐาน, ตรวจจับสารอันตรายที่จัดเก็บผิดตู้, พิมพ์ฉลากขวดสาร GHS พร้อม QR Code (`/print/[id]`), อนุมัติ/จ่ายสารตัดสต็อกอัตโนมัติ, สแกน QR ตัดสต็อกหน้าตู้, และส่งออกประวัติ Audit Trail เป็นไฟล์ CSV |
| **4. แอดมินระบบ (`superadmin`)** | ควบคุมส่วนกลางทั้งระบบ (`/superadmin`): ดูสถิติภาพรวมทุกห้องแล็บ, สร้าง/แก้ไขห้องปฏิบัติการ, จัดการบัญชีผู้ใช้และแต่งตั้งสิทธิ์ผู้ดูแลห้องแล็บ (Model A), ตรวจสอบแคตตาล็อกสารเคมีกลาง 50 ชนิด, และตอบกลับคำร้องช่วยเหลือ (Support Tickets) |

### บัญชีตัวอย่างสำหรับทดสอบ (Demo Accounts)
- **แอดมินระบบ (`superadmin`):** `superadmin@chemsafe.com` / รหัสผ่าน `admin123`
- **ผู้ดูแลแล็บ 2 ห้อง (`staff`):** `staff.somchai@chemsafe.com` / รหัสผ่าน `staff123` (ดูแล `LAB-ORG-01`, `LAB-ANA-02`)
- **ผู้ดูแลแล็บชีวเคมี (`staff`):** `staff.wichai@chemsafe.com` / รหัสผ่าน `staff123` (ดูแล `LAB-BIO-03`)
- **ผู้ใช้งานแล็บ (`student`):** `student.suda@university.edu` / รหัสผ่าน `student123`

---

## 2. สถาปัตยกรรมและเทคโนโลยี (Tech Stack)

- **Frontend & Framework:** Next.js 16 (App Router), React 19, TypeScript 5
- **UI & Visualization:** Tailwind CSS v4 (รองรับโหมดสว่างและโหมดมืด), Lucide Icons, Recharts, NCI CACTUS & PubChem 2D Structure Integration
- **QR Code Engine:** `html5-qrcode` (รองรับทั้งกล้องเว็บแคม/สมาร์ตโฟน และการอัปโหลดไฟล์ภาพ QR)
- **Database Layer (`lib/supabase.ts`):** Hybrid Data Access Layer รองรับการสลับโหมดระหว่าง **Mock Test Mode (`local`)** และ **Production Supabase PostgreSQL (`cloud`)** ผ่านตัวแปรสภาพแวดล้อม

---

## 3. โครงสร้างฐานข้อมูล PostgreSQL (7 ตารางหลักใน `supabase_schema.sql`)

1. `laboratories` — ข้อมูลห้องปฏิบัติการ อาคาร เลขห้อง และสถานะเปิดใช้งาน
2. `users` — ข้อมูลบัญชีผู้ใช้งาน รหัสผ่านเข้ารหัส SHA-256 พร้อม Salt และบทบาทผู้ใช้
3. `lab_members` — ตารางเชื่อมความสัมพันธ์แบบ Many-to-Many ระหว่างผู้ใช้และห้องปฏิบัติการ
4. `chemicals` — คลังสารเคมีประจำแต่ละห้องแล็บ (ครบทั้ง 12 กลุ่มปฏิกิริยาเคมี, สัญลักษณ์ GHS, คะแนน NFPA 704, PPE, และการปฐมพยาบาล 4 ช่องทาง)
5. `requisitions` — รายการคำขอเบิกสารเคมีและสถานะการอนุมัติ/จ่ายสาร
6. `usage_logs` — ตารางบันทึกประวัติการตัดสต็อกและเติมสารแบบแก้ไขย้อนหลังไม่ได้ (Immutable Audit Trail บังคับด้วย PostgreSQL RLS แบบ Append-Only)
7. `support_tickets` — ระบบคำร้องขอความช่วยเหลือและแจ้งปัญหาถึงแอดมิน

---

## 4. วิธีติดตั้งและรันโปรเจค

### โหมดพัฒนาและทดสอบในเครื่อง (Mock Mode)
1. ติดตั้งแพ็กเกจ:
   ```bash
   npm install
   ```
2. ตั้งค่าไฟล์ `.env.local` (ดูตัวอย่างใน `.env.example`):
   ```env
   NEXT_PUBLIC_DATABASE_MODE=local
   ```
   *(ในโหมด `local` จะมีปุ่ม **"รีเซ็ตข้อมูล"** แสดงที่แถบเมนูซ้ายล่างสำหรับล้างข้อมูลทดสอบกลับสู่ค่าเริ่มต้นได้ในคลิกเดียว)*
3. รันเซิร์ฟเวอร์พัฒนา:
   ```bash
   npm run dev
   ```

### โหมดใช้งานจริงบน Production (Supabase Cloud)
1. เปิด **Supabase SQL Editor** แล้วนำโค้ดในไฟล์ `supabase_schema.sql` ไปรันเพื่อสร้างตารางทั้ง 7 ตาราง นโยบาย RLS และข้อมูลตั้งต้น
2. ตั้งค่า Environment Variables บนเซิร์ฟเวอร์ Production (เช่น Vercel):
   ```env
   NEXT_PUBLIC_DATABASE_MODE=cloud
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. บิลด์และเปิดใช้งานจริง:
   ```bash
   npm run build
   npm start
   ```
