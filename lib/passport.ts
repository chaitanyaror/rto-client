import axios, { isAxiosError } from 'axios';
import { Strategy as LocalStrategy } from 'passport-local';

export const TOKEN_REFRESH_INTERVAL = 45 * 60 * 1000; // 45 minutes in ms

export type AuthUser = {
  email: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiresAt: number; // Unix ms timestamp
};

type DoneFn = (
  err: Error | null,
  user?: AuthUser | false,
  info?: { message: string }
) => void;

async function verifyCredentials(
  email: string,
  password: string,
  done: DoneFn
): Promise<void> {
  try {
    const { data } = await axios.post<{
      token?: string;
      accessToken?: string;
      refreshToken?: string;
      error?: any;
      message?: string;
    }>(`${process.env.RTO_API_URL}/auth/login`, { email, password });

    const accessToken = data?.accessToken ?? data?.token;
    const refreshToken = data?.refreshToken;

    if (!accessToken) {
      return done(null, false, { message: 'Authentication failed: no token received.' });
    }
    if (!refreshToken) {
      return done(null, false, { message: 'Authentication failed: no refresh token received.' });
    }

    done(null, {
      email,
      accessToken,
      refreshToken,
      tokenExpiresAt: Date.now() + TOKEN_REFRESH_INTERVAL,
    });
  } catch (err) {
    if (isAxiosError(err) && err.response) {
      const data = err.response.data as { error?: any };
      const message =
        typeof data?.error === 'string'
          ? data.error
          : `Authentication failed with status ${err.response.status}.`;
      return done(null, false, { message });
    }
    done(err instanceof Error ? err : new Error('Unknown error'));
  }
}

export async function refreshAccessToken(refreshToken: string): Promise<string> {
  const { data } = await axios.post<{ token?: string; accessToken?: string }>(
    `${process.env.RTO_API_URL}/auth/refresh`,
    { refreshToken }
  );
  const newToken = data?.accessToken ?? data?.token;
  if (!newToken) throw new Error('Token refresh failed: no token received.');
  return newToken;
}

export const localStrategy = new LocalStrategy(
  { usernameField: 'email' },
  verifyCredentials
);

export async function authenticate(email: string, password: string): Promise<AuthUser> {
  return new Promise((resolve, reject) => {
    verifyCredentials(email, password, (err, user, info) => {
      if (err) reject(err);
      else if (!user) reject(new Error(info?.message ?? 'Authentication failed.'));
      else resolve(user);
    });
  });
}
