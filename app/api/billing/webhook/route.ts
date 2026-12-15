import type Stripe from 'stripe';
import {NextResponse} from 'next/server';
import {prisma} from '@/src/lib/prisma';
import {getStripe} from '@/src/lib/stripe';

function toDate(timestamp: number) {
  return new Date(timestamp * 1000);
}

export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !webhookSecret) {
    return NextResponse.json({error: 'Webhook is not configured.'}, {status: 400});
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      await request.text(),
      signature,
      webhookSecret
    );
  } catch {
    return NextResponse.json({error: 'Invalid webhook signature.'}, {status: 400});
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.metadata?.userId;
    if (!userId || !session.subscription || !session.customer) return new Response(null, {status: 204});

    const subscription = await getStripe().subscriptions.retrieve(
      session.subscription.toString()
    );
    await prisma.subscription.upsert({
      where: {userId},
      create: {
        userId,
        stripeCustomerId: session.customer.toString(),
        stripeSubscriptionId: subscription.id,
        planCode: session.metadata?.planCode ?? 'starter',
        status: 'ACTIVE',
        currentPeriodEnd: toDate(subscription.items.data[0].current_period_end),
      },
      update: {
        stripeCustomerId: session.customer.toString(),
        stripeSubscriptionId: subscription.id,
        planCode: session.metadata?.planCode ?? 'starter',
        status: 'ACTIVE',
        currentPeriodEnd: toDate(subscription.items.data[0].current_period_end),
      },
    });
  }

  if (event.type === 'customer.subscription.updated') {
    const subscription = event.data.object;
    const status =
      subscription.status === 'active'
        ? 'ACTIVE'
        : subscription.status === 'past_due'
          ? 'PAST_DUE'
          : subscription.status === 'paused'
            ? 'PAUSED'
            : subscription.status === 'trialing'
              ? 'TRIALING'
              : 'CANCELED';

    await prisma.subscription.updateMany({
      where: {stripeSubscriptionId: subscription.id},
      data: {
        status,
        currentPeriodEnd: toDate(subscription.items.data[0].current_period_end),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
      },
    });
  }

  if (event.type === 'customer.subscription.deleted') {
    await prisma.subscription.updateMany({
      where: {stripeSubscriptionId: event.data.object.id},
      data: {status: 'CANCELED'},
    });
  }

  if (event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object;
    const subscriptionId =
      invoice.parent?.subscription_details?.subscription;
    if (!subscriptionId) {
      return new Response(null, {status: 204});
    }
    const subscription = await prisma.subscription.findUnique({
      where: {stripeSubscriptionId: subscriptionId.toString()},
      select: {userId: true},
    });
    if (!subscription) return new Response(null, {status: 204});

    await prisma.payment.upsert({
      where: {stripePaymentId: invoice.id},
      create: {
        userId: subscription.userId,
        stripePaymentId: invoice.id,
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'SUCCEEDED',
        description: invoice.description,
      },
      update: {
        amount: invoice.amount_paid,
        currency: invoice.currency,
        status: 'SUCCEEDED',
      },
    });
  }

  return new Response(null, {status: 204});
}
