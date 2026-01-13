import { Controller, Post, Req, Res, HttpCode, HttpStatus } from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../prisma/prisma.service';
import { Response } from 'express';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', { apiVersion: '2022-11-15' });

@Controller('webhooks')
export class StripeWebhookController {
  constructor(private prisma: PrismaService) {}

  @Post('stripe')
  @HttpCode(HttpStatus.OK)
  async handle(@Req() req: any, @Res() res: Response) {
    const sig = req.headers['stripe-signature'] as string | undefined;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    let event: any;

    try {
      if (webhookSecret && sig) {
        event = stripe.webhooks.constructEvent(req.rawBody, sig, webhookSecret);
      } else {
        // Fallback (no secret set) — trust parsed body (only for local testing)
        event = req.body;
      }
    } catch (err: any) {
      console.error('Stripe webhook signature verification failed:', err?.message || err);
      return res.status(400).send(`Webhook Error: ${err?.message || 'Invalid signature'}`);
    }

    const type = event.type;
    const data = event.data?.object || {};

    if (type === 'payment_intent.succeeded') {
      const pi = data as any;
      const metadata = (pi.metadata as any) || {};
      const userId = metadata.userId;
      const amountCents = pi.amount_received || pi.amount || 0;
      const amount = Number(amountCents) / 100;
      const currency = (pi.currency || 'usd').toLowerCase();

      try {
        // idempotency: skip if we've processed this Stripe event
        const exists = await this.prisma.transaction.findUnique({ where: { stripeEventId: event.id } });
        if (exists) return res.json({ received: true });

        // find or create account for user/currency
        let account = await this.prisma.account.findFirst({ where: { userId, currency } });
        if (!account) {
          account = await this.prisma.account.create({ data: { userId, currency, balance: amount.toFixed(2), availableBalance: amount.toFixed(2) } });
        } else {
          const newBalance = (Number(account.balance) + amount).toFixed(2);
          const newAvailable = (Number(account.availableBalance) + amount).toFixed(2);
          account = await this.prisma.account.update({ where: { id: account.id }, data: { balance: newBalance, availableBalance: newAvailable } });
        }

        // create transaction record
        await this.prisma.transaction.create({
          data: {
            accountId: account.id,
            type: 'deposit',
            amount: amount.toFixed(2),
            status: 'succeeded',
            ref: pi.id,
            stripeEventId: event.id,
          },
        });

        return res.json({ received: true });
      } catch (err) {
        console.error('Error handling payment_intent.succeeded webhook:', err);
        return res.status(500).send('Internal error');
      }
    }

    // Acknowledge other event types
    res.json({ received: true });
  }
}
