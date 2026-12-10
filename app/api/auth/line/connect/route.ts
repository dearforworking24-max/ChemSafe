import { NextResponse } from 'next/server';
import crypto from 'node:crypto';

export const runtime = 'nodejs';

function sanitizeReturnTo(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/';
  }
  return raw;
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const userId = (reqUrl.searchParams.get('userId') || '').trim();
  const email = (reqUrl.searchParams.get('email') || '').trim().toLowerCase();
  const returnTo = sanitizeReturnTo(reqUrl.searchParams.get('returnTo'));

  const clientId = (
    process.env.LINE_LOGIN_CHANNEL_ID ||
    process.env.NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID ||
    ''
  ).trim();
  const clientSecret = (process.env.LINE_LOGIN_CHANNEL_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    const fallbackUrl = new URL(returnTo, reqUrl.origin);
    fallbackUrl.searchParams.set('line_error', 'missing_login_config');
    return NextResponse.redirect(fallbackUrl);
  }

  if (!userId && !email) {
    const fallbackUrl = new URL(returnTo, reqUrl.origin);
    fallbackUrl.searchParams.set('line_error', 'missing_user');
    return NextResponse.redirect(fallbackUrl);
  }

  const callbackUrl =
    (process.env.LINE_LOGIN_CALLBACK_URL || '').trim() ||
    new URL('/api/auth/line/callback', reqUrl.origin).toString();

  const nonce = crypto.randomBytes(16).toString('hex');
  const payloadObj = {
    userId,
    email,
    returnTo,
    nonce,
    exp: Date.now() + 10 * 60 * 1000,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', clientSecret)
    .update(payloadB64, 'utf8')
    .digest('base64url');
  const signedState = `${payloadB64}.${sig}`;

  const authorizeUrl = new URL('https://access.line.me/oauth2/v2.1/authorize');
  authorizeUrl.searchParams.set('response_type', 'code');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', callbackUrl);
  authorizeUrl.searchParams.set('state', signedState);
  authorizeUrl.searchParams.set('scope', 'profile openid');
  // Prompt user to add the linked LINE Official Account (@710wtvax) right on the login screen
  authorizeUrl.searchParams.set('bot_prompt', 'aggressive');

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set('chemsafe_line_oauth_nonce', nonce, {
    httpOnly: true,
    sameSite: 'lax',
    secure: reqUrl.protocol === 'https:',
    path: '/',
    maxAge: 600,
  });
  return response;
}
