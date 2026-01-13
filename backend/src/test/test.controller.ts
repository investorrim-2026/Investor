import { Controller, Post, Body, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('test')
export class TestController {
  constructor(private prisma: PrismaService) {}

  @Post('promote')
  async promote(@Body() body: { email: string; role: string }) {
    if (process.env.ENABLE_TEST_ROUTES !== 'true') throw new HttpException('Not allowed', HttpStatus.FORBIDDEN);
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (!user) throw new HttpException('User not found', HttpStatus.NOT_FOUND);
    return this.prisma.user.update({ where: { email: body.email }, data: { role: body.role } });
  }

  @Post('clear')
  async clear() {
    if (process.env.ENABLE_TEST_ROUTES !== 'true') throw new HttpException('Not allowed', HttpStatus.FORBIDDEN);
    await this.prisma.kycRecord.deleteMany();
    await this.prisma.transaction.deleteMany();
    await this.prisma.account.deleteMany();
    await this.prisma.portfolio.deleteMany();
    await this.prisma.user.deleteMany();
    return { ok: true };
  }
}
