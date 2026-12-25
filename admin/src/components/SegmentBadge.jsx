import { t } from '../i18n';
import { segmentText } from '../services/customerLabels';

/** Nhãn nhóm khách hàng (US-19); chưa được phân nhóm thì hiện theo BR-24. */
function SegmentBadge({ segment }) {
  if (!segment) {
    return <span className="segment-badge segment-none">{t('segment.noneBadge')}</span>;
  }
  return (
    <span className={`segment-badge segment-${segment.code.toLowerCase().replaceAll('_', '-')}`}>
      {segmentText(segment.code, 'name', segment.name)}
    </span>
  );
}

export default SegmentBadge;
