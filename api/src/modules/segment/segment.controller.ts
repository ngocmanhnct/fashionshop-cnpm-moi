import type { Request, Response } from 'express';
import { optionalString, pageParams } from '../../core/http/page.js';
import { idParam, parseBody } from '../../core/http/validate.js';
import { campaignSchema } from './campaign.schemas.js';
import { campaignService } from './campaign.service.js';
import { segmentService } from './segment.service.js';

/** API phân nhóm khách hàng (US-19, US-25) và chiến dịch tặng mã (US-24) cho admin. */
export const segmentController = {
  async overview(_req: Request, res: Response) {
    res.json(await segmentService.overview());
  },
  async profile(req: Request, res: Response) {
    res.json(await segmentService.profile(String(req.params.code)));
  },
  async care(req: Request, res: Response) {
    const { page, size } = pageParams(req, 20, 100);
    res.json(await segmentService.carePage(String(req.params.code), page, size));
  },
  async createCampaign(req: Request, res: Response) {
    res
      .status(201)
      .json(await campaignService.create(String(req.params.code), parseBody(campaignSchema, req)));
  },
  async listCampaigns(req: Request, res: Response) {
    const { page, size } = pageParams(req, 20, 100);
    res.json(await campaignService.list(optionalString(req, 'segment'), page, size));
  },
  async stopCampaign(req: Request, res: Response) {
    res.json(await campaignService.stopAuto(idParam(req)));
  },
};
