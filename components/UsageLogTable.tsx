"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { History, Loader2 } from 'lucide-react';

export default function UsageLogTable() {
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setIsLoading(true);
    // ดึงข้อมูลจากตาราง usage_logs เรียงลำดับจากล่าสุด
    const { data, error } = await supabase
      .from('usage_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20); // ดึงมาแค่ 20 รายการล่าสุดเพื่อความเร็ว

    if (data) setLogs(data);
    setIsLoading(false);
  };

  return (
    <div className="bg-[#0a0a0a] border border-slate-800 rounded-2xl overflow-hidden shadow-xl mt-8">
      <div className="p-6 border-b border-slate-800 flex items-center gap-2">
        <History className="text-blue-500" size={20} />
        <h2 className="text-lg font-semibold text-white">ประวัติการเบิกใช้สารเคมี (Audit Log)</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#111] text-slate-400">
            <tr>
              <th className="px-6 py-3 font-medium">เวลาที่ทำรายการ</th>
              <th className="px-6 py-3 font-medium">ชื่อสารเคมี</th>
              <th className="px-6 py-3 font-medium">จำนวนที่เบิก</th>
              <th className="px-6 py-3 font-medium">ดำเนินการโดย</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {isLoading ? (
              <tr><td colSpan={4} className="text-center py-8"><Loader2 className="animate-spin inline text-green-500" /></td></tr>
            ) : logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-900/50">
                <td className="px-6 py-4 text-slate-400 font-mono">
                  {new Date(log.created_at).toLocaleString('th-TH')}
                </td>
                <td className="px-6 py-4 text-white font-medium">{log.chemical_name}</td>
                <td className="px-6 py-4 text-emerald-400 font-bold">-{log.amount} {log.unit}</td>
                <td className="px-6 py-4 text-blue-400">{log.action_by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}