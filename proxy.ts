import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';

const protectedPrefixes = [
  '/business',
  '/moderator',
  '/admin',
  '/explore',
  '/reels',
  '/messages',
  '/notifications',
  '/profile',
  '/settings',
];

export default auth((request) => {
  const pathname = request.nextUrl.pathname;
  const isProtected = pathname === '/' || protectedPrefixes.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isProtected && !request.auth) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === '/login' && request.auth) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
