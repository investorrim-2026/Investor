import { Module } from '@nestjs/common';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';
import { AdminKycController } from './admin.controller';

@Module({
  controllers: [KycController, AdminKycController],
  providers: [KycService],
})
export class KycModule {}
