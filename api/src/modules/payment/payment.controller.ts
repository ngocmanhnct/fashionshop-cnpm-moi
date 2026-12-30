import type { Request, Response } from 'express';
import { logger } from '../../core/logger.js';
import { type CallbackOutcome, paymentService } from './payment.service.js';

/** Tham số VNPay gắn trên URL; bỏ giá trị không phải chuỗi (tham số lặp, dạng mảng). */
function params(req: Request): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.query)) {
    if (typeof v === 'string') result[k] = v;
  }
  return result;
}

/** Câu báo cho khách theo kết quả; kết quả không có ở đây là dữ liệu không hợp lệ. */
const RETURN_RESPONSES: Partial<Record<CallbackOutcome, { paid: boolean; message: string }>> = {
  PAID: { paid: true, message: 'Thanh toán thành công' },
  ALREADY_CONFIRMED: { paid: true, message: 'Thanh toán thành công' },
  PAID_AFTER_CANCEL: {
    paid: false,
    message: 'Đơn hàng đã bị hủy trước khi thanh toán xong. Cửa hàng sẽ hoàn lại tiền cho bạn.',
  },
  PAYMENT_FAILED: {
    paid: false,
    message: 'Thanh toán chưa thành công. Bạn có thể thanh toán lại trong hạn của đơn hàng.',
  },
};

/** Mã trả lời IPN theo tài liệu VNPay: 00, 02 là kết thúc, mã khác thì VNPay gọi lại. */
const IPN_RESPONSES: Record<CallbackOutcome, [string, string]> = {
  PAID: ['00', 'Confirm Success'],
  PAID_AFTER_CANCEL: ['00', 'Confirm Success'],
  PAYMENT_FAILED: ['00', 'Confirm Success'],
  ALREADY_CONFIRMED: ['02', 'Order already confirmed'],
  ORDER_NOT_FOUND: ['01', 'Order not found'],
  INVALID_AMOUNT: ['04', 'Invalid amount'],
  INVALID_SIGNATURE: ['97', 'Invalid signature'],
};

/** API VNPay gọi về (công khai). */
export const paymentController = {
  /** Trang /payment/vnpay-return của frontend gọi để biết kết quả. */
  async handleReturn(req: Request, res: Response) {
    const r = await paymentService.handleCallback(params(req));
    const response = RETURN_RESPONSES[r.outcome];
    if (!response) {
      res.json({ orderId: null, paid: false, message: 'Dữ liệu thanh toán không hợp lệ' });
      return;
    }
    res.json({ orderId: r.orderId, ...response });
  },

  /** VNPay gọi máy chủ tới máy chủ (chỉ tới được khi backend có địa chỉ công khai). */
  async handleIpn(req: Request, res: Response) {
    let answer: [string, string];
    try {
      const r = await paymentService.handleCallback(params(req));
      logger.info(`Nhận IPN VNPay: đơn ${r.orderId}, kết quả ${r.outcome}`);
      answer = IPN_RESPONSES[r.outcome];
    } catch (err) {
      // VNPay chờ JSON có RspCode, không đọc ProblemDetail của errorHandler.
      logger.error({ err }, 'Xử lý IPN VNPay lỗi');
      answer = ['99', 'Unknown error'];
    }
    const [RspCode, Message] = answer;
    res.json({ RspCode, Message });
  },
};
