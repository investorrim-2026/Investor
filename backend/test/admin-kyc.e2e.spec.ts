import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
const request = require('supertest');
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Admin KYC (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken: string;
  let userToken: string;
  let adminId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = app.get(PrismaService);

    await prisma.kycRecord.deleteMany();
    await prisma.transaction.deleteMany();
    await prisma.account.deleteMany();
    await prisma.portfolio.deleteMany();
    await prisma.user.deleteMany();

    // create admin user via register API so password is hashed
    const reg = await request(app.getHttpServer()).post('/api/auth/register').send({ email: 'adm@test.local', password: 'x' });
    adminId = reg.body.user.id;
    // elevate role directly in DB for test
    await prisma.user.update({ where: { id: adminId }, data: { role: 'admin' } });
    // create a KYC pending record for admin user
    await prisma.kycRecord.create({ data: { userId: adminId, provider: 'mock', providerRef: 'm1', status: 'pending' } });

    // login admin to get token
    const res = await request(app.getHttpServer()).post('/api/auth/login').send({ email: 'adm@test.local', password: 'x' });
    adminToken = res.body.token;

    // create regular user via register API
    const reg2 = await request(app.getHttpServer()).post('/api/auth/register').send({ email: 'u1@test.local', password: 'x' });
    userToken = reg2.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists pending records with admin token', async () => {
    const res = await request(app.getHttpServer()).get('/api/admin/kyc/queue').set('Authorization', `Bearer ${adminToken}`).expect(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('rejects non-admin token', async () => {
    await request(app.getHttpServer()).get('/api/admin/kyc/queue').set('Authorization', `Bearer ${userToken}`).expect(403);
  });

  it('can approve a record', async () => {
    const list = await request(app.getHttpServer()).get('/api/admin/kyc/queue').set('Authorization', `Bearer ${adminToken}`);
    const id = list.body[0].id;
    await request(app.getHttpServer()).post(`/api/admin/kyc/${id}/approve`).set('Authorization', `Bearer ${adminToken}`).send({ note: 'OK' }).expect(200);
    const rec = await prisma.kycRecord.findUnique({ where: { id } });
    expect(rec?.status).toBe('approved');
  });

  it('can reject a record', async () => {
    // create a new record
    const rec = await prisma.kycRecord.create({ data: { userId: adminId, provider: 'mock', providerRef: 'm2', status: 'pending' } });
    await request(app.getHttpServer()).post(`/api/admin/kyc/${rec.id}/reject`).set('Authorization', `Bearer ${adminToken}`).send({ note: 'Bad' }).expect(200);
    const r2 = await prisma.kycRecord.findUnique({ where: { id: rec.id } });
    expect(r2?.status).toBe('rejected');
  });
});