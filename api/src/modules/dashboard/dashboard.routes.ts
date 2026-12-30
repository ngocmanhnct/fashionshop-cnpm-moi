import { Router } from 'express';
import { dateParam } from '../../core/http/page.js';
import { dashboardWorkbook } from './dashboard.export.js';
import { dashboardService } from './dashboard.service.js';

/** /api/admin/dashboard (US-26). */
export const dashboardAdminRouter = Router();
dashboardAdminRouter.get('/', async (req, res) => {
  res.json(await dashboardService.overview(dateParam(req, 'from'), dateParam(req, 'to')));
});
dashboardAdminRouter.get('/export', async (req, res) => {
  const data = await dashboardService.overview(dateParam(req, 'from'), dateParam(req, 'to'));
  const file = await dashboardWorkbook(data);
  res.attachment(`bao-cao-${data.from}_${data.to}.xlsx`).send(file);
});
