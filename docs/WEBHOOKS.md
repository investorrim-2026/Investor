# Webhooks — Stripe (testing)

Endpoint: POST /api/webhooks/stripe

Purpose: استلام أحداث Stripe (مثل `payment_intent.succeeded`) والتحقق من التوقيع باستخدام `STRIPE_WEBHOOK_SECRET`، ثم تحديث سجلات `transactions` و`accounts` في قاعدة البيانات.

لوحة اختبار محلية:
1. قم بتثبيت Stripe CLI: https://stripe.com/docs/stripe-cli
2. شغّل التطبيق محليًا (backend: http://localhost:3000)
3. أطلق نفق لستريب: `stripe listen --forward-to localhost:3000/api/webhooks/stripe` — سيعرض webhook secret (use it in `.env` as STRIPE_WEBHOOK_SECRET)
4. قم بمحاكاة حدث: `stripe trigger payment_intent.succeeded` أو استخدم `stripe charges create` مع بيانات اختبارية.

ملاحظات:
- إذا لم تكن قد عيّنت `STRIPE_WEBHOOK_SECRET`، سيقع المكوّن في وضع fallback ويقبل الجسم المرسل بدون تحقق (للاختبارات المحلية فقط) — لا تستخدم ذلك في الإنتاج.
- تحقق من حقول metadata في PaymentIntent (مثال: `metadata[userId]=<user id>`) ليتم ربط الإيداع بحساب المستخدم.
