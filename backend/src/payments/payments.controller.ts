import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', { apiVersion: '2022-11-15' });

@Controller('accounts')
export class PaymentsController {
  @Post('deposit')
  @HttpCode(HttpStatus.CREATED)
  async deposit(@Body() body: { amount: number; currency?: string; userId?: string }) {
    // amount in main currency units (e.g. 100.50) — convert to cents
    const cents = Math.round((body.amount || 0) * 100);
    const currency = body.currency || 'usd';
    const paymentIntent = await stripe.paymentIntents.create({
      amount: cents,
      currency,
      metadata: { userId: body.userId || 'unknown' },
    });
    return { clientSecret: paymentIntent.client_secret, id: paymentIntent.id };
  }
}
