import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { KycService } from './kyc.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('kyc')
export class KycController {
  constructor(private kyc: KycService) {}

  @UseGuards(JwtAuthGuard)
  @Post('init')
  async init(@Req() req: any) {
    const userId = req.user?.id || 'unknown';
    return this.kyc.initForUser(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('status')
  async status(@Req() req: any) {
    const userId = req.user?.id || 'unknown';
    return this.kyc.getStatusForUser(userId);
  }
}
