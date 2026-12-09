"use client";

import { useEffect, useState } from 'react';
import { hybridDB } from '@/lib/supabase';
import { History, Loader2, Download, Search } from 'lucide-react';

export default function UsageLogTable({ labId }: { labId?: string }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchLogs();
  }, [labId]);

  const fetchLogs = async () => {
    setIsLoading(true);
    const data = await hybridDB.getUsageLogs(labId);
    setLogs(data);
    setIsLoading(false);
  };

  const formatAmount = (raw: any): { text: string; isPositive: boolean } => {
    const str = String(raw ?? '0').trim();
    if (str.startsWith('+')) {
      return { text: str, isPositive: true };
    }
    if (str.startsWith('-')) {
      return { text: str, isPositive: false };
    }
    return { text: `-${str}`, isPositive: false };
  };

  const handleExportCSV = () => {
    if (logs.length === 0) {
      alert("ไม่มีข้อมูลสำหรับส่งออก");
      return;
    }

    const headers = ["วันที่และเวลา", "ชื่อสารเคมี", "สูตรเคมี", "จำนวนที่เปลี่ยนแปลง", "หน่วย", "ผู้ดำเนินการ", "วัตถุประสงค์"];
    const rows = logs.map(log => {
      const formatted = formatAmount(log.amount);
      return [
        `"${new Date(log.created_at).toLocaleString('th-TH')}"`,
        `"${log.chemical_name || ''}"`,
        `"${log.chemical_formula || ''}"`,
        `"${formatted.text}"`,
        `"${log.unit || ''}"`,
        `"${log.action_by || ''}"`,
        `"${log.purpose || 'เบิกทดลอง'}"`
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ChemSafe_Audit_Trail_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter(l => 
    (l.chemical_name && l.chemical_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (l.action_by && l.action_by.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (l.purpose && l.purpose.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="bg-white dark:bg-[#0e121b] border border-slate-200 dark:border-slate-800/90 rounded-3xl overflow-hidden shadow-xs">
      
      {/* Table Header Controls */}
      <div className="p-5 md:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base md:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <History className="text-blue-600 dark:text-blue-400" size={20} />
            ตารางบันทึกประวัติการเบิกจ่ายและปรับสต็อก (Audit Trail)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">บันทึกความเคลื่อนไหวทุกครั้งที่จ่ายสาร ตัดสต็อกหน้าตู้ หรือเติมสารเข้าคลัง</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="ค้นหาชื่อสาร, ผู้ดำเนินการ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-50 dark:bg-[#131722] border border-slate-200 dark:border-slate-700 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            onClick={handleExportCSV}
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <Download size={14} /> ส่งออก CSV
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-[#11141c] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-6 py-3.5 font-bold text-xs uppercase">วัน-เวลาที่ทำรายการ</th>
              <th className="px-6 py-3.5 font-bold text-xs uppercase">ชื่อสารเคมี</th>
              <th className="px-6 py-3.5 font-bold text-xs uppercase">จำนวนเปลี่ยนแปลง</th>
              <th className="px-6 py-3.5 font-bold text-xs uppercase">ผู้ดำเนินการ</th>
              <th className="px-6 py-3.5 font-bold text-xs uppercase">รายการ / วัตถุประสงค์</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-blue-600 dark:text-blue-400">
                  <Loader2 className="animate-spin inline mr-2" size={20} /> กำลังโหลดประวัติ...
                </td>
              </tr>
            ) : filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-400 text-xs">
                  ยังไม่มีประวัติการเบิกจ่ายหรือปรับสต็อกในห้องปฏิบัติการนี้
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => {
                const formatted = formatAmount(log.amount);
                return (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                    <td className="px-6 py-3.5 text-xs font-mono text-slate-500 dark:text-slate-400">
                      {new Date(log.created_at).toLocaleString('th-TH')}
                    </td>
                    <td className="px-6 py-3.5">
                      <strong className="text-slate-900 dark:text-white font-bold text-sm">{log.chemical_name}</strong>
                      {log.chemical_formula && (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono ml-2">({log.chemical_formula})</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-bold text-sm">
                      <span className={formatted.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                        {formatted.text} {log.unit}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-blue-700 dark:text-blue-300 font-medium">
                      {log.action_by}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      {log.purpose || 'การทดลองวิชาการ'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
