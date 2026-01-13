import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import axios from 'axios';

describe('KYC (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    await prisma.kycRecord.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();

    // create user with hashed password
    const bcrypt = require('bcrypt');
    const hash = await bcrypt.hash('x', 10);
    await prisma.user.create({ data: { id: 'kyc_user_1', email: 'kyc@test.local', password: hash } });
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns mock provider when ONFIDO_API_KEY absent', async () => {
    delete process.env.ONFIDO_API_KEY;
    const login = await request(app.getHttpServer()).post('/api/auth/login').send({ email: 'kyc@test.local', password: 'x' });
    const token = login.body.token;

    const res = await request(app.getHttpServer()).post('/api/kyc/init').set('Authorization', `Bearer ${token}`).send().expect(201);
    expect(res.body.provider).toBe('mock');

    const rec = await prisma.kycRecord.findFirst({ where: { userId: 'kyc_user_1' } });
    expect(rec).toBeTruthy();
    expect(rec?.provider).toBe('mock');
  });

  it('calls Onfido APIs when ONFIDO_API_KEY set (mocked)', async () => {
    process.env.ONFIDO_API_KEY = 'testkey';

    // mock axios calls
    const postSpy = jest.spyOn(axios, 'post').mockImplementation(async (url: string, body: any) => {
      if (url.includes('/applicants')) return { data: { id: 'app_1' } } as any;
      if (url.includes('/checks')) return { data: { id: 'check_1' } } as any;
      return { data: {} } as any;
    });

    const login = await request(app.getHttpServer()).post('/api/auth/login').send({ email: 'kyc@test.local', password: 'x' });
    const token = login.body.token;

    const res = await request(app.getHttpServer()).post('/api/kyc/init').set('Authorization', `Bearer ${token}`).send().expect(201);
    expect(res.body.provider).toBe('onfido');
    expect(res.body.providerRef).toBe('app_1');

    postSpy.mockRestore();
  });
});