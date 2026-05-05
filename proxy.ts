import { NextRequest, NextResponse } from 'next/server';

const protectedRoutes = ['/dashboard'];
const publicRoutes = ['/login', '/'];

export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtected = protectedRoutes.some((r) => path.startsWith(r));
  const isPublic = publicRoutes.includes(path);

  // Optimistic check — Redis verification happens in the page/action
  const sessionId = req.cookies.get('session_id')?.value;

  if (isProtected && !sessionId) {
    return NextResponse.redirect(new URL('/login', req.nextUrl));
  }

  if (isPublic && sessionId && path !== '/') {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.png$).*)'],
};
