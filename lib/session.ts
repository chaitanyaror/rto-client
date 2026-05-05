import { cookies } from 'next/headers';
import { getRedis } from '@/lib/redis';
import { refreshAccessToken, TOKEN_REFRESH_INTERVAL, type AuthUser } from '@/lib/passport';

const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days in seconds

export async function createSession(user: AuthUser): Promise<void> {
  const sessionId = crypto.randomUUID();
  const redis = await getRedis();
  await redis.set(`session:${sessionId}`, JSON.stringify(user), { EX: SESSION_TTL });

  const cookieStore = await cookies();
  cookieStore.set('session_id', sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: SESSION_TTL,
    path: '/',
  });
}

export async function verifySession(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get('session_id')?.value;
  if (!sessionId) return null;

  const redis = await getRedis();
  const raw = await redis.get(`session:${sessionId}`);
  if (!raw) return null;

  const user = JSON.parse(raw) as AuthUser;

  if (Date.now() >= user.tokenExpiresAt) {
    try {
      const newAccessToken = await refreshAccessToken(user.refreshToken);
      user.accessToken = newAccessToken;
      user.tokenExpiresAt = Date.now() + TOKEN_REFRESH_INTERVAL;
      await redis.set(`session:${sessionId}`, JSON.stringify(user), { KEEPTTL: true });
    } catch {
      await deleteSession();
      return null;
    }
  }

  return user;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get('session_id')?.value;

  if (sessionId) {
    const redis = await getRedis();
    await redis.del(`session:${sessionId}`);
  }

  cookieStore.delete('session_id');
}
