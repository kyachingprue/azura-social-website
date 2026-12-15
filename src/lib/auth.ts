import {PrismaAdapter} from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {prisma} from '@/src/lib/prisma';
import {
  credentialsSchema,
  firebaseCredentialsSchema,
} from '@/src/lib/auth-schemas';
import {verifyFirebaseIdToken} from '@/src/lib/firebase-token';
import {UserRole} from '@/src/types';

function toAppRole(role: 'NORMAL_USER' | 'BUSINESS_ACCOUNT' | 'MODERATOR' | 'ADMIN') {
  const roles = {
    NORMAL_USER: UserRole.NORMAL_USER,
    BUSINESS_ACCOUNT: UserRole.BUSINESS_ACCOUNT,
    MODERATOR: UserRole.MODERATOR,
    ADMIN: UserRole.ADMIN,
  } as const;
  return roles[role];
}

export const {handlers, auth, signIn, signOut} = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: '/login',
  },
  providers: [
    Credentials({
      id: 'credentials',
      name: 'Email and password',
      credentials: {
        email: {label: 'Email', type: 'email'},
        password: {label: 'Password', type: 'password'},
        idToken: {label: 'Firebase ID token', type: 'text'},
      },
      authorize: async (credentials) => {
        const firebaseResult = firebaseCredentialsSchema.safeParse({
          idToken: credentials.idToken,
        });

        if (firebaseResult.success) {
          const firebaseUser = await verifyFirebaseIdToken(
            firebaseResult.data.idToken
          );
          const user = await prisma.user.upsert({
            where: {email: firebaseUser.email},
            update: {
              name: firebaseUser.name,
              image: firebaseUser.image,
              emailVerified: new Date(),
            },
            create: {
              email: firebaseUser.email,
              name: firebaseUser.name,
              image: firebaseUser.image,
              emailVerified: new Date(),
              username: firebaseUser.email.split('@')[0].replace(/[^a-z0-9_.]/gi, ''),
              accounts: {
                create: {
                  type: 'oauth',
                  provider: 'firebase',
                  providerAccountId: firebaseUser.firebaseUid,
                },
              },
            },
          });

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image,
            role: toAppRole(user.role),
          };
        }

        const result = credentialsSchema.safeParse(credentials);
        if (!result.success) return null;

        const user = await prisma.user.findUnique({
          where: {email: result.data.email},
        });
        if (!user?.passwordHash || user.status !== 'ACTIVE') return null;

        const passwordMatches = await bcrypt.compare(
          result.data.password,
          user.passwordHash
        );
        if (!passwordMatches) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: toAppRole(user.role),
        };
      },
    }),
  ],
  callbacks: {
    jwt({token, user}) {
      if (user) {
        token.userId = user.id;
        token.role = user.role ?? UserRole.NORMAL_USER;
      }
      return token;
    },
    session({session, token}) {
      if (session.user) {
        session.user.id = token.userId as string;
        session.user.role = token.role as UserRole;
      }
      return session;
    },
  },
});
