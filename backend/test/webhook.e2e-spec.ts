import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Stripe Webhook (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);

    // clean DB
    await prisma.transaction.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('creates account and transaction on payment_intent.succeeded', async () => {
    const event = {
      id: 'evt_test_1',
      type: 'payment_intent.succeeded',
      data: {
        object: {
          id: 'pi_test_1',
          amount_received: 2500,
          currency: 'usd',
          metadata: { userId: 'user_test_123' }
        }
      }
    };

    const res = await request(app.getHttpServer()).post('/api/webhooks/stripe').send(event).expect(200);
    expect(res.body.received).toBe(true);

    // verify DB
    const tx = await prisma.transaction.findUnique({ where: { stripeEventId: 'evt_test_1' } });
    expect(tx).toBeTruthy();
    expect(String(tx?.amount)).toBe('25'); // 2500 cents -> 25.00

    const acct = await prisma.account.findFirst({ where: { userId: 'user_test_123' } });
    expect(acct).toBeTruthy();
    expect(String(acct?.balance)).toBe('25');
  });
});