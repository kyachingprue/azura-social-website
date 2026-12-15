import jwt from 'jsonwebtoken';
import {NextResponse} from 'next/server';
import {auth} from '@/src/lib/auth';

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const secret = process.env.SOCKET_TOKEN_SECRET;
  if (!secret || secret.length < 32) {
    return NextResponse.json(
      {error: 'Realtime service is not configured.'},
      {status: 503}
    );
  }

  const token = jwt.sign(
    {role: session.user.role},
    secret,
    {
      subject: session.user.id,
      expiresIn: '15m',
      issuer: 'azura-social',
      audience: 'azura-realtime',
    }
  );

  return NextResponse.json({token});
}
