import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Stripe Webhook (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    // clean DB
    await prisma.transaction.deleteMany();
    await prisma.account.deleteMany();
    await prisma.kycRecord.deleteMany();
    await prisma.portfolio.deleteMany();
    await prisma.user.deleteMany();
  });

  beforeEach(async () => {
    // create or update a test user that matches webhook metadata (idempotent)
    await prisma.user.upsert({
      where: { id: 'user_test_123' },
      update: { email: 'webhook@test.local', password: 'x' },
      create: { id: 'user_test_123', email: 'webhook@test.local', password: 'x' },
    });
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

  it('rejects webhook when stripe signature invalid (400)', async () => {
    // set webhook secret so controller tries to verify signature
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
    const badEvent = {
      id: 'evt_bad_sig',
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_bad_sig', amount_received: 1000, currency: 'usd', metadata: { userId: 'user_test_123' } } }
    };

    await request(app.getHttpServer()).post('/api/webhooks/stripe').set('stripe-signature','invalid_sig').send(badEvent).expect(400);

    delete process.env.STRIPE_WEBHOOK_SECRET;
  });

  it('is idempotent: repeated events do not duplicate transactions', async () => {
    const event = {
      id: 'evt_dup',
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_dup', amount_received: 1200, currency: 'usd', metadata: { userId: 'user_test_123' } } }
    };

    await request(app.getHttpServer()).post('/api/webhooks/stripe').send(event).expect(200);
    await request(app.getHttpServer()).post('/api/webhooks/stripe').send(event).expect(200);

    const txs = await prisma.transaction.findMany({ where: { stripeEventId: 'evt_dup' } });
    expect(txs.length).toBe(1);
  });

  it('returns 500 if referenced user does not exist', async () => {
    const eventNoUser = {
      id: 'evt_no_user',
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_no_user', amount_received: 500, currency: 'usd', metadata: { userId: 'no_such_user' } } }
    };

    await request(app.getHttpServer()).post('/api/webhooks/stripe').send(eventNoUser).expect(500);
  });

  it('acks unknown event types with 200', async () => {
    const other = { id: 'evt_other', type: 'charge.refunded', data: { object: {} } };
    const res = await request(app.getHttpServer()).post('/api/webhooks/stripe').send(other).expect(200);
    expect(res.body.received).toBe(true);
  });
});