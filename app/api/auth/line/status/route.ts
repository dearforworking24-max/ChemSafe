import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  const loginChannelId = (
    process.env.LINE_LOGIN_CHANNEL_ID ||
    process.env.NEXT_PUBLIC_LINE_LOGIN_CHANNEL_ID ||
    ''
  ).trim();
  const loginChannelSecret = (process.env.LINE_LOGIN_CHANNEL_SECRET || '').trim();
  const channelAccessToken = (process.env.LINE_CHANNEL_ACCESS_TOKEN || '').trim();
  const rawOaId = (
    process.env.NEXT_PUBLIC_LINE_OA_ID ||
    process.env.LINE_OA_ID ||
    '@710wtvax'
  ).trim();
  const oaBasicId = rawOaId.startsWith('@') ? rawOaId : `@${rawOaId}`;

  return NextResponse.json({
    ok: true,
    lineLoginConfigured: Boolean(loginChannelId && loginChannelSecret),
    lineMessagingConfigured: Boolean(channelAccessToken),
    oaBasicId,
  });
}
