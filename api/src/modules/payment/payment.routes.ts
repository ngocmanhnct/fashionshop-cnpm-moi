import { Router } from 'express';
import { paymentController } from './payment.controller.js';

export const paymentRouter = Router();
paymentRouter.get('/return', paymentController.handleReturn);
paymentRouter.get('/ipn', paymentController.handleIpn);
