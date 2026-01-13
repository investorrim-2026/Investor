# Backend — Skeleton

اقتراح بنية: NestJS (TypeScript)

أوامر مقترحة للعمل المحلي:
- إنشاء المشروع: `npx @nestjs/cli new backend`
- تشغيل dev: `npm run start:dev`
- قاعدة بيانات: PostgreSQL (استخدام TypeORM / Prisma)

Endpoints مبدئية:
- /api/auth/*
- /api/kyc/*
- /api/accounts/*
- /api/portfolios/*

ملف env الافتراضي: `.env.example` (DB_URL, STRIPE_KEY, ONFIDO_KEY, JWT_SECRET)
