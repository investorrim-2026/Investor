import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { PrismaService } from '../src/prisma/prisma.service';

async function run() {
  process.env.DATABASE_URL = process.env.DATABASE_URL || 'file:./dev.db';

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  await app.init();
  const prisma = app.get(PrismaService);

  // cleanup
  await prisma.transaction.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  try {
    // Auth flow
    const email = `test+${Date.now()}@example.com`;
    const pw = 'password123';

    const r1 = await request(app.getHttpServer()).post('/auth/register').send({ email, password: pw, name: 'Runner' });
    if (r1.status !== 201 || !r1.body.token) {
      console.error('Register response:', r1.status, r1.body);
      throw new Error('Register failed');
    }
    console.log('Register OK');
    const token = r1.body.token;

    const r2 = await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${token}`);
    if (r2.status !== 200 || r2.body.user.email !== email) throw new Error('Auth me failed');
    console.log('Auth me OK');
    // Webhook flow
    const event = {
      id: 'evt_runner_1',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_runner_1',
          amount_received: 5000,
          currency: 'usd',
          metadata: { userId: r1.body.user.id }
        }
      }
    };

    const r3 = await request(app.getHttpServer()).post('/webhooks/stripe').send(event);
    if (r3.status !== 200 || !r3.body.received) throw new Error('Webhook handling failed');
    console.log('Webhook handled OK');

    // Verify DB
    const tx = await prisma.transaction.findUnique({ where: { stripeEventId: 'evt_runner_1' } });
    if (!tx) throw new Error('Transaction not found');
    console.log('Transaction present OK');

    const acct = await prisma.account.findFirst({ where: { userId: r1.body.user.id } });
    if (!acct) throw new Error('Account not found');
    console.log('Account present OK');

    await app.close();
    console.log('\nALL TESTS PASSED');
    process.exit(0);
  } catch (err: any) {
    console.error('TEST FAILED:', err?.message || err);
    await app.close();
    process.exit(1);
  }
}

run();