import { test, expect, request } from '@playwright/test';

const BACKEND = process.env.BACKEND_URL || 'http://localhost:3000';
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';

test.describe('Admin KYC UI flows', () => {
  test.beforeEach(async () => {
    const r = await request.newContext({ baseURL: BACKEND });
    // Clear DB (requires ENABLE_TEST_ROUTES=true on backend)
    await r.post('/api/test/clear');
  });

  test('admin can see and approve/reject KYC records', async ({ page }) => {
    const r = await request.newContext({ baseURL: BACKEND });

    // Register admin user then promote to admin
    await r.post('/api/auth/register', { data: { email: 'admin@e2e.test', password: 'x' } });
    await r.post('/api/test/promote', { data: { email: 'admin@e2e.test', role: 'admin' } });

    // Register regular user and create a KYC record
    await r.post('/api/auth/register', { data: { email: 'u1@e2e.test', password: 'x' } });
    const loginU1 = await r.post('/api/auth/login', { data: { email: 'u1@e2e.test', password: 'x' } });
    const u1Token = (await loginU1.json()).token;
    await r.post('/api/kyc/init', { headers: { Authorization: `Bearer ${u1Token}` } });

    // Open frontend and login as admin (UI)
    await page.goto(`${FRONTEND}/login`);
    await page.fill('input[name="email"], input[type="text"]', 'admin@e2e.test');
    await page.fill('input[type="password"]', 'x');
    await page.click('button:has-text("دخول")');
    await page.waitForURL('**/');

    // Navigate to admin page
    await page.click('button:has-text("صفحة إدارة KYC")');
    await page.waitForURL('**/admin/kyc');

    // Ensure there is a pending record
    await expect(page.locator('table')).toHaveCount(1);
    await expect(page.locator('text=u1@e2e.test')).toBeVisible();

    // Approve the first record
    await page.click('button:has-text("اعتماد")');
    await page.waitForTimeout(500); // allow UI to refresh

    // Verify via backend that no pending records remain
    const loginAdmin = await r.post('/api/auth/login', { data: { email: 'admin@e2e.test', password: 'x' } });
    const adminToken = (await loginAdmin.json()).token;
    const q = await r.get('/api/admin/kyc/queue', { headers: { Authorization: `Bearer ${adminToken}` } });
    const arr = await q.json();
    expect(arr.length).toBe(0);
  });
});