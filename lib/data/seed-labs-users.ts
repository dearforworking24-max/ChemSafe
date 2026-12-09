import { Laboratory, UserAccount } from './types';

export const SEED_LABS: Laboratory[] = [
  {
    id: 'lab-org-01',
    lab_code: 'LAB-ORG-01',
    name_th: 'ห้องปฏิบัติการเคมีอินทรีย์',
    name_en: 'Organic Chemistry Research Lab',
    organization: 'มหาวิทยาลัยรังสิต (RSU)',
    building: 'อาคารวิทยาศาสตร์ (Science Complex)',
    room_number: 'SC-301',
    department: 'สาขาวิชาเคมี / วิทยาการคอมพิวเตอร์',
    description: 'รองรับการสังเคราะห์สารอินทรีย์ ตัวทำละลายไวไฟ และการวิจัยสารสกัดธรรมชาติ',
    is_active: true,
    passcode: 'ORG2026'
  },
  {
    id: 'lab-ana-02',
    lab_code: 'LAB-ANA-02',
    name_th: 'ห้องปฏิบัติการเคมีวิเคราะห์',
    name_en: 'Analytical Chemistry & Instrumentation Lab',
    organization: 'มหาวิทยาลัยรังสิต (RSU)',
    building: 'อาคารวิทยาศาสตร์ (Science Complex)',
    room_number: 'SC-305',
    department: 'สาขาวิชาเคมีประยุกต์',
    description: 'แล็บเครื่องมือวิเคราะห์ขั้นสูง Titration, Chromatography, และ Spectroscopy',
    is_active: true,
    passcode: 'ANA2026'
  },
  {
    id: 'lab-bio-03',
    lab_code: 'LAB-BIO-03',
    name_th: 'ห้องปฏิบัติการชีวเคมีและพิษวิทยา',
    name_en: 'Biochemistry & Toxicology Lab',
    organization: 'มหาวิทยาลัยวิทยาศาสตร์สุขภาพแห่งชาติ',
    building: 'อาคารวิทยาศาสตร์สุขภาพ (Health Sciences Building)',
    room_number: 'HS-402',
    department: 'สาขาชีวเคมีและเภสัชกรรม',
    description: 'การทดสอบเอนไซม์ สารพิษ การเพาะเลี้ยงเซลล์ และปฏิกิริยาชีวโมเลกุล',
    is_active: true,
    passcode: 'BIO2026'
  },
  {
    id: 'lab-phy-04',
    lab_code: 'LAB-PHY-04',
    name_th: 'ห้องปฏิบัติการเคมีฟิสิกส์และวัสดุศาสตร์',
    name_en: 'Physical Chemistry & Materials Lab',
    organization: 'สถาบันวิจัยเทคโนโลยีวัสดุและนาโน',
    building: 'อาคารวิศวกรรมและเทคโนโลยี (Eng-Tech Hall)',
    room_number: 'ET-204',
    department: 'สาขาเคมีฟิสิกส์และวัสดุนาโน',
    description: 'การศึกษาจลนพลศาสตร์ อุณหพลศาสตร์ และพอลิเมอร์',
    is_active: true,
    passcode: 'PHY2026'
  }
];

export const SEED_USERS: UserAccount[] = [
  {
    id: 'user-admin-01',
    email: 'superadmin@chemsafe.com',
    password_hash: '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', // admin123
    salt: 'salt_admin_01',
    full_name: 'รศ.ดร. ธีรภัทร ผู้ดูแลระบบสูงสุด (Superadmin)',
    role: 'superadmin',
    status: 'active',
    student_staff_id: 'ADMIN-001',
    organization: 'ส่วนกลางระบบ ChemSafe',
    department: 'สำนักบริหารห้องปฏิบัติการและความปลอดภัย',
    phone: '02-999-9999',
    assigned_lab_ids: ['lab-org-01', 'lab-ana-02', 'lab-bio-03', 'lab-phy-04'],
    created_at: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'user-staff-01',
    email: 'staff.somchai@chemsafe.com',
    password_hash: 'e6c2797f62c7f66a9a7a6c9d74945d81239c0e2a8b273b4e6b5d92131ef23f8b', // staff123
    salt: 'salt_staff_01',
    full_name: 'ดร. สมชาย มุ่งมั่น (เจ้าหน้าที่ 2 แล็บ)',
    role: 'staff',
    status: 'active',
    student_staff_id: 'STAFF-101',
    organization: 'มหาวิทยาลัยรังสิต (RSU)',
    department: 'สาขาวิชาเคมี',
    phone: '081-234-5678',
    assigned_lab_ids: ['lab-org-01', 'lab-ana-02'],
    created_at: '2026-01-10T00:00:00.000Z'
  },
  {
    id: 'user-staff-02',
    email: 'staff.wichai@chemsafe.com',
    password_hash: 'e6c2797f62c7f66a9a7a6c9d74945d81239c0e2a8b273b4e6b5d92131ef23f8b', // staff123
    salt: 'salt_staff_02',
    full_name: 'นางสาว วนิดา บริรักษ์ (เจ้าหน้าที่ชีวเคมี)',
    role: 'staff',
    status: 'active',
    student_staff_id: 'STAFF-102',
    organization: 'มหาวิทยาลัยวิทยาศาสตร์สุขภาพแห่งชาติ',
    department: 'สาขาชีววิทยาและพิษวิทยา',
    phone: '089-876-5432',
    assigned_lab_ids: ['lab-bio-03'],
    created_at: '2026-01-15T00:00:00.000Z'
  },
  {
    id: 'user-student-01',
    email: 'student.suda@university.edu',
    password_hash: 'f0c4516353d2d46e2a22f36d1abf3d53e32e8b0e8b273b4e6b5d92131ef23a12', // student123
    salt: 'salt_student_01',
    full_name: 'นางสาว สุดา นักวิจัยเคมี (นักศึกษา ป.โท)',
    role: 'student',
    status: 'active',
    student_staff_id: '65012345',
    organization: 'มหาวิทยาลัยรังสิต (RSU)',
    department: 'สาขาวิทยาการคอมพิวเตอร์ / เคมีสารสนเทศ',
    phone: '095-111-2222',
    assigned_lab_ids: ['lab-org-01'],
    created_at: '2026-02-01T00:00:00.000Z'
  },
  {
    id: 'user-student-02',
    email: 'student.anan@university.edu',
    password_hash: 'f0c4516353d2d46e2a22f36d1abf3d53e32e8b0e8b273b4e6b5d92131ef23a12', // student123
    salt: 'salt_student_02',
    full_name: 'นาย อนันต์ ทดลองแล็บ (นักศึกษา ป.ตรี)',
    role: 'student',
    status: 'active',
    student_staff_id: '66098765',
    organization: 'มหาวิทยาลัยรังสิต (RSU)',
    department: 'สาขาวิชาเคมี',
    phone: '092-333-4444',
    assigned_lab_ids: ['lab-ana-02'],
    created_at: '2026-02-10T00:00:00.000Z'
  }
];
