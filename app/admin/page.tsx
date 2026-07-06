"use client";

import { supabase } from '@/lib/supabase';
import { Beaker, ShieldAlert, Users, Search, Plus, Edit, Trash2, X, Save, Loader2, AlertCircle, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import Link from 'next/link'; 
import { Database } from 'lucide-react';
import UsageLogTable from '@/components/UsageLogTable';


interface DBChemical {
  id: string;
  name_th: string;
  name_en: string;
  formula: string;
  cas_number: string;
  risk_level: string;
  quantity: number; 
  unit: string;     
  description: string;
}

export default function AdminDashboard() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [chemicals, setChemicals] = useState<DBChemical[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
 
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 10;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentEditId, setCurrentEditId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    nameTH: '',
    nameEN: '',
    formula: '',
    cas: '',
    description: '',
    riskLevel: 'ความเสี่ยงต่ำ',
    quantity: 0,
    unit: 'ml'
  });

  useEffect(() => {
    const userSession = localStorage.getItem('chemSafeUser');
    if (userSession) {
      const parsedSession = JSON.parse(userSession);
      if (parsedSession.role === 'admin') {
        setIsAuthorized(true);
        fetchChemicals();
      } else {
        window.location.href = '/';
      }
    } else {
      window.location.href = '/admin/login';
    }
  }, []);

  const fetchChemicals = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('chemicals')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setChemicals(data);
    }
    setIsLoading(false);
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setCurrentEditId(null);
    
    setFormData({ nameTH: '', nameEN: '', formula: '', cas: '', description: '', riskLevel: 'ความเสี่ยงต่ำ', quantity: 0, unit: 'ml' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (chem: DBChemical) => {
    setIsEditing(true);
    setCurrentEditId(chem.id);
   
    setFormData({
      nameTH: chem.name_th,
      nameEN: chem.name_en || '',
      formula: chem.formula,
      cas: chem.cas_number || '',
      description: chem.description || '', 
      riskLevel: chem.risk_level,
      quantity: chem.quantity || 0,
      unit: chem.unit || 'ml'
    });
    setIsModalOpen(true);
  };

  const handleSaveChemical = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsSaving(true);
  
  const chemicalData = {
    name_th: formData.nameTH,
    name_en: formData.nameEN,
    formula: formData.formula,
    cas_number: formData.cas,
    description: formData.description, 
    risk_level: formData.riskLevel,
    quantity: Number(formData.quantity), 
    unit: formData.unit
  };

  if (isEditing && currentEditId) {
    const { error } = await supabase
      .from('chemicals')
      .update(chemicalData)
      .eq('id', currentEditId);
      
    if (error) {
      alert('เกิดข้อผิดพลาดในการแก้ไข: ' + error.message);
    } else {
      alert('แก้ไขข้อมูลสำเร็จ!');
    }
  } else {
    const { error } = await supabase
      .from('chemicals')
      .insert([chemicalData]);
      
    if (error) {
      alert('เกิดข้อผิดพลาดในการเพิ่ม: ' + error.message);
    } else {
      alert('เพิ่มสารเคมีสำเร็จ!');
    }
  }
  
  setIsSaving(false);
  setIsModalOpen(false);
  fetchChemicals(); 
};

const handleDelete = async (id: string, name: string) => {
  if (confirm(`คุณแน่ใจหรือไม่ว่าต้องการลบสารเคมี "${name}"?`)) {
    const { error } = await supabase
      .from('chemicals')
      .delete()
      .eq('id', id);
      
    if (error) {
      alert('ไม่สามารถลบได้: ' + error.message);
    } else {
      fetchChemicals();
    }
  }
};

  //  ลอจิกกรองข้อมูล
  const filteredChemicals = chemicals.filter(chem => 
    chem.name_th.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (chem.name_en && chem.name_en.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (chem.cas_number && chem.cas_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
    chem.formula.toLowerCase().includes(searchQuery.toLowerCase())
  );

  //  ลอจิกการแบ่งหน้า (ตัด Array มาโชว์ทีละ 10 ตัว)
  const paginatedChemicals = filteredChemicals.slice(
    currentPage * itemsPerPage, 
    (currentPage + 1) * itemsPerPage
  );
  const totalPages = Math.ceil(filteredChemicals.length / itemsPerPage);

  // รีเซ็ตหน้ากลับไป 0 เมื่อมีการพิมพ์ค้นหา
  useEffect(() => {
    setCurrentPage(0);
  }, [searchQuery]);
  
  if (!isAuthorized) {
    return <div className="min-h-screen bg-[#050505]" />;
  }

  const lowStockCount = chemicals.filter(c => (c.quantity || 0) <= 10).length;

  //  คำนวณสรุปยอดจากข้อมูลใน Database แบบ Real-time
  const totalItems = chemicals.length;
  const lowStockItems = chemicals.filter(chem => (chem.quantity || 0) <= 10).length;
  
  // นำ quantity ของสารเคมีทุกตัวมาบวกกัน (ใช้ Number เผื่อข้อมูลเป็น String)
  const totalVolume = chemicals.reduce((sum, chem) => sum + (Number(chem.quantity) || 0), 0);

 return (
    <main className="min-h-screen bg-[#050505] text-slate-200 p-8 relative">
      <div className="max-w-7xl mx-auto">
        
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
            <p className="text-slate-400">ระบบจัดการคลังสารเคมีและผู้ใช้งาน</p>
          </div>
          <button onClick={handleOpenAdd} className="bg-green-600 hover:bg-green-500 text-white px-5 py-2.5 rounded-xl font-medium transition-colors flex items-center gap-2">
            <Plus size={18} /> เพิ่มสารเคมีใหม่
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/*  การ์ด 1: สารเคมีในระบบ */}
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-xl p-6 flex items-center gap-4 shadow-lg">
            <div className="w-12 h-12 bg-green-950/50 rounded-lg flex items-center justify-center border border-green-900">
              <Beaker className="text-green-500" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-400">สารเคมีในระบบ</p>
              <p className="text-2xl font-bold text-white">{totalItems} <span className="text-sm font-normal text-slate-500">รายการ</span></p>
            </div>
          </div>
          
          {/*  การ์ด 2: สต๊อกใกล้หมด */}
          <div className="bg-[#0a0a0a] border border-red-900/50 rounded-xl p-6 flex items-center gap-4 relative overflow-hidden shadow-lg">
            {lowStockCount > 0 && <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>}
            <div className="w-12 h-12 bg-red-950/50 rounded-lg flex items-center justify-center border border-red-900">
              <AlertCircle className="text-red-500" size={24} />
            </div>
            <div>
              <p className="text-sm text-red-400 font-medium">สต๊อกใกล้หมด (≤ 10)</p>
              <p className="text-2xl font-bold text-white">{lowStockCount} <span className="text-sm font-normal text-slate-500">รายการ</span></p>
            </div>
          </div>

          {/*  การ์ด 3: ปริมาณสต๊อกรวม (แทนผู้ใช้งาน) */}
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-xl p-6 flex items-center gap-4 shadow-lg">
            <div className="w-12 h-12 bg-blue-950/50 rounded-lg flex items-center justify-center border border-blue-900">
             
              <Database className="text-blue-500" size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-400">ปริมาณสต๊อกรวม</p>
              <p className="text-2xl font-bold text-white">{totalVolume.toLocaleString()} <span className="text-sm font-normal text-slate-500">หน่วย</span></p>
            </div>
          </div>
        </div>

        <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-[#0a0a0a]">
            <h2 className="text-lg font-semibold text-white">รายการสต๊อกสารเคมี</h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input 
                type="text" 
                placeholder="ค้นหา..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 pl-9 pr-4 text-sm text-slate-200 focus:outline-none focus:border-green-600" 
              />
            </div>
          </div>

          <div className="overflow-x-auto min-h-[300px]">
            {isLoading ? (
              <div className="flex justify-center py-20 text-green-500"><Loader2 size={32} className="animate-spin" /></div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="bg-[#111] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-6 py-4 font-medium">ชื่อสารเคมี</th>
                    <th className="px-6 py-4 font-medium">CAS Number</th>
                    <th className="px-6 py-4 font-medium">ระดับความเสี่ยง</th>
                    <th className="px-6 py-4 font-medium">สต๊อกคงเหลือ</th>
                    <th className="px-6 py-4 font-medium text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {paginatedChemicals.map((chem) => (
                    <tr key={chem.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-slate-200 font-medium">{chem.name_th}</p>
                        <p className="text-slate-500 text-xs">{chem.formula}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-400 font-mono">{chem.cas_number || '-'}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 rounded-md text-xs border ${
                          chem.risk_level === 'ความเสี่ยงสูง' ? 'bg-red-950/30 text-red-400 border-red-900/50' : 
                          chem.risk_level === 'ความเสี่ยงปานกลาง' ? 'bg-yellow-950/30 text-yellow-400 border-yellow-900/50' :
                          'bg-blue-950/30 text-blue-400 border-blue-900/50'
                        }`}>
                          {chem.risk_level}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {(chem.quantity || 0) <= 10 ? (
                          <div className="flex items-center gap-1.5 text-red-400 font-bold bg-red-950/30 px-2.5 py-1 rounded-lg w-fit border border-red-900/50">
                            <AlertCircle size={14} />
                            {chem.quantity || 0} {chem.unit}
                          </div>
                        ) : (
                          <span className="text-slate-200 font-medium">{chem.quantity} <span className="text-slate-500">{chem.unit}</span></span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right flex justify-end items-center gap-2">
                        <Link href={`/print/${chem.id}`} target="_blank" className="p-2 text-slate-400 hover:text-green-400 bg-slate-900/50 rounded-lg hover:bg-green-900/30 transition-all border border-transparent hover:border-green-900/50" title="พิมพ์ฉลาก">
                          <Printer size={16} />
                        </Link>
                        <button onClick={() => handleOpenEdit(chem)} className="p-2 text-slate-400 hover:text-blue-400 bg-slate-900/50 rounded-lg hover:bg-blue-900/30 transition-all border border-transparent hover:border-blue-900/50" title="แก้ไข">
                          <Edit size={16} />
                        </button>
                        <button onClick={() => handleDelete(chem.id, chem.name_th)} className="p-2 text-slate-400 hover:text-red-400 bg-slate-900/50 rounded-lg hover:bg-red-900/30 transition-all border border-transparent hover:border-red-900/50" title="ลบ">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  
                  {paginatedChemicals.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-slate-500">
                        ไม่พบข้อมูลสารเคมีที่ค้นหา
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
          
          {!isLoading && totalPages > 1 && (
            <div className="flex justify-between items-center p-4 border-t border-slate-800 bg-[#0a0a0a]">
              <span className="text-sm text-slate-500">
                แสดง {(currentPage * itemsPerPage) + 1} ถึง {Math.min((currentPage + 1) * itemsPerPage, filteredChemicals.length)} จาก {filteredChemicals.length} รายการ
              </span>
              <div className="flex gap-2">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(0, p - 1))} 
                  disabled={currentPage === 0}
                  className="px-4 py-2 rounded-lg bg-[#111] border border-slate-800 text-slate-300 disabled:opacity-30 hover:bg-slate-800 transition-colors text-sm font-medium"
                >
                  ก่อนหน้า
                </button>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))} 
                  disabled={currentPage >= totalPages - 1}
                  className="px-4 py-2 rounded-lg bg-[#111] border border-slate-800 text-slate-300 disabled:opacity-30 hover:bg-slate-800 transition-colors text-sm font-medium"
                >
                  ถัดไป
                </button>
              </div>
            </div>
          )}
          <UsageLogTable />

        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-center p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Beaker className="text-green-500" /> {isEditing ? 'แก้ไขข้อมูลและสต๊อก' : 'เพิ่มสารเคมีใหม่'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white"><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveChemical} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm text-slate-400 mb-1">ชื่อ (TH) *</label><input type="text" required value={formData.nameTH} onChange={(e) => setFormData({...formData, nameTH: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-green-600" /></div>
                <div><label className="block text-sm text-slate-400 mb-1">ชื่อ (EN) *</label><input type="text" required value={formData.nameEN} onChange={(e) => setFormData({...formData, nameEN: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-green-600" /></div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm text-slate-400 mb-1">สูตรโมเลกุล *</label><input type="text" required value={formData.formula} onChange={(e) => setFormData({...formData, formula: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white font-mono focus:border-green-600" /></div>
                <div><label className="block text-sm text-slate-400 mb-1">CAS Number</label><input type="text" value={formData.cas} onChange={(e) => setFormData({...formData, cas: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white font-mono focus:border-green-600" /></div>
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1 mt-2">รายละเอียดเชิงลึก (Description)</label>
                <textarea 
                  rows={3}
                  value={formData.description} 
                  onChange={(e) => setFormData({...formData, description: e.target.value})} 
                  placeholder="เช่น คุณสมบัติพิเศษ, แหล่งที่มา, หมายเหตุการใช้งาน..."
                  className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-green-600 resize-none" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 bg-blue-950/20 border border-blue-900/30 rounded-xl mt-4">
                <div>
                  <label className="block text-sm text-blue-400 font-medium mb-1">จำนวนคงเหลือ</label>
                  <input type="number" min="0" step="0.1" required value={formData.quantity} onChange={(e) => setFormData({...formData, quantity: Number(e.target.value)})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-blue-600" />
                </div>
                <div>
                  <label className="block text-sm text-blue-400 font-medium mb-1">หน่วย (Unit)</label>
                  <select value={formData.unit} onChange={(e) => setFormData({...formData, unit: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-blue-600">
                    <option value="ml">มิลลิลิตร (ml)</option>
                    <option value="L">ลิตร (L)</option>
                    <option value="g">กรัม (g)</option>
                    <option value="kg">กิโลกรัม (kg)</option>
                    <option value="ขวด">ขวด/ขวดแก้ว</option>
                  </select>
                </div>
              </div>

              <div><label className="block text-sm text-slate-400 mb-1 mt-4">ระดับความเสี่ยง</label><select value={formData.riskLevel} onChange={(e) => setFormData({...formData, riskLevel: e.target.value})} className="w-full bg-[#111] border border-slate-800 rounded-lg py-2 px-3 text-white focus:border-green-600"><option value="ความเสี่ยงต่ำ">ความเสี่ยงต่ำ</option><option value="ความเสี่ยงปานกลาง">ความเสี่ยงปานกลาง</option><option value="ความเสี่ยงสูง">ความเสี่ยงสูง</option></select></div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
                <button type="button" disabled={isSaving} onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-50">ยกเลิก</button>
                <button type="submit" disabled={isSaving} className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg flex items-center gap-2"><Save size={16} /> {isSaving ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}