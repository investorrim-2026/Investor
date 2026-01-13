import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class KycService {
  private readonly logger = new Logger(KycService.name);
  constructor(private prisma: PrismaService) {}

  async initForUser(userId: string) {
    const onfidoKey = process.env.ONFIDO_API_KEY;
    if (!onfidoKey) {
      // mock flow
      const providerRef = `mock_${Date.now()}`;
      const rec = await this.prisma.kycRecord.create({ data: { userId, provider: 'mock', providerRef, status: 'pending', details: 'mock flow' } });
      return { provider: 'mock', providerRef: rec.providerRef, status: rec.status, url: `https://mock-kyc.example/flow/${rec.providerRef}` };
    }

    try {
      // Onfido: create applicant
      const resApp = await axios.post('https://api.onfido.com/v3/applicants', { first_name: 'Unknown', last_name: userId }, {
        headers: { Authorization: `Token token=${onfidoKey}`, 'Content-Type': 'application/json' },
      });

      const applicantId = resApp.data.id;

      // create check (document) for applicant — minimal POC
      const resCheck = await axios.post('https://api.onfido.com/v3/checks', { applicant_id: applicantId, type: 'document' }, {
        headers: { Authorization: `Token token=${onfidoKey}`, 'Content-Type': 'application/json' },
      });

      const checkId = resCheck.data.id;
      const rec = await this.prisma.kycRecord.create({ data: { userId, provider: 'onfido', providerRef: applicantId, status: 'pending', details: `check:${checkId}` } });
      return { provider: 'onfido', providerRef: rec.providerRef, status: rec.status, checkId };
    } catch (err) {
      this.logger.error('Onfido init failed', err as any);
      // fallback to mock record
      const providerRef = `mock_${Date.now()}`;
      const rec = await this.prisma.kycRecord.create({ data: { userId, provider: 'mock', providerRef, status: 'pending', details: 'onfido failed' } });
      return { provider: 'mock', providerRef: rec.providerRef, status: rec.status };
    }
  }

  async getStatusForUser(userId: string) {
    const rec = await this.prisma.kycRecord.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    if (!rec) return { status: 'not_found' };
    return { status: rec.status, provider: rec.provider, providerRef: rec.providerRef, details: rec.details };
  }

  async listPending() {
    return this.prisma.kycRecord.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      include: {
        user: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async updateStatus(kycId: string, status: string, note?: string) {
    const rec = await this.prisma.kycRecord.update({
      where: { id: kycId },
      data: { status, details: note || undefined },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
    // Propagate user kycStatus
    await this.prisma.user.update({ where: { id: rec.userId }, data: { kycStatus: status } });
    // TODO: send notification to user (email/push)
    return rec;
  }
}
