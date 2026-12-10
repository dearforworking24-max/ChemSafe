"use client";

import { useEffect, useState } from 'react';
import { ShieldCheck, Copy, Check, KeyRound, X, ExternalLink } from 'lucide-react';

export interface HandoverCredentials {
  email: string;
  roleLabel: string;
  tempPassword?: string;
  organization?: string;
  labSummary?: string;
  note: string;
}

interface CredentialHandoverCardProps {
  creds: HandoverCredentials | null;
  accent?: 'purple' | 'emerald';
  onClose: () => void;
}

export default function CredentialHandoverCard({
  creds,
  accent = 'emerald',
  onClose,
}: CredentialHandoverCardProps) {
  const [copiedMode, setCopiedMode] = useState<'auto' | 'full' | 'pass' | null>(null);
  const [loginUrl, setLoginUrl] = useState('/login');

  const buildShareText = (originUrl: string, c: HandoverCredentials): string => {
    const lines = [`🔑 ข้อมูลบัญชีเข้าใช้งานระบบ ChemSafe`];
    lines.push(`• บทบาทสิทธิ์: ${c.roleLabel}`);
    if (c.organization) {
      lines.push(`• องค์กร / มหาวิทยาลัย: ${c.organization}`);
    }
    if (c.labSummary) {
      lines.push(`• ห้องปฏิบัติการ: ${c.labSummary}`);
    }
    lines.push(`• อีเมลเข้าสู่ระบบ: ${c.email}`);
    if (c.tempPassword) {
      lines.push(`• รหัสผ่านชั่วคราว: ${c.tempPassword}`);
    }
    lines.push(`• ลิงก์เข้าสู่ระบบ: ${originUrl}`);
    lines.push(
      c.tempPassword
        ? `(กรุณาเข้าสู่ระบบด้วยรหัสผ่านชั่วคราวเพื่อตั้งรหัสผ่านส่วนตัวใหม่ในการใช้งานครั้งแรก)`
        : `(${c.note})`
    );
    return lines.join('\n');
  };

  useEffect(() => {
    if (!creds) return;
    const url =
      typeof window !== 'undefined' ? `${window.location.origin}/login` : '/login';
    setLoginUrl(url);

    // Auto-copy formatted invitation card to clipboard immediately upon issuing credentials!
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      const fullText = buildShareText(url, creds);
      navigator.clipboard
        .writeText(fullText)
        .then(() => {
          setCopiedMode('auto');
        })
        .catch(() => {
          setCopiedMode(null);
        });
    }
  }, [creds?.email, creds?.tempPassword, creds?.labSummary]);

  if (!creds) return null;

  const isPurple = accent === 'purple';

  const handleCopyFull = async () => {
    const text = buildShareText(loginUrl, creds);
    await navigator.clipboard.writeText(text);
    setCopiedMode('full');
    setTimeout(() => setCopiedMode('auto'), 2500);
  };

  const handleCopyPassOnly = async () => {
    if (!creds.tempPassword) return;
    await navigator.clipboard.writeText(creds.tempPassword);
    setCopiedMode('pass');
    setTimeout(() => setCopiedMode('auto'), 2500);
  };

  return (
    <div
      className={`rounded-2xl p-5 space-y-3.5 shadow-md border animate-in fade-in duration-200 ${
        isPurple
          ? 'bg-purple-50/90 dark:bg-purple-950/35 border-purple-300 dark:border-purple-700/70'
          : 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700/70'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div
            className={`flex items-center gap-2 font-black text-sm ${
              isPurple
                ? 'text-purple-900 dark:text-purple-200'
                : 'text-emerald-900 dark:text-emerald-200'
            }`}
          >
            <ShieldCheck size={18} className="shrink-0" />
            <span>พร้อมส่งมอบบัญชีให้ {creds.roleLabel}</span>
          </div>
          {copiedMode && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-0.5 rounded-full">
              <Check size={12} />
              {copiedMode === 'pass'
                ? 'คัดลอกเฉพาะรหัสผ่านชั่วคราวแล้ว!'
                : copiedMode === 'full'
                ? 'คัดลอกชุดข้อความเชิญเข้าใช้งานซ้ำเรียบร้อย!'
                : 'คัดลอกข้อมูลบัญชีเข้า Clipboard อัตโนมัติแล้ว! (กด Ctrl+V ส่งทางแชท/LINE ได้ทันที)'}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 cursor-pointer"
          title="ปิดกล่องข้อความ"
        >
          <X size={16} />
        </button>
      </div>

      {/* Ready-to-Send Preview Box */}
      <pre className="bg-white dark:bg-[#0b0e16] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-slate-200 select-all">
        {buildShareText(loginUrl, creds)}
      </pre>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
        <p className="text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-1">
          <ExternalLink size={12} className="shrink-0" />
          <span>{creds.note}</span>
        </p>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {creds.tempPassword && (
            <button
              type="button"
              onClick={handleCopyPassOnly}
              className="bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <KeyRound size={13} className="text-amber-500" />
              คัดลอกเฉพาะรหัส
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyFull}
            className={`text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs ${
              isPurple
                ? 'bg-purple-600 hover:bg-purple-500'
                : 'bg-[#149b5f] hover:bg-emerald-600'
            }`}
          >
            <Copy size={14} />
            คัดลอกข้อความชุดเต็มส่งให้ผู้ใช้
          </button>
        </div>
      </div>
    </div>
  );
}
