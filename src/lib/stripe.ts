import Stripe from 'stripe';
import {getServerEnv} from '@/src/lib/env';

export function getStripe() {
  const {STRIPE_SECRET_KEY} = getServerEnv();
  if (!STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not configured.');
  }
  return new Stripe(STRIPE_SECRET_KEY);
}
