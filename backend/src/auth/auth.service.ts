import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new BadRequestException('Email already exists');
    const hash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({ data: { email: dto.email, password: hash, name: dto.name, phone: dto.phone } });
    const token = this.signToken({ sub: user.id, email: user.email, role: user.role });
    return { user: { id: user.id, email: user.email, kycStatus: user.kycStatus, role: user.role }, token };
  }

  async login(dto: { email: string; password: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const token = this.signToken({ sub: user.id, email: user.email, role: user.role });
    return { user: { id: user.id, email: user.email, kycStatus: user.kycStatus, role: user.role }, token };
  }

  private signToken(payload: object) {
    const secret = process.env.JWT_SECRET || 'change-me';
    return jwt.sign(payload, secret, { expiresIn: '7d' });
  }
}
