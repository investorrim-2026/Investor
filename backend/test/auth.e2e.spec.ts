import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    // clean users and related records
    await prisma.transaction.deleteMany();
    await prisma.account.deleteMany();
    await prisma.kycRecord.deleteMany();
    await prisma.portfolio.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers and logs in a user', async () => {
    const email = `test+${Date.now()}@example.com`;
    const pw = 'password123';

    const r1 = await request(app.getHttpServer()).post('/api/auth/register').send({ email, password: pw, name: 'Test User' }).expect(201);
    expect(r1.body.token).toBeDefined();
    const token = r1.body.token;

    const r2 = await request(app.getHttpServer()).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(r2.body.user.email).toBe(email);

    const r3 = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password: pw }).expect(201);
    expect(r3.body.token).toBeDefined();
  });
});