import bcrypt from 'bcryptjs';
import {NextResponse} from 'next/server';
import {registerSchema} from '@/src/lib/auth-schemas';
import {prisma} from '@/src/lib/prisma';

export async function POST(request: Request) {
  const body = await request.json();
  const result = registerSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      {error: 'Please check your registration details.'},
      {status: 400}
    );
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        {email: result.data.email},
        {username: result.data.username},
      ],
    },
    select: {id: true},
  });

  if (existingUser) {
    return NextResponse.json(
      {error: 'An account with that email or username already exists.'},
      {status: 409}
    );
  }

  const passwordHash = await bcrypt.hash(result.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: result.data.name,
      username: result.data.username,
      email: result.data.email,
      passwordHash,
      role: 'NORMAL_USER',
    },
    select: {id: true, email: true, name: true},
  });

  return NextResponse.json({user}, {status: 201});
}
