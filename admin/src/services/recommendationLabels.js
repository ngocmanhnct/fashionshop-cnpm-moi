import { labels } from '../i18n';

// Nhãn hiển thị của trang "Hiệu quả gợi ý" (US-13) và bảng điều khiển: vị trí và nguồn gợi ý.

export const PLACEMENT_LABELS = labels('recommendation.placement', [
  'HOME',
  'HOME_RECENT',
  'PRODUCT_DETAIL',
  'SURVEY_RESULT',
  'CART',
]);

export const SOURCE_LABELS = labels('recommendation.source', [
  'BEHAVIOR',
  'SURVEY',
  'RELATED',
  'RULE',
  'POPULAR',
]);
