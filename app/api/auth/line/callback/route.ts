import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

function sanitizeReturnTo(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const code = reqUrl.searchParams.get('code') || '';
  const stateParam = reqUrl.searchParams.get('state') || '';
  const oauthError = reqUrl.searchParams.get('error') || '';

  const clientId = (
    process.env.LINE_LOGIN_CHANNEL_ID ||
    process.env.NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID ||
    ''
  ).trim();
  const clientSecret = (process.env.LINE_LOGIN_CHANNEL_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/?line_error=missing_login_config', reqUrl.origin));
  }

  // Verify HMAC-signed state
  const [payloadB64, providedSig] = stateParam.split('.');
  if (!payloadB64 || !providedSig) {
    return NextResponse.redirect(new URL('/?line_error=invalid_state', reqUrl.origin));
  }

  const expectedSig = crypto
    .createHmac('sha256', clientSecret)
    .update(payloadB64, 'utf8')
    .digest('base64url');

  if (providedSig !== expectedSig) {
    return NextResponse.redirect(new URL('/?line_error=invalid_state', reqUrl.origin));
  }

  let parsedState: {
    userId?: string;
    email?: string;
    returnTo?: string;
    nonce?: string;
    exp?: number;
  } = {};

  try {
    parsedState = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  } catch {
    return NextResponse.redirect(new URL('/?line_error=invalid_state', reqUrl.origin));
  }

  const returnTo = sanitizeReturnTo(parsedState.returnTo);
  const redirectBack = (params: Record<string, string>) => {
    const dest = new URL(returnTo, reqUrl.origin);
    for (const [k, v] of Object.entries(params)) {
      dest.searchParams.set(k, v);
    }
    const res = NextResponse.redirect(dest);
    res.cookies.delete('chemsafe_line_oauth_nonce');
    return res;
  };

  if (oauthError) {
    return redirectBack({ line_error: 'cancelled' });
  }

  if (!parsedState.exp || Date.now() > parsedState.exp) {
    return redirectBack({ line_error: 'expired' });
  }

  const cookieStore = await cookies();
  const cookieNonce = cookieStore.get('chemsafe_line_oauth_nonce')?.value;
  if (cookieNonce && parsedState.nonce && cookieNonce !== parsedState.nonce) {
    return redirectBack({ line_error: 'invalid_nonce' });
  }

  if (!code) {
    return redirectBack({ line_error: 'missing_code' });
  }

  const callbackUrl =
    (process.env.LINE_LOGIN_CALLBACK_URL || '').trim() ||
    new URL('/api/auth/line/callback', reqUrl.origin).toString();

  try {
    // 1. Exchange authorization code for access token
    const tokenBody = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: callbackUrl,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const tokenResp = await fetch('https://api.line.me/oauth2/v2.1/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenBody.toString(),
    });

    if (!tokenResp.ok) {
      return redirectBack({ line_error: 'token_exchange_failed' });
    }

    const tokenData = await tokenResp.json();
    const userAccessToken = tokenData?.access_token;
    if (!userAccessToken) {
      return redirectBack({ line_error: 'token_exchange_failed' });
    }

    // 2. Fetch user's LINE profile (userId U... is shared across channels under the same Provider!)
    const profileResp = await fetch('https://api.line.me/v2/profile', {
      headers: { Authorization: `Bearer ${userAccessToken}` },
    });

    if (!profileResp.ok) {
      return redirectBack({ line_error: 'profile_fetch_failed' });
    }

    const lineProfile = await profileResp.json();
    const lineUserId = String(lineProfile?.userId || '').trim();
    const lineDisplayName = String(lineProfile?.displayName || 'LINE User').trim();

    if (!/^U[0-9a-fA-F]{32}$/.test(lineUserId)) {
      return redirectBack({ line_error: 'invalid_line_uid' });
    }

    // 3. Persist line_user_id directly into Supabase (when configured)
    const sbUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
    const sbKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
    if (sbUrl && sbKey && !sbUrl.includes('your-project-id')) {
      const sb = createClient(sbUrl, sbKey);
      if (parsedState.userId) {
        await sb
          .from('users')
          .update({ line_user_id: lineUserId, line_notify_enabled: true })
          .eq('id', parsedState.userId);
      } else if (parsedState.email) {
        await sb
          .from('users')
          .update({ line_user_id: lineUserId, line_notify_enabled: true })
          .ilike('email', parsedState.email);
      }
    }

    // 4. Best-effort welcome Flex Message via Messaging API if LINE_CHANNEL_ACCESS_TOKEN is configured
    const channelAccessToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();
    if (channelAccessToken) {
      try {
        await fetch('https://api.line.me/v2/bot/message/push', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${channelAccessToken}`,
          },
          body: JSON.stringify({
            to: lineUserId,
            messages: [
              {
                type: 'flex',
                altText: '[ChemSafe] เชื่อมต่อบัญชีแจ้งเตือน LINE สำเร็จแล้ว!',
                contents: {
                  type: 'bubble',
                  size: 'mega',
                  header: {
                    type: 'box',
                    layout: 'vertical',
                    backgroundColor: '#149B5F',
                    paddingAll: '14px',
                    contents: [
                      {
                        type: 'text',
                        text: 'ChemSafe • เชื่อมต่อบัญชีสำเร็จ',
                        color: '#FFFFFF',
                        weight: 'bold',
                        size: 'xs',
                      },
                      {
                        type: 'text',
                        text: 'พร้อมรับการแจ้งเตือนห้องปฏิบัติการ',
                        color: '#FFFFFF',
                        weight: 'bold',
                        size: 'md',
                        margin: 'xs',
                      },
                    ],
                  },
                  body: {
                    type: 'box',
                    layout: 'vertical',
                    spacing: 'sm',
                    paddingAll: '16px',
                    contents: [
                      {
                        type: 'text',
                        text: `บัญชี LINE: ${lineDisplayName}`,
                        size: 'xs',
                        color: '#334155',
                        wrap: true,
                      },
                      {
                        type: 'text',
                        text: `อีเมลระบบ: ${parsedState.email || '-'}`,
                        size: 'xs',
                        color: '#334155',
                        wrap: true,
                      },
                      {
                        type: 'text',
                        text: 'ระบบจะส่งแจ้งเตือนคำขอเบิกสาร สต็อกต่ำ และเหตุฉุกเฉินมายังแชทนี้โดยอัตโนมัติครับ',
                        size: 'xs',
                        color: '#149B5F',
                        wrap: true,
                      },
                    ],
                  },
                },
              },
            ],
          }),
        });
      } catch {
        // Ignore if user hasn't finished adding friend yet
      }
    }

    return redirectBack({
      line_linked: '1',
      line_uid: lineUserId,
      line_name: lineDisplayName,
    });
  } catch {
    return redirectBack({ line_error: 'unexpected_error' });
  }
}
