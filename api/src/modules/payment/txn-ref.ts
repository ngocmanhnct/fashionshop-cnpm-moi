import { vnpayTime } from '../../clients/vnpay.client.js';

/** vnp_TxnRef = mã đơn + thời điểm tạo link (yyyyMMddHHmmss, giờ Việt Nam). */
const CREATE_DATE_LENGTH = 14;
const MAX_ORDER_ID_LENGTH = 15;

export const txnRefOf = (orderId: number, at: Date) => `${orderId}${vnpayTime(at)}`;

/** Thời điểm tạo link (vnp_TransactionDate khi hoàn tiền). */
export const createDateOf = (txnRef: string) => txnRef.slice(-CREATE_DATE_LENGTH);

/** Mã đơn trong vnp_TxnRef, null nếu không đúng dạng. */
export function orderIdOf(txnRef: string): number | null {
  const length = txnRef.length - CREATE_DATE_LENGTH;
  if (length < 1 || length > MAX_ORDER_ID_LENGTH || !/^\d+$/.test(txnRef)) return null;
  return Number(txnRef.slice(0, -CREATE_DATE_LENGTH));
}
