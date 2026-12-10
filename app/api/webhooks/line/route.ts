import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET() {
  return NextResponse.json({ ok: true, service: 'ChemSafe LINE Messaging API Webhook Ready' });
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const channelSecret = (process.env.LINE_CHANNEL_SECRET || '').trim();
    const channelAccessToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();

    // Verify official LINE HMAC-SHA256 webhook signature when LINE_CHANNEL_SECRET is configured
    if (channelSecret) {
      const signature = request.headers.get('x-line-signature') || '';
      const expected = crypto
        .createHmac('sha256', channelSecret)
        .update(rawBody, 'utf8')
        .digest('base64');
      if (signature !== expected) {
        return NextResponse.json({ ok: false, error: 'Invalid LINE signature' }, { status: 401 });
      }
    }

    const payload = rawBody ? JSON.parse(rawBody) : { events: [] };
    const events: any[] = Array.isArray(payload.events) ? payload.events : [];

    for (const event of events) {
      const replyToken = event?.replyToken;
      const lineUserId = event?.source?.userId;
      if (!replyToken || !lineUserId || !channelAccessToken) continue;

      let replyText = `🧪 ChemSafe LINE Official Account\n\nรหัส LINE User ID ของคุณคือ:\n${lineUserId}\n\nวิธีผูกบัญชี:\n1) คัดลอกรหัส U... ด้านบนไปวางในเมนู "โปรไฟล์ส่วนตัว" บนเว็บ ChemSafe\nหรือ\n2) พิมพ์: ผูกบัญชี อีเมลของคุณ (เช่น ผูกบัญชี user@rsu.ac.th)`;

      if (event.type === 'message' && event.message?.type === 'text') {
        const text = String(event.message.text || '').trim();
        const linkMatch = text.match(/^(?:ผูกบัญชี|link)\s+([^\s@]+@[^\s@]+\.[^\s@]+)$/i);

        if (linkMatch) {
          const targetEmail = linkMatch[1].trim().toLowerCase();
          const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
          const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
          if (sbUrl && sbKey && !sbUrl.includes('your-project-id')) {
            const sb = createClient(sbUrl, sbKey);
            const { data: users } = await sb
              .from('users')
              .select('id, full_name, email')
              .ilike('email', targetEmail)
              .limit(1);

            if (users && users.length > 0) {
              const { error } = await sb
                .from('users')
                .update({ line_user_id: lineUserId, line_notify_enabled: true })
                .eq('id', users[0].id);

              if (!error) {
                replyText = `✅ ผูกบัญชี ChemSafe สำเร็จแล้ว!\n\nผู้ใช้งาน: ${users[0].full_name} (${users[0].email})\nระบบจะส่งการแจ้งเตือนการเบิกสาร สต็อกต่ำ และเหตุฉุกเฉินมายังแชทนี้โดยอัตโนมัติครับ`;
              }
            } else {
              replyText = `❌ ไม่พบอีเมล ${targetEmail} ในระบบ ChemSafe กรุณาตรวจสอบอีเมลที่ใช้ล็อกอินอีกครั้งครับ\n\n(LINE User ID ของคุณ: ${lineUserId})`;
            }
          }
        }
      }

      await fetch('https://api.line.me/v2/bot/message/reply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${channelAccessToken}`,
        },
        body: JSON.stringify({
          replyToken,
          messages: [{ type: 'text', text: replyText }],
        }),
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || 'Webhook error' }, { status: 500 });
  }
}
