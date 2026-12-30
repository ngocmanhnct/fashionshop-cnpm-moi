import { vnPayClient } from './clients/vnpay.client.js';
import { authService } from './modules/auth/auth.service.js';
import { seedService } from './modules/catalog/seed.service.js';
import { demoSeedService } from './modules/demo/demo-seed.service.js';
import { seedSurveyTree } from './modules/survey/survey-seed.js';

/** Việc chạy 1 lần sau khi kết nối CSDL, trước khi nhận request. */
export async function startup(): Promise<void> {
  vnPayClient.warnIfHalfConfigured();
  await authService.ensureAdminAccount();
  await seedService.run();
  await seedSurveyTree();
  await demoSeedService.run();
}
