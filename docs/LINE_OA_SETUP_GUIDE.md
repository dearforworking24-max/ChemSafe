# คู่มือตั้งค่าแจ้งเตือน LINE Official Account (LINE Messaging API) สำหรับ ChemSafe

คู่มือนี้อ้างอิงหน้าจอจริงของ **LINE Official Account Manager** และ **LINE Developers Console** เวอร์ชันปัจจุบัน (หลังการยกเลิก LINE Notify) เพื่อให้ระบบ **ChemSafe** ส่งการ์ดแจ้งเตือน **Flex Message** เข้าแอป LINE บนมือถือได้จริง (โควตาฟรี **300 Push Messages / เดือน**)

---

## ขั้นตอนที่ 0: เตรียมฐานข้อมูล Supabase ให้พร้อมก่อน (กรณีใช้บน Production)
ก่อนผูก Webhook อัตโนมัติ ตรวจสอบว่าตาราง `users` บน Supabase มีคอลัมน์ `line_user_id` และ `line_notify_enabled` แล้ว:
1. เปิด **Supabase Dashboard** -> **SQL Editor**
2. นำโค้ดจากไฟล์ `docs/migration_add_organization.sql` ไปวางแล้วกด **Run** (ไม่ลบข้อมูลเดิม)

---

## ขั้นตอนที่ 1: สร้างบัญชี LINE Official Account และเปิดใช้งาน Messaging API
> ปัจจุบัน LINE กำหนดให้ต้องสร้างบัญชีผ่าน **LINE Official Account Manager** ก่อน แล้วระบบจะสร้าง Channel ใน LINE Developers Console ให้อัตโนมัติ

1. เข้าไปที่เว็บไซต์ **https://manager.line.biz/** แล้วล็อกอินด้วยบัญชี LINE ส่วนตัวของคุณ
2. กดปุ่ม **สร้างบัญชี (Create LINE Official Account)** แล้วกรอกข้อมูล:
   - **ชื่อบัญชี:** เช่น `ChemSafe Lab Alert`
   - **อีเมล:** อีเมลของคุณ
   - **หมวดหมู่ธุรกิจหลัก / ย่อย:** เลือก `การศึกษา` -> `มหาวิทยาลัย / วิทยาลัย` (หรือองค์กร/สถาบันอื่นๆ)
3. เมื่อเข้าสู่หน้าจัดการบัญชีแล้ว ให้กดไอคอน **ตั้งค่า (Settings รูปฟันเฟืองมุมขวาบน)**
4. ที่เมนูด้านซ้าย เลือก **Messaging API** -> กดปุ่มสีเขียว **ใช้งาน Messaging API (Enable Messaging API)**
5. ระบบจะให้เลือกหรือสร้าง **Provider** (ผู้ให้บริการ):
   - กดสร้าง Provider ใหม่ ตั้งชื่อเช่น `ChemSafe RSU` -> กดยอมรับเงื่อนไข -> เว้นช่อง Privacy Policy / Terms of Use ว่างไว้ได้ -> กด **ตกลง (OK)**

---

## ขั้นตอนที่ 2: ตรวจสอบหน้า "ตั้งค่าการตอบกลับ" บน LINE OA Manager
ในหน้า **ตั้งค่า -> ตั้งค่าการตอบกลับ** บนเว็บ **https://manager.line.biz/** (UI ภาษาไทยเวอร์ชันล่าสุด):
- **แชท:** ให้เป็น **ปิด (สีเทา)** *(หน้าเว็บ LINE รุ่นใหม่ตัดปุ่มคำว่า "โหมดบอท" ออก เมื่อปิดโหมดแชทจะทำงานเป็นโหมดบอทอัตโนมัติ)*
- **ข้อความตอบกลับอัตโนมัติ:** ให้เป็น **ปิด (สีเทา)** *(เพื่อให้โค้ดของ ChemSafe เป็นผู้ตอบกลับเอง)*
- **Webhook:** ในหน้านี้จะยังกดเปิดไม่ได้จนกว่าจะไปกรอก **Webhook URL** ในหน้า **LINE Developers Console** (ขั้นตอนที่ 5) เมื่อกรอก URL และเปิด `Use webhook` ใน Developers Console แล้ว สวิตช์หน้านี้จะเปิดเป็นสีเขียวตามให้อัตโนมัติ

