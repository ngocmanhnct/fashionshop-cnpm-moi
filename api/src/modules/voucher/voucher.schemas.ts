import { z } from 'zod';
import { coded } from '../../core/http/error-codes.js';
import { nonBlank } from '../../core/http/schemas.js';
import { parseVnDateTime } from '../../core/time/vn.js';

/** LocalDateTime giờ Việt Nam ("2026-12-19T10:00" hoặc có giây) thành Date. */
export const vnDateTime = (message: string) =>
  z.string({ error: message }).transform((v, ctx) => {
    const d = parseVnDateTime(v);
    if (!d) {
      ctx.addIssue({ code: 'custom', message: coded('TIME_INVALID', 'Thời điểm không hợp lệ') });
      return z.NEVER;
    }
    return d;
  });

const positive = (message: string) => z.number().int().positive({ message });

export const voucherSchema = z.object({
  code: nonBlank(coded('VOUCHER_CODE_REQUIRED', 'Chưa nhập mã')).refine(
    (v) => /^[A-Za-z0-9_-]{3,50}$/.test(v),
    {
      message: coded(
        'VOUCHER_CODE_INVALID',
        'Mã gồm 3 đến 50 ký tự: chữ không dấu, số, dấu - hoặc _'
      ),
    }
  ),
  discountType: z.enum(['PERCENT', 'FIXED'], {
    error: coded('VOUCHER_TYPE_REQUIRED', 'Chưa chọn loại giảm giá'),
  }),
  discountValue: z
    .number({ error: coded('VOUCHER_VALUE_REQUIRED', 'Chưa nhập mức giảm') })
    .int()
    .positive({ message: coded('VOUCHER_VALUE_NOT_POSITIVE', 'Mức giảm phải lớn hơn 0') })
    .max(100_000_000, { message: coded('VOUCHER_VALUE_TOO_HIGH', 'Mức giảm tối đa 100.000.000đ') }),
  minOrderAmount: z
    .number()
    .int()
    .nonnegative({ message: coded('VOUCHER_MIN_ORDER_NEGATIVE', 'Đơn tối thiểu không được âm') })
    .nullish(),
  maxDiscountAmount: positive(
    coded('VOUCHER_CAP_NOT_POSITIVE', 'Trần giảm phải lớn hơn 0')
  ).nullish(),
  validFrom: vnDateTime(coded('VOUCHER_START_REQUIRED', 'Chưa chọn thời điểm bắt đầu')),
  validUntil: vnDateTime(coded('VOUCHER_END_REQUIRED', 'Chưa chọn thời điểm hết hạn')),
  usageLimitTotal: positive(
    coded('VOUCHER_TOTAL_NOT_POSITIVE', 'Tổng lượt dùng phải lớn hơn 0')
  ).nullish(),
  usageLimitPerAccount: positive(
    coded('VOUCHER_EACH_NOT_POSITIVE', 'Lượt dùng mỗi khách phải lớn hơn 0')
  ).nullish(),
});
export type VoucherRequest = z.infer<typeof voucherSchema>;

export const voucherActiveSchema = z.object({
  active: z.boolean({ error: coded('VOUCHER_ACTIVE_REQUIRED', 'Thiếu trạng thái bật/tắt') }),
});
