import { z } from 'zod';

/**
 * Các trường của dữ liệu VNPay gửi về mà cửa hàng dùng. Chỉ đọc sau khi đã kiểm tra chữ ký trên
 * toàn bộ tham số; thiếu trường nào thì để chuỗi rỗng, service trả đúng mã lỗi của VNPay.
 */
export const callbackSchema = z.object({
  vnp_TxnRef: z.string().default(''),
  vnp_Amount: z.string().default(''),
  vnp_ResponseCode: z.string().default(''),
  vnp_TransactionStatus: z.string().default(''),
  vnp_TransactionNo: z.string().default(''),
});
