import {NextResponse} from 'next/server';
import {z} from 'zod';
import {auth} from '@/src/lib/auth';
import {getStripe} from '@/src/lib/stripe';

const checkoutSchema = z.object({
  planCode: z.enum(['starter', 'growth', 'enterprise']),
  billingCycle: z.enum(['monthly', 'annual']),
});

const priceIds = {
  starter: process.env.STRIPE_PRICE_STARTER,
  growth: process.env.STRIPE_PRICE_GROWTH,
  enterprise: process.env.STRIPE_PRICE_ENTERPRISE,
};

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({error: 'Unauthorized.'}, {status: 401});
  }

  const result = checkoutSchema.safeParse(await request.json());
  if (!result.success) {
    return NextResponse.json({error: 'Invalid billing selection.'}, {status: 400});
  }

  const priceId = priceIds[result.data.planCode];
  if (!priceId) {
    return NextResponse.json(
      {error: 'This plan is not configured.'},
      {status: 503}
    );
  }

  const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
  const checkout = await getStripe().checkout.sessions.create({
    mode: 'subscription',
    customer_email: session.user.email ?? undefined,
    line_items: [{price: priceId, quantity: 1}],
    success_url: `${appUrl}/business/billing?checkout=success`,
    cancel_url: `${appUrl}/business/billing?checkout=canceled`,
    metadata: {
      userId: session.user.id,
      planCode: result.data.planCode,
      billingCycle: result.data.billingCycle,
    },
    subscription_data: {
      metadata: {
        userId: session.user.id,
        planCode: result.data.planCode,
      },
    },
  });

  return NextResponse.json({url: checkout.url});
}
