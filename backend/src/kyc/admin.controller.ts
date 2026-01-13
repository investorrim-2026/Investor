import { Controller, Get, Req, Post, Param, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { KycService } from './kyc.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AdminGuard } from '../auth/admin.guard';

@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin/kyc')
export class AdminKycController {
  constructor(private kyc: KycService) {}

  @Get('queue')
  async queue(@Req() req: any) {
    return this.kyc.listPending();
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  async approve(@Req() req: any, @Param('id') id: string, @Body() body: { note?: string }) {
    return this.kyc.updateStatus(id, 'approved', body?.note);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  async reject(@Req() req: any, @Param('id') id: string, @Body() body: { note?: string }) {
    return this.kyc.updateStatus(id, 'rejected', body?.note);
  }
}