---

## ขั้นตอนที่ 3: คัดลอกคีย์ 2 ตัวจาก LINE Developers Console
1. เปิดเว็บไซต์ **https://developers.line.biz/console/** (ล็อกอินด้วยบัญชี LINE เดียวกัน)
2. คลิกที่ Provider ที่เพิ่งสร้าง (`ChemSafe RSU`) -> คลิกที่ Channel **`ChemSafe Lab Alert`** (ที่มีป้าย `Messaging API`)
3. **เก็บคีย์ตัวที่ 1 (`LINE_CHANNEL_SECRET`):**
   - อยู่ใต้อยู่ในแท็บ **`Basic settings`**
   - เลื่อนลงมาที่หัวข้อ **Channel secret** -> กดปุ่ม **Copy** เก็บไว้
   - *(ทิปเสริม: ล่างสุดของแท็บ `Basic settings` จะมีหัวข้อ **Your user ID** ซึ่งขึ้นต้นด้วย `U...` ยาว 33 ตัวอักษร คือรหัส LINE ของคุณเอง สามารถคัดลอกไว้ทดสอบได้ทันที)*
4. **เก็บคีย์ตัวที่ 2 (`LINE_CHANNEL_ACCESS_TOKEN`):**
   - สลับไปที่แท็บ **`Messaging API`**
   - เลื่อนลงไปล่างสุดที่หัวข้อ **Channel access token (long-lived)**
   - กดปุ่ม **Issue** -> จะได้รหัสโทเคนยาวๆ -> กดปุ่ม **Copy** เก็บไว้

---

## ขั้นตอนที่ 4: นำคีย์ไปใส่ในระบบ ChemSafe (เลือกได้ทั้งทดสอบในเครื่อง หรือบน Vercel จริง)

### กรณี A: ต้องการทดสอบยิงเข้าแอป LINE จริงจากเครื่องตัวเอง (`localhost:3000`) ทันที
> การส่งข้อความขาออก (Push Flex Message) จากเว็บเข้ามือถือ **ไม่ต้องใช้ ngrok และไม่ต้องตั้งค่า Webhook** สามารถทดสอบจาก `npm run dev` ได้เลย!

1. เปิดไฟล์ `.env.local` ในโฟลเดอร์โปรเจค `ChemSafe/ChemSafe` แล้วเพิ่ม 2 บรรทัดนี้:
   ```env
   LINE_CHANNEL_SECRET=วางค่า_Channel_Secret_ที่นี่
   LINE_CHANNEL_ACCESS_TOKEN=วางค่า_Channel_Access_Token_ที่นี่
   ```
2. ปิดและรัน `npm run dev` ใหม่อีกครั้ง
3. ใช้แอป LINE ในมือถือสแกน **QR Code** ของบอท (ดู QR ได้จากแท็บ `Messaging API` บน LINE Developers Console) เพื่อ **เพิ่มเพื่อน (Add Friend)** บอทก่อน *(กฎของ LINE: บอทจะส่งข้อความหาคนที่แอดเป็นเพื่อนแล้วเท่านั้น)*
4. ล็อกอินเข้าเว็บ `http://localhost:3000` -> เปิดเมนู **โปรไฟล์ส่วนตัว** -> นำรหัส **Your user ID (`U...`)** จากแท็บ `Basic settings` ไปวางในช่อง `LINE User ID` -> กดปุ่ม **"ทดสอบส่งเข้า LINE"** -> ข้อความการ์ดสีเขียวจะเด้งเข้ามือถือทันที!

---

### กรณี B: ตั้งค่าใช้งานจริงเต็มรูปแบบบน Production (Vercel + Webhook ผูกบัญชีอัตโนมัติ)
1. เช็กกิ่งโค้ดบน Vercel ก่อน:
   - โค้ดระบบ LINE Webhook (`/api/webhooks/line`) ถูกอัปโหลดไว้บนกิ่ง `9-Dec-2026` แล้ว หากโดเมนหลักของคุณ (`https://chem-safe-eta.vercel.app`) ผูกกับกิ่ง `main` ให้นำกิ่ง `9-Dec-2026` Merge เข้า `main` ก่อน (หรือใช้โดเมนของกิ่ง `9-Dec-2026` บน Vercel)
2. เปิด **Vercel Dashboard** -> เลือกโปรเจค **ChemSafe** -> แท็บ **Settings** -> **Environment Variables**
3. เพิ่มตัวแปร 2 รายการ (ติ๊กทั้ง Production, Preview, Development):
   - `LINE_CHANNEL_SECRET` = `วางค่า Channel secret`
   - `LINE_CHANNEL_ACCESS_TOKEN` = `วางค่า Channel access token`
4. ไปที่แท็บ **Deployments** บน Vercel -> กดเมนู `...` ที่ Deployment ล่าสุด -> กด **Redeploy** เพื่อให้เซิร์ฟเวอร์โหลดค่าตัวแปรใหม่

---

## ขั้นตอนที่ 5: ผูก Webhook URL และกด Verify (สำหรับ Production บน Vercel)
1. กลับไปที่ **https://developers.line.biz/console/** -> Channel ของคุณ -> แท็บ **`Messaging API`**
2. เลื่อนมาที่หัวข้อ **Webhook settings**:
   - กด **Edit** แล้วกรอก URL ของเว็บคุณตามด้วย `/api/webhooks/line` เช่น:
     ```text
     https://chem-safe-eta.vercel.app/api/webhooks/line
     ```
   - กด **Update**
   - เปิดสวิตช์ **Use webhook** ให้เป็นสีเขียว (**Enabled**)
3. กดปุ่ม **Verify**:
   - หากตั้งค่าถูกต้อง หน้าจอจะขึ้นป๊อปอัป **`Success`** ทันที!

---

## ขั้นตอนที่ 6: (แนะนำ) เปิดใช้ปุ่ม "เชื่อมต่อกับ LINE คลิกเดียว" (LINE Login เหมือน myHorpark)
เพื่อให้ผู้ใช้งานกดปุ่มสีเขียว **"เชื่อมต่อกับ LINE คลิกเดียว"** ในหน้าโปรไฟล์แล้วผูกบัญชี + เพิ่มเพื่อนอัตโนมัติโดยไม่ต้องพิมพ์แชทเลย:

1. เข้าเว็บ **https://developers.line.biz/console/** -> คลิกเข้า **Provider `ChemSafe` ตัวเดียวกับที่มี `ChemSafe Lab`** *(สำคัญ: ต้องอยู่ภายใต้ Provider เดียวกัน รหัสผู้ใช้จึงจะตรงกัน)*
2. กดปุ่ม **Create a new channel** -> เลือก **`LINE Login`** แล้วกรอก:
   - **Channel name:** `ChemSafe Login`
   - **App types:** ติ๊กเลือก **`Web app`** -> กด **Create**
3. ในแท็บ **`Basic settings`** ของ `ChemSafe Login`:
   - คัดลอก **Channel ID** (นำไปใส่เป็น `LINE_LOGIN_CHANNEL_ID`)
   - คัดลอก **Channel secret** (นำไปใส่เป็น `LINE_LOGIN_CHANNEL_SECRET`)
   - เลื่อนลงไปที่หัวข้อ **Linked LINE Official Account** -> กด **Edit** -> เลือก **`ChemSafe Lab (@710wtvax)`** แล้วกด **Update** *(เพื่อให้หน้าล็อกอิน LINE ชวนผู้ใช้กดเพิ่มเพื่อนบอทให้อัตโนมัติในคลิกเดียว)*
   - ด้านบนสุดข้างชื่อ Channel หากขึ้นคำว่า `Developing` ให้คลิกแล้วกด **Publish** เพื่อให้ทุกคนใช้งานได้
4. สลับไปแท็บ **`LINE Login`** ของ `ChemSafe Login`:
   - หัวข้อ **Callback URL** -> กด **Edit** แล้วใส่:
     ```text
     https://chem-safe-eta.vercel.app/api/auth/line/callback
     ```
     *(หากต้องการเทสในเครื่องด้วย ให้ขึ้นบรรทัดใหม่เพิ่ม `http://localhost:3000/api/auth/line/callback` ได้เลย)*
5. นำตัวแปรทั้งหมดไปใส่บน **Vercel -> Settings -> Environment Variables** แล้วกด **Redeploy** ที่แท็บ **Deployments** 1 ครั้ง:
   ```env
   NEXT_PUBLIC_LINE_OA_ID=@710wtvax
   LINE_CHANNEL_ACCESS_TOKEN=...
   LINE_CHANNEL_SECRET=...
   LINE_LOGIN_CHANNEL_ID=...
   LINE_LOGIN_CHANNEL_SECRET=...
   ```

---

## ขั้นตอนที่ 7: วิธีใช้งานจริงสำหรับเจ้าของแล็บและนักศึกษา (ง่ายมาก ไม่ต้องรู้รหัส U...)
ผู้ใช้งานเปิดเมนู **โปรไฟล์ส่วนตัว** บนเว็บ ChemSafe แล้วเลือกเชื่อมได้ทันที 2 แบบ:
1. **กดปุ่มสีเขียว "เชื่อมต่อกับ LINE คลิกเดียว":** ล็อกอิน LINE -> กดอนุญาต -> เด้งกลับหน้าเว็บพร้อมขึ้น **`เชื่อมต่อกับบัญชี LINE เรียบร้อยแล้ว`** และรับการ์ดต้อนรับเข้า LINE ทันที!
2. **หรือสแกน QR Code (`@710wtvax`) / กดปุ่มเปิดแอป LINE:** ระบบพิมพ์ข้อความ `ผูกบัญชี <อีเมลผู้ใช้>` เตรียมไว้ให้ในช่องแชทอัตโนมัติ แค่กดปุ่ม **ส่ง (Send)** 1 ครั้ง แล้วกด **"คลิกเช็กสถานะ"** บนเว็บก็เชื่อมเสร็จทันที!

---

## แก้ปัญหาที่พบบ่อย (Troubleshooting)
- **กด Verify Webhook แล้วขึ้น Error 404:** แปลว่าโดเมน Vercel นั้นยังไม่ได้ Deploy โค้ดชุดล่าสุดที่มี `/api/webhooks/line` (ตรวจสอบว่า Merge กิ่ง `9-Dec-2026` เข้ากิ่ง Production บน Vercel หรือยัง)
- **กด Verify Webhook แล้วขึ้น Error 401:** แปลว่าค่า `LINE_CHANNEL_SECRET` บน Vercel ไม่ตรงกับหน้า `Basic settings` (ตรวจดูว่าเผลอก๊อปปี้ช่องว่างติดไปด้วยหรือไม่ แล้วกด Redeploy ใหม่)
- **กด "ทดสอบส่งเข้า LINE" แล้วขึ้น Error 400 / Failed to send:** ตรวจสอบว่าบัญชี LINE มือถือที่ใช้รหัส `U...` นั้นได้กด **Add Friend (เพิ่มเพื่อน)** บอทตัวนี้แล้วหรือยัง และไม่ได้บล็อกบอทไว้
