import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

const HEX_BY_COLOR: Record<string, string> = {
  emerald: '#149B5F',
  amber: '#D97706',
  red: '#DC2626',
  blue: '#2563EB',
  purple: '#7C3AED',
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const toLineUserId = String(body?.toLineUserId || '').trim();
    const badge = String(body?.badge || 'ChemSafe Alert');
    const badgeColor = String(body?.badgeColor || 'emerald');
    const title = String(body?.title || 'การแจ้งเตือนจากระบบ ChemSafe');
    const details: string[] = Array.isArray(body?.details) ? body.details.map(String) : [];
    const isDemoMode = Boolean(body?.isDemoMode) && process.env.NODE_ENV !== 'production';

    const channelAccessToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();

    if (!channelAccessToken) {
      if (isDemoMode) {
        return NextResponse.json({
          ok: true,
          simulated: true,
          message: 'จำลองการส่ง LINE Flex Message สำเร็จ (โหมดทดสอบ)',
        });
      }
      return NextResponse.json({
        ok: false,
        configured: false,
        message:
          'ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN บนเซิร์ฟเวอร์ Production (สามารถเพิ่มคีย์จาก LINE Official Account ได้ใน Environment Variables)',
      });
    }

    if (!/^U[0-9a-fA-F]{32}$/.test(toLineUserId)) {
      if (isDemoMode) {
        return NextResponse.json({
          ok: true,
          simulated: true,
          message: 'จำลองการส่ง LINE Flex Message สำเร็จ (โหมดทดสอบ)',
        });
      }
      return NextResponse.json(
        {
          ok: false,
          message: 'รูปแบบ LINE User ID ไม่ถูกต้อง (ต้องขึ้นต้นด้วยตัว U ตามด้วยรหัส 32 ตัวอักษร)',
        },
        { status: 400 }
      );
    }

    const headerColor = HEX_BY_COLOR[badgeColor] || '#149B5F';

    const flexMessage = {
      type: 'flex',
      altText: `[ChemSafe] ${badge}: ${title}`,
      contents: {
        type: 'bubble',
        size: 'mega',
        header: {
          type: 'box',
          layout: 'vertical',
          backgroundColor: headerColor,
          paddingAll: '14px',
          contents: [
            {
              type: 'text',
              text: `ChemSafe • ${badge}`,
              color: '#FFFFFF',
              weight: 'bold',
              size: 'xs',
            },
            {
              type: 'text',
              text: title,
              color: '#FFFFFF',
              weight: 'bold',
              size: 'md',
              wrap: true,
              margin: 'xs',
            },
          ],
        },
        body: {
          type: 'box',
          layout: 'vertical',
          spacing: 'sm',
          paddingAll: '16px',
          contents: details.map(line => ({
            type: 'text',
            text: line,
            size: 'xs',
            color: '#334155',
            wrap: true,
          })),
        },
      },
    };

    const lineResp = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${channelAccessToken}`,
      },
      body: JSON.stringify({
        to: toLineUserId,
        messages: [flexMessage],
      }),
    });

    if (!lineResp.ok) {
      const errText = await lineResp.text();
      return NextResponse.json(
        { ok: false, message: `LINE Messaging API Error: ${errText}` },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, simulated: false });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, message: err?.message || 'เกิดข้อผิดพลาดในการส่ง LINE Push Message' },
      { status: 500 }
    );
  }
}
