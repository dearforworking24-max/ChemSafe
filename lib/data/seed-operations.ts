import { RequisitionItem, SupportTicket } from './types';

export const SEED_REQUISITIONS: RequisitionItem[] = [
  {
    id: 'req-001',
    requisition_no: 'REQ-2026-001',
    requester_id: 'user-student-01',
    requester_name: 'นางสาว สุดา นักวิจัยเคมี',
    requester_email: 'student.suda@university.edu',
    lab_id: 'lab-org-01',
    lab_name: 'ห้องปฏิบัติการเคมีอินทรีย์ (SC-301)',
    chemical_id: 'chem-org-002',
    chemical_name: 'เอทานอล สัมบูรณ์ 99.9%',
    chemical_formula: 'C₂H₅OH',
    amount_requested: 250,
    unit: 'ml',
    purpose: 'การสกัดสารบริสุทธิ์จากพืชสมุนไพรสำหรับวิทยานิพนธ์',
    status: 'pending',
    created_at: '2026-09-06T10:30:00.000Z'
  },
  {
    id: 'req-002',
    requisition_no: 'REQ-2026-002',
    requester_id: 'user-student-02',
    requester_name: 'นาย อนันต์ ทดลองแล็บ',
    requester_email: 'student.anan@university.edu',
    lab_id: 'lab-ana-02',
    lab_name: 'ห้องปฏิบัติการเคมีวิเคราะห์ (SC-305)',
    chemical_id: 'chem-ana-001',
    chemical_name: 'กรดไฮโดรคลอริก 37%',
    chemical_formula: 'HCl',
    amount_requested: 100,
    unit: 'ml',
    purpose: 'เตรียมสารละลายมาตรฐานสำหรับวิชาเคมีวิเคราะห์ 2',
    status: 'approved',
    approved_by: 'ดร. สมชาย มุ่งมั่น',
    created_at: '2026-09-05T14:15:00.000Z'
  }
];

export const SEED_TICKETS: SupportTicket[] = [
  {
    id: 'ticket-001',
    ticket_no: 'TCK-2026-001',
    user_id: 'user-student-01',
    user_name: 'นางสาว สุดา นักวิจัยเคมี',
    user_email: 'student.suda@university.edu',
    user_role: 'student',
    lab_id: 'lab-org-01',
    lab_name: 'ห้องปฏิบัติการเคมีอินทรีย์ (SC-301)',
    category: 'chemical_request',
    subject: 'ขอเสนอแนะสั่งซื้อสารเคมีเพิ่มเติมสำหรับวิทยานิพนธ์',
    message: 'ต้องการใช้ Dichloromethane ปริมาณ 1 ลิตร สำหรับการสกัดสารบริสุทธิ์รอบสุดท้ายช่วงสิ้นเดือนนี้ค่ะ',
    status: 'open',
    created_at: '2026-09-06T15:20:00.000Z'
  },
  {
    id: 'ticket-002',
    ticket_no: 'TCK-2026-002',
    user_id: 'user-staff-01',
    user_name: 'ดร. สมชาย มุ่งมั่น',
    user_email: 'staff.somchai@chemsafe.com',
    user_role: 'staff',
    lab_id: 'lab-org-01',
    lab_name: 'ห้องปฏิบัติการเคมีอินทรีย์ (SC-301)',
    category: 'safety_hazard',
    subject: 'แจ้งตู้ดูดควัน (Fume Hood 2) แรงดูดตกเล็กน้อย',
    message: 'ตรวจสอบพบว่า Fume Hood หมายเลข 2 มีแรงลมดูดลดลงเล็กน้อย ขอให้ทีมช่างอาคารเข้าตรวจสอบความปลอดภัยครับ',
    status: 'in_progress',
    admin_response: 'รับเรื่องแล้ว ประสานงานทีมวิศวกรรมอาคาร SC เข้าตรวจเช็คระบบลมในวันพรุ่งนี้ 09:00 น.',
    responded_by: 'รศ.ดร. ธีรภัทร ผู้ดูแลระบบสูงสุด (Superadmin)',
    created_at: '2026-09-05T09:00:00.000Z',
    updated_at: '2026-09-05T11:30:00.000Z'
  }
];
