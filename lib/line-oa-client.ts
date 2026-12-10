function checkIsDemoDatabaseMode(): boolean {
  const explicitMode = (process.env.NEXT_PUBLIC_DATABASE_MODE || '').trim().toLowerCase();
  if (explicitMode === 'cloud' || explicitMode === 'production') return false;
  if (explicitMode === 'local' || explicitMode === 'demo' || explicitMode === 'mock') return true;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const isConfigured = Boolean(
    supabaseUrl &&
      supabaseKey &&
      !supabaseUrl.includes('your-project-id') &&
      !supabaseKey.includes('your_supabase_anon_key')
  );
  if (process.env.NODE_ENV === 'production' && isConfigured) {
    return false;
  }
  return true;
}

export interface LineFlexAlertPayload {
  toLineUserId?: string;
  recipientName: string;
  badge: string;
  badgeColor: 'emerald' | 'amber' | 'red' | 'blue' | 'purple';
  title: string;
  details: string[];
}

export function emitLineDemoToast(payload: LineFlexAlertPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('chemsafe:line-preview', {
      detail: {
        ...payload,
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      },
    })
  );
}

export async function dispatchLineOaAlert(
  payload: LineFlexAlertPayload,
  options?: { showToastIfSimulated?: boolean }
): Promise<{ ok: boolean; simulated?: boolean; message?: string }> {
  const isMock = checkIsDemoDatabaseMode();
  const cleanLineId = (payload.toLineUserId || '').trim();

  try {
    if (cleanLineId) {
      const resp = await fetch('/api/notifications/line', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          toLineUserId: cleanLineId,
          isDemoMode: isMock,
        }),
      });
      const data = await resp.json();
      if (data.simulated && (isMock || options?.showToastIfSimulated)) {
        emitLineDemoToast(payload);
      }
      return data;
    }

    // In local Demo mode, show the LINE OA Flex Message simulator card even before linking a real LINE ID
    if (isMock) {
      emitLineDemoToast(payload);
      return { ok: true, simulated: true };
    }

    return {
      ok: false,
      message: 'ผู้รับยังไม่ได้ผูก LINE User ID ในหน้าตั้งค่าโปรไฟล์',
    };
  } catch (err: any) {
    if (isMock) {
      emitLineDemoToast(payload);
      return { ok: true, simulated: true };
    }
    return { ok: false, message: err?.message || 'ส่งแจ้งเตือน LINE ไม่สำเร็จ' };
  }
}
