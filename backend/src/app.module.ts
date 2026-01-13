import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { PaymentsModule } from './payments/payments.module';
import { KycModule } from './kyc/kyc.module';
import { PrismaModule } from './prisma/prisma.module';
import { TestController } from './test/test.controller';

@Module({
  imports: [PrismaModule, AuthModule, PaymentsModule, KycModule],
  controllers: [TestController],
})
export class AppModule {}