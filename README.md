# ChemSafe - Smart Lab Inventory & Chemical Safety AI

ระบบบริหารจัดการคลังสารเคมีและผู้ช่วยวิเคราะห์ความปลอดภัยอัจฉริยะ (Enterprise Grade) ที่ออกแบบมาเพื่อยกระดับมาตรฐานความปลอดภัยในห้องปฏิบัติการเคมี รองรับระบบสแกนตัดสต๊อกจริง และประวัติการทำรายการที่ตรวจสอบย้อนกลับได้ (Audit Log)

## ✨ Key Features
- **Role-Based Access Control (RBAC):** แยกสิทธิ์การเข้าถึงระหว่าง Admin (จัดการคลัง), Lab User (ผู้ใช้งานในแล็บ/เบิกสาร), และ Guest (บุคคลทั่วไป)
- **Real-time Inventory Control:** ระบบบันทึกการเบิกใช้และคำนวณยอดคงเหลือบน Database จริง พร้อมระบบแจ้งเตือนเมื่อสินค้าใกล้หมด (Low Stock Alert)
- **Comprehensive Audit Trail:** ตารางบันทึกประวัติการใช้งานแบบ immutable เพื่อความโปร่งใส (Data Integrity)
- **AI-Powered Safety Prediction (Upcoming):** โมเดลประเมินความเสี่ยงและทำนายอันตรายตามมาตรฐาน GHS ผ่าน Gemini 1.5 Flash API
- **Interactive AI Chatbot (Upcoming):** ผู้ช่วยฉุกเฉินตอบคำถามด้านการจัดการสารเคมีและการปฐมพยาบาลเบื้องต้น

## 🛠️ Tech Stack & Architecture
- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL)
- **AI Integration:** @google/generative-ai (Gemini API)
- **Deployment:** Vercel

## 🗄️ Database Schema Design
ระบบประกอบด้วยตารางหลักบน PostgreSQL:
1. `chemicals` - เก็บข้อมูลสารเคมี, สูตรโมเลกุล, CAS Number, และจำนวนคงเหลือ (Numeric/Float)
2. `usage_logs` - เก็บประวัติการเบิกใช้สารเคมี (Timestamp, Chemical Name, Amount, Action By) เพื่อทำ Audit Log

## 📦 Installation & Setup
1. Clone Repository:
   ```bash
   git clone [https://github.com/your-username/chemsafe.git](https://github.com/your-username/chemsafe.git)

2. Install dependencies:
    ```bash
    npm install

3. Configuration: สร้างไฟล์ .env.local แล้วระบุ Key:
    ```bash
    NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
    NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
    GEMINI_API_KEY=your_gemini_api_key

4. Run Development Server:
    ```bash
    npm run dev

