# مواصفات فنية — منصة استثمار (MVP)

## نظرة عامة
مستهدف: مستخدمين أفراد. منتجات MVP: صناديق استثمار، عقارات، P2P، دخل ثابت، تداول آلي.

## مكونات أساسية
- Frontend: React + TypeScript (PWA-ready)
- Backend: Node.js + NestJS (REST + optional GraphQL)
- DB: PostgreSQL (+ Timescale/warehouse لاحقًا)
- Auth: OAuth2 + JWT + 2FA
- KYC: Onfido / Jumio (افتراضيًا Onfido)
- Payments: Stripe (بدءًا)
- CI/CD: GitHub Actions

---

## تدفقات رئيسية
1. تسجيل المستخدم → التحقق عبر البريد/الهاتف → بدء KYC (Onfido) → تفعيل الحساب → تمكين 2FA
2. إيداع الأموال: POST /api/accounts/deposit → إنشاء PaymentIntent (Stripe) → نقطة Webhook لتأكيد الدفع → تحديث حساب المستخدم
3. عملية استثمار: إنشاء عملية استثمار مع حالة (proposed) → عند تأكيد التمويل تنتقل إلى funded → active → matured/closed → settled

---

## API مختصر (نماذج)
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/2fa/verify
- POST /api/kyc/init
- GET /api/kyc/status
- POST /api/accounts/deposit
- POST /api/accounts/withdraw
- GET /api/transactions
- GET /api/portfolios
- POST /api/portfolios/{id}/invest
- POST /api/portfolios/{id}/redeem

ملاحظات: كل عملية مالية تستخدم idempotency-key، و Webhook للتحقق من حالة الدفع، وتسجيل Audit log.

---

## نموذج البيانات (مقتطف)
- users(id, name, email, phone, password_hash, kyc_status, created_at)
- accounts(id, user_id, currency, balance, available_balance)
- portfolios(id, user_id, name, type)
- investments(id, portfolio_id, product_id, amount, entry_date, status, returns_json)
- products(id, type, issuer, terms_json, risk_profile)
- transactions(id, account_id, type, amount, status, ref, created_at)
- market_prices(asset_id, ts, price)

---

## الأمان والامتثال
- TLS/HTTPS لجميع الاتصالات
- تشفير الحقول الحساسة (PII) في DB
- Secrets في Vault (HashiCorp / AWS Secrets Manager)
- Rate limiting وWAF، وتسجيل أحداث الأمان (Audit + SIEM)
- KYC/AML: تنفيذ قواعد AML حسب البلد المستهدف (مطلوب تحديد الدولة لاحقًا)

---

## متطلبات النشر
- Containerization: Docker
- Orchestration: Kubernetes (EKS/AKS/GKE) أو App Service حسب الميزانية
- Observability: Prometheus + Grafana، Sentry، ELK/Cloud logging

---

## خطوات تنفيذية مبدئية (أسبوعان أوليان)
1. إعداد repo وCI skeleton (اليومان 1-2)
2. Scaffold Backend + Auth endpoints + DB schema (3-5 أيام)
3. Integrate Stripe test flow (2-3 أيام)
4. KYC integration POC (2-3 أيام)
5. Basic frontend pages (Dashboard, Invest Flow, KYC) (1-2 أسابيع)

---

## نقاط مفتوحة للقرار
- الدولة/العملات المدعومة
- اختيار مزودي KYC/بوابات دفع محلية إن وُجدت
- سياسة التسوية (T+0/T+1)

لمتابعة التنفيذ، سأبدأ الآن بإنشاء skeleton backend وملفات CI، ثم endpoints أساسية (Auth + KYC init + Stripe deposit flow).