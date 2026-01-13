import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const auth = req.headers['authorization'] as string | undefined;
    if (!auth) throw new UnauthorizedException('No authorization header');
    const parts = auth.split(' ');
    if (parts.length !== 2) throw new UnauthorizedException('Invalid authorization header');
    const token = parts[1];
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET || 'change-me') as any;
      const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
      if (!user) throw new UnauthorizedException('User not found');
      req.user = { id: user.id, email: user.email, kycStatus: user.kycStatus, role: user.role };
      return true;
    } catch (err) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
