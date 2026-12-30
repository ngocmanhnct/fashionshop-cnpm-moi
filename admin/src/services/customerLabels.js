import { fromServer, labels } from '../i18n';

// Nhãn dùng ở các trang khách hàng, phân nhóm (US-18, US-19, US-24, US-25).

export const GENDER_LABELS = labels('customer.gender', ['MALE', 'FEMALE', 'OTHER', 'UNKNOWN']);

export const AGE_LABELS = labels('customer.ageGroup', [
  'UNDER_18',
  '18_24',
  '25_34',
  '35_44',
  '45_54',
  '55_PLUS',
  'UNKNOWN',
]);

/** Đối tượng nhận mã của một lần tặng. */
export const TARGET_LABELS = labels('campaign.target', ['ALL', 'CARE', 'AUTO']);

/**
 * Chữ của một nhóm khách do backend trả về. field: name, description, goal hoặc reason; original là
 * chữ tiếng Việt của backend, dùng khi nhóm chưa có bản dịch.
 */
export function segmentText(code, field, original) {
  return fromServer(`segment.${code}.${field}`, original);
}

/** Lớp CSS mang màu của nhóm, dùng chung cho nhãn và thẻ nhóm: "AT_RISK" thành "segment-at-risk". */
export function segmentClass(code) {
  return `segment-${code.toLowerCase().replaceAll('_', '-')}`;
}
