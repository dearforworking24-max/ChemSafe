import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import tls from 'node:tls';

export const runtime = 'nodejs';

function getOtpHmacSecret(): string {
  return (
    process.env.OTP_SECRET_KEY ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'chemsafe-otp-hmac-secret-2026'
  );
}

function computeOtpSignature(email: string, otp: string, expiresAt: number): string {
  return crypto
    .createHmac('sha256', getOtpHmacSecret())
    .update(`${email.toLowerCase()}:${otp}:${expiresAt}`)
    .digest('hex');
}

// Zero-dependency TLS SMTP client for Gmail SMTP (smtp.gmail.com:465)
async function sendGmailSmtpOtp(params: {
  gmailUser: string;
  gmailAppPassword: string;
  toEmail: string;
  otp: string;
}): Promise<void> {
  const cleanUser = params.gmailUser.trim();
  const cleanAppPass = params.gmailAppPassword.replace(/\s+/g, '');
  const to = params.toEmail.trim();

  const subjectUtf8 = `=?UTF-8?B?${Buffer.from(
    `รหัสยืนยันรีเซ็ตรหัสผ่าน ChemSafe (OTP: ${params.otp})`,
    'utf8'
  ).toString('base64')}?=`;

  const htmlBody = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
      <h2 style="color: #149b5f; margin-top: 0;">ChemSafe — ยืนยันการตั้งรหัสผ่านใหม่</h2>
      <p style="color: #334155; font-size: 14px;">รหัส OTP 6 หลักสำหรับตั้งรหัสผ่านใหม่ของบัญชี <strong>${to}</strong> คือ:</p>
      <div style="background: #f0fdf4; border: 1px solid #86efac; border-radius: 12px; padding: 16px; text-align: center; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #166534; margin: 16px 0;">
        ${params.otp}
      </div>
      <p style="color: #64748b; font-size: 12px;">รหัสนี้มีอายุการใช้งาน 10 นาที หากคุณไม่ได้เป็นผู้ร้องขอ กรุณาเพิกเฉยต่ออีเมลฉบับนี้</p>
    </div>
  `.trim();

  const mimeMessage = [
    `From: "ChemSafe Security" <${cleanUser}>`,
    `To: <${to}>`,
    `Subject: ${subjectUtf8}`,
    'MIME-Version: 1.0',
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(htmlBody, 'utf8').toString('base64'),
    '.',
    '',
  ].join('\r\n');

  await new Promise<void>((resolve, reject) => {
    const socket = tls.connect(
      {
        host: 'smtp.gmail.com',
        port: 465,
        servername: 'smtp.gmail.com',
        timeout: 12000,
      },
      () => {}
    );

    const commands = [
      'EHLO chemsafe.local',
      'AUTH LOGIN',
      Buffer.from(cleanUser, 'utf8').toString('base64'),
      Buffer.from(cleanAppPass, 'utf8').toString('base64'),
      `MAIL FROM:<${cleanUser}>`,
      `RCPT TO:<${to}>`,
      'DATA',
      mimeMessage,
      'QUIT',
    ];

    let step = 0;
    let buffer = '';

    socket.setEncoding('utf8');
    socket.on('timeout', () => {
      socket.destroy();
      reject(new Error('หมดเวลาเชื่อมต่อเซิร์ฟเวอร์อีเมล SMTP'));
    });

    socket.on('error', err => {
      reject(err);
    });

    socket.on('data', chunk => {
      buffer += chunk;
      const lines = buffer.split('\r\n');
      buffer = lines.pop() || '';

      const lastComplete = lines.filter(Boolean).pop();
      if (!lastComplete || lastComplete[3] === '-') return;

      const code = Number(lastComplete.slice(0, 3));
      if (code >= 400) {
        socket.destroy();
        reject(new Error(`SMTP Error (${code}): กรุณาตรวจสอบ GMAIL_USER และ GMAIL_APP_PASSWORD`));
        return;
      }

      if (step < commands.length) {
        const cmd = commands[step++];
        socket.write(cmd.endsWith('\r\n') ? cmd : `${cmd}\r\n`);
      } else {
        socket.end();
        resolve();
      }
    });

    socket.on('end', () => {
      if (step >= commands.length - 1) resolve();
    });
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = body?.action;
    const cleanEmail = String(body?.email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json({ ok: false, message: 'รูปแบบอีเมลไม่ถูกต้อง' }, { status: 400 });
    }

    if (action === 'send') {
      const otp = String(crypto.randomInt(100000, 1000000));
      const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
      const signature = computeOtpSignature(cleanEmail, otp, expiresAt);
      const challengeToken = Buffer.from(
        JSON.stringify({ email: cleanEmail, expiresAt, signature }),
        'utf8'
      ).toString('base64url');

      const gmailUser = (process.env.GMAIL_USER || '').trim();
      const gmailAppPassword = (process.env.GMAIL_APP_PASSWORD || '').trim();
      const isDemoMode = Boolean(body?.isDemoMode) && process.env.NODE_ENV !== 'production';

      if (gmailUser && gmailAppPassword) {
        await sendGmailSmtpOtp({
          gmailUser,
          gmailAppPassword,
          toEmail: cleanEmail,
          otp,
        });
        return NextResponse.json({
          ok: true,
          delivery: 'email',
          challengeToken,
        });
      }

      if (isDemoMode) {
        return NextResponse.json({
          ok: true,
          delivery: 'demo_preview',
          demoOtp: otp,
          challengeToken,
        });
      }

      return NextResponse.json({
        ok: false,
        smtpConfigured: false,
        message:
          'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า GMAIL_USER และ GMAIL_APP_PASSWORD สำหรับส่งอีเมลอัตโนมัติ กรุณาใช้แท็บ "แจ้งผู้ดูแลรีเซ็ตให้ในระบบ" แทนครับ',
      });
    }

    if (action === 'verify') {
      const otp = String(body?.otp || '').trim();
      const challengeToken = String(body?.challengeToken || '').trim();
      if (!otp || !challengeToken) {
        return NextResponse.json({ ok: false, message: 'ข้อมูลยืนยัน OTP ไม่ครบถ้วน' }, { status: 400 });
      }

      let decoded: { email: string; expiresAt: number; signature: string };
      try {
        decoded = JSON.parse(Buffer.from(challengeToken, 'base64url').toString('utf8'));
      } catch {
        return NextResponse.json({ ok: false, message: 'รหัสอ้างอิง OTP ไม่ถูกต้อง' }, { status: 400 });
      }

      if (decoded.email !== cleanEmail) {
        return NextResponse.json({ ok: false, message: 'อีเมลไม่ตรงกับคำขอ OTP เดิม' }, { status: 400 });
      }

      if (Date.now() > Number(decoded.expiresAt)) {
        return NextResponse.json({ ok: false, message: 'รหัส OTP หมดอายุแล้ว (เกิน 10 นาที) กรุณากดขอรหัสใหม่' }, { status: 400 });
      }

      const expectedSig = computeOtpSignature(cleanEmail, otp, decoded.expiresAt);
      const a = Buffer.from(expectedSig, 'hex');
      const b = Buffer.from(String(decoded.signature || ''), 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json({ ok: false, message: 'รหัส OTP 6 หลักไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' }, { status: 400 });
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: false, message: 'คำสั่งไม่ถูกต้อง' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, message: err?.message || 'เกิดข้อผิดพลาดในการประมวลผล OTP' },
      { status: 500 }
    );
  }
}
