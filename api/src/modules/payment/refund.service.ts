import { vnPayClient } from '../../clients/vnpay.client.js';
import { withTransaction } from '../../core/db/transaction.js';
import { coded } from '../../core/http/error-codes.js';
import { ConflictError, NotFoundError } from '../../core/http/errors.js';
import { logger } from '../../core/logger.js';
import { now } from '../../core/time/clock.js';
import { orderRepository } from '../order/order.repository.js';
import { createDateOf } from './txn-ref.js';

// Lưu trong đơn rồi mới hiện: khai ở đầu file để luôn tra được mã (xem vnpay.client.ts).
const MANUAL = coded('REFUND_MANUAL', 'Quản trị viên xác nhận đã hoàn tiền thủ công');
const NO_TRANSACTION = coded(
  'REFUND_NO_TRANSACTION',
  'Đơn không có mã giao dịch VNPay, cần hoàn tiền thủ công'
);

/** Số lần gọi VNPay tối đa trước khi chuyển Hoàn tiền thất bại. */
export const MAX_REFUND_ATTEMPTS = 3;

/** Gọi VNPay cho 1 đơn rồi ghi kết quả trong 1 giao dịch. */
async function processOne(id: number): Promise<void> {
  const order = await orderRepository.findById(id);
  if (!order?.refund || order.refund.status !== 'PROCESSING') return;
  // Không có giao dịch VNPay để hoàn: chuyển cho admin thay vì treo mãi ở Đang xử lý.
  if (!order.paymentTxnRef) {
    await orderRepository.update(id, {
      'refund.status': 'FAILED',
      'refund.failureReason': NO_TRANSACTION,
    });
    logger.warn(`Hoàn tiền đơn ${id}: ${NO_TRANSACTION}`);
    return;
  }
  const result = await vnPayClient.refund({
    txnRef: order.paymentTxnRef,
    transactionNo: order.paymentTransactionNo ?? '',
    transactionDate: createDateOf(order.paymentTxnRef),
    amount: order.refund.amount,
    orderInfo: `Hoan tien don hang ${order._id}`,
    ipAddress: '127.0.0.1',
    createdAt: now(),
  });
  await withTransaction(async () => {
    const current = await orderRepository.findById(id);
    const refund = current?.refund;
    if (!refund || refund.status !== 'PROCESSING') return;
    if (result.succeeded) {
      await orderRepository.update(id, {
        'refund.status': 'COMPLETED',
        'refund.completedAt': now(),
      });
      logger.info(`Đã hoàn tiền đơn ${id}`);
    } else {
      const retryCount = refund.retryCount + 1;
      const reason = (result.failureReason ?? '').slice(0, 500);
      await orderRepository.update(id, {
        'refund.retryCount': retryCount,
        'refund.failureReason': reason,
        'refund.status': retryCount >= MAX_REFUND_ATTEMPTS ? 'FAILED' : 'PROCESSING',
      });
      logger.warn(`Hoàn tiền đơn ${id} thất bại lần ${retryCount}: ${reason}`);
    }
  });
}

/** Hoàn tiền đơn đã thanh toán online rồi bị hủy (BR-28). */
export const refundService = {
  /** Xử lý tối đa 20 lần hoàn tiền đang chờ; đơn lỗi không chặn các đơn phía sau. */
  async processPending(): Promise<number> {
    const ids = await orderRepository.idsWithRefundProcessing(20);
    for (const id of ids) {
      try {
        await processOne(id);
      } catch (err) {
        logger.error({ err }, `Hoàn tiền đơn ${id} lỗi`);
      }
    }
    return ids.length;
  },

  /** Admin đã tự hoàn tiền (chuyển khoản tay) cho lần hoàn tiền đã thất bại. */
  async completeManually(orderId: number): Promise<void> {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new NotFoundError(coded('ORDER_NOT_FOUND', 'Không tìm thấy đơn hàng'));
    if (!order.refund)
      throw new NotFoundError(coded('REFUND_NOT_FOUND', 'Đơn này không có lần hoàn tiền nào'));
    if (order.refund.status !== 'FAILED') {
      throw new ConflictError(
        coded('REFUND_NOT_FAILED', 'Chỉ xác nhận thủ công được lần hoàn tiền đã thất bại')
      );
    }
    await orderRepository.update(orderId, {
      'refund.status': 'COMPLETED',
      'refund.completedAt': now(),
      'refund.failureReason': MANUAL,
    });
  },
};
