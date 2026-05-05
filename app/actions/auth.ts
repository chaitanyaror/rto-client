'use server';

import { redirect } from 'next/navigation';
import axios from 'axios';
import { authenticate } from '@/lib/passport';
import { createSession, deleteSession, verifySession } from '@/lib/session';

export type AuthState = { error: string } | undefined;

function validateEmail(email: string): string | null {
  if (!email) return 'Email is required.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  return null;
}

function validatePassword(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return null;
}

export async function loginAction(
  _prevState: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = (formData.get('email') as string)?.trim();
  const password = formData.get('password') as string;

  const emailError = validateEmail(email);
  if (emailError) return { error: emailError };

  const passwordError = validatePassword(password);
  if (passwordError) return { error: passwordError };

  let user;
  try {
    user = await authenticate(email, password);
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Authentication failed.' };
  }

  await createSession(user);
  redirect('/dashboard');
}

export async function logoutAction(): Promise<void> {
  const session = await verifySession();
  if (session) {
    try {
      await axios.post(
        `${process.env.RTO_API_URL}/auth/logout`,
        {},
        { headers: { Authorization: `Bearer ${session.accessToken}` } }
      );
    } catch {
      // proceed with local logout even if the API call fails
    }
  }
  await deleteSession();
  redirect('/login');
}
