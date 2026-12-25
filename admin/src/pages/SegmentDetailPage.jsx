import { useState } from 'react';
import { Trans } from 'react-i18next';
import { Link, useParams } from 'react-router';
import CustomerDetailModal from '../components/CustomerDetailModal';
import DetailTrigger from '../components/DetailTrigger';
import Pagination from '../components/Pagination';
import ShareBars from '../components/ShareBars';
import StatTile from '../components/StatTile';
import VoucherDetailModal from '../components/VoucherDetailModal';
import VoucherForm from '../components/VoucherForm';
import { useApiData } from '../hooks/useApiData';
import { useConfirm } from '../hooks/useConfirm';
import { useToast } from '../hooks/useToast';
import { t } from '../i18n';
import {
  createCampaign,
  getCampaigns,
  getSegmentCare,
  getSegmentProfile,
  stopCampaign,
} from '../services/customerAdminApi';
import { AGE_LABELS, GENDER_LABELS, segmentText, TARGET_LABELS } from '../services/customerLabels';
import { getErrorMessage } from '../services/errorMessage';
import { formatDecimal, formatNumber, formatPrice } from '../services/format';
import { formatDateTime } from '../services/orderLabels';
import { rowNumber } from '../services/paging';
import { autoVoucherForm, suggestedVoucherForm } from '../services/voucherForm';
import { describeDiscount, VOUCHER_STATUS_LABELS } from '../services/voucherLabels';

const SEGMENT_CODE_PATTERN = /^[A-Z][A-Z0-9_]{0,29}$/;

/**
 * Trang quản trị /segments/:code (US-25): hồ sơ 1 nhóm khách hàng. Tóm tắt nhóm bằng doanh
 * thu, giá trị đơn, nhịp mua, thời gian gắn bó, danh mục mua nhiều, giới tính và độ tuổi; cuối
 * trang là khách cần chăm sóc, tức khách đã lâu không mua so với nhịp mua của chính họ (BR-44).
 * Đầu trang là việc nên làm với nhóm (US-24): mục tiêu, ưu đãi gợi ý theo thói quen của nhóm và
 * nút tặng mã riêng cho cả nhóm hoặc cho khách cần chăm sóc; cuối trang là kết quả các lần tặng.
 */
function SegmentDetailPage() {
  const { code } = useParams();
  if (!SEGMENT_CODE_PATTERN.test(code)) return <SegmentNotFound />;
  return <SegmentProfile key={code} code={code} />;
}

function SegmentProfile({ code }) {
  const { data: profile, error, loading, reload } = useApiData(code, getSegmentProfile);
  const [campaignPage, setCampaignPage] = useState(0);
  const campaigns = useApiData(`${code}:${campaignPage}`, () => getCampaigns(code, campaignPage));

  if (loading) return <p className="muted">{t('segment.loading')}</p>;
  if (error) {
    if (error.response?.status === 404) return <SegmentNotFound />;
    return (
      <div className="alert alert-error">
        <p>{getErrorMessage(error, t('segment.loadError'))}</p>
        <button type="button" className="btn btn-ghost" onClick={reload}>
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <div className="segment-profile">
      <div className="page-header">
        <div>
          <p className="eyebrow">{t('segment.profile')}</p>
          <h1>{segmentText(profile.code, 'name', profile.name)}</h1>
        </div>
        <Link to={`/customers?segment=${profile.code}`} className="btn btn-ghost">
          {t('segment.viewCustomers')}
        </Link>
      </div>
      {profile.description && (
        <p className="muted">{segmentText(profile.code, 'description', profile.description)}</p>
      )}

      <NextAction profile={profile} campaigns={campaigns} />

      <h2 className="visually-hidden">{t('segment.keyFigures')}</h2>
      <dl className="stat-tiles">
        <StatTile
          label={t('customer.customers')}
          value={formatNumber(profile.customerCount)}
          note={t('segment.customerShare', {
            customerShare: formatDecimal(profile.customerShare),
          })}
        />
        <StatTile
          label={t('common.revenue')}
          value={formatPrice(profile.revenue)}
          note={t('segment.revenueShare', { revenueShare: formatDecimal(profile.revenueShare) })}
        />
        <StatTile
          label={t('dashboard.averageOrder')}
          value={formatPrice(profile.avgOrderValue)}
          note={t('segment.deliveredCount', {
            count: profile.deliveredOrders,
            n: formatNumber(profile.deliveredOrders),
          })}
        />
        <StatTile
          label={t('segment.interval')}
          value={
            profile.avgPurchaseIntervalDays == null
              ? t('segment.noData')
              : t('common.days', {
                  count: profile.avgPurchaseIntervalDays,
                  n: formatDecimal(profile.avgPurchaseIntervalDays),
                })
          }
          note={
            profile.repeatCustomers > 0
              ? t('segment.intervalNote', {
                  count: profile.repeatCustomers,
                  n: formatNumber(profile.repeatCustomers),
                })
              : t('segment.noRepeat')
          }
        />
        <StatTile
          label={t('segment.tenure')}
          value={t('common.days', {
            count: profile.avgTenureDays,
            n: formatDecimal(profile.avgTenureDays),
          })}
          note={t('segment.tenureNote')}
        />
      </dl>

      <div className="profile-panels">
        <section className="checkout-section">
          <h2>{t('segment.topCategories')}</h2>
          {profile.topCategories.length === 0 ? (
            <p className="muted small">{t('segment.noProducts')}</p>
          ) : (
            <ShareBars
              label={t('segment.topCategories')}
              rows={profile.topCategories.map((c) => ({
                key: c.name,
                label: c.name,
                count: c.quantity,
                share: c.share,
                unit: 'common.products',
              }))}
            />
          )}
        </section>
        <section className="checkout-section">
          <h2>{t('customer.genderTitle')}</h2>
          <ShareBars
            label={t('customer.genderTitle')}
            rows={profile.genders.map((g) => ({
              key: g.key,
              label: GENDER_LABELS[g.key] ?? g.key,
              count: g.count,
              share: g.share,
              unit: 'common.customers',
            }))}
          />
        </section>
        <section className="checkout-section">
          <h2>{t('segment.age')}</h2>
          <ShareBars
            label={t('segment.age')}
            rows={profile.ageGroups.map((a) => ({
              key: a.key,
              label: AGE_LABELS[a.key] ?? a.key,
              count: a.count,
              share: a.share,
              unit: 'common.customers',
            }))}
          />
        </section>
      </div>

      <CareList code={code} />
      <CampaignResults campaigns={campaigns} onPageChange={setCampaignPage} />
    </div>
  );
}

/**
 * Việc nên làm với nhóm (US-24): mục tiêu và ưu đãi gợi ý; bấm nút tặng mở biểu mẫu mã điền sẵn
 * ưu đãi đó, admin sửa được trước khi tặng. Nút của đối tượng được gợi ý là nút chính.
 */
function NextAction({ profile, campaigns }) {
  const { suggestion, customerCount, careCount } = profile;
  const [target, setTarget] = useState(null);
  const confirm = useConfirm();
  const showToast = useToast();
  const [autoDays, setAutoDays] = useState(String(suggestion.validDays));
  const [measure, setMeasure] = useState(DEFAULT_MEASURE);
  const [stopError, setStopError] = useState('');
  const recipients = target === 'CARE' ? careCount : customerCount;
  const latest = campaigns.lastData?.latestManual;
  const running = campaigns.lastData?.runningAuto;

  const open = (next) => {
    setStopError('');
    setMeasure(DEFAULT_MEASURE);
    setTarget(next);
  };

  const handleSubmit = async (voucher) => {
    const auto = target === 'AUTO';
    const campaign = await createCampaign(profile.code, {
      target,
      voucher,
      validDays: auto ? Number(autoDays) : undefined,
      ...measurementRequest(measure, auto),
    });
    setTarget(null);
    showToast(
      auto
        ? t('campaign.autoStarted', { code: campaign.voucher.code })
        : t('campaign.sent', {
            count: campaign.recipientCount,
            code: campaign.voucher.code,
            recipientCount: formatNumber(campaign.recipientCount),
          })
    );
    campaigns.reload();
  };

  const handleStop = async () => {
    const accepted = await confirm({
      title: t('campaign.stopQuestion', { code: running.voucher.code }),
      message: t('campaign.stopNote'),
      confirmLabel: t('campaign.stop'),
      danger: true,
    });
    if (!accepted) return;
    setStopError('');
    try {
      await stopCampaign(running.id);
      showToast(t('campaign.stopped', { code: running.voucher.code }));
      campaigns.reload();
    } catch (err) {
      setStopError(getErrorMessage(err, t('campaign.stopError')));
    }
  };

  const giftButton = (value, label, count) => (
    <button
      type="button"
      className={suggestion.target === value ? 'btn btn-primary' : 'btn btn-ghost'}
      disabled={count === 0 || target !== null}
      onClick={() => open(value)}
    >
      {label} ({formatNumber(count)})
    </button>
  );

  return (
    <section className="checkout-section next-action" aria-labelledby="next-action-title">
      <p className="eyebrow">{t('campaign.nextAction')}</p>
      <h2 id="next-action-title">{segmentText(profile.code, 'goal', suggestion.goal)}</h2>
      <p className="small">{segmentText(profile.code, 'reason', suggestion.reason)}</p>
      <p className="next-action-offer">
        <Trans
          i18nKey="campaign.offer"
          values={{
            discount: describeDiscount(suggestion),
            minOrder:
              suggestion.minOrderAmount > 0
                ? t('campaign.offerMinOrder', { amount: formatPrice(suggestion.minOrderAmount) })
                : '',
            validDays: suggestion.validDays,
            target: t(`campaign.offerTarget.${suggestion.target}`),
          }}
          components={{ b: <strong /> }}
        />
      </p>
      <div className="next-action-buttons">
        {giftButton('CARE', t('campaign.giveCare'), careCount)}
        {giftButton('ALL', t('campaign.giveAll'), customerCount)}
      </div>
      <div className="next-action-auto">
        <h3>{t('campaign.autoTitle')}</h3>
        {running ? (
          <>
            <p className="small">
              <Trans
                i18nKey="campaign.running"
                count={running.recipientCount}
                values={{
                  code: running.voucher.code,
                  discount: describeDiscount(running.voucher),
                  validDays: running.validDays,
                  recipientCount: formatNumber(running.recipientCount),
                  validUntil: formatDateTime(running.voucher.validUntil),
                }}
                components={{
                  s: <span className="status status-active" />,
                  b: <strong className="voucher-code" />,
                }}
              />
            </p>
            <button type="button" className="btn btn-ghost" onClick={handleStop}>
              {t('campaign.stop')}
            </button>
          </>
        ) : (
          <>
            <p className="muted small">{t('campaign.autoNote')}</p>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={target !== null}
              onClick={() => open('AUTO')}
            >
              {t('campaign.autoOn')}
            </button>
          </>
        )}
        {stopError && (
          <p className="alert alert-error" role="alert">
            {stopError}
          </p>
        )}
      </div>
      {latest && target === null && (
        <p className="muted small">
          <Trans
            i18nKey="campaign.latest"
            values={{
              createdAt: formatDateTime(latest.createdAt),
              buyers: formatNumber(latest.buyers),
              recipientCount: formatNumber(latest.recipientCount),
            }}
            components={{ a: <a href="#campaign-results" /> }}
          />
        </p>
      )}
      {target === 'AUTO' && (
        <VoucherForm
          key="AUTO"
          title={t('campaign.autoFormTitle')}
          submitLabel={t('campaign.autoSubmit')}
          initialForm={autoVoucherForm(profile.code, suggestion)}
          onSubmit={handleSubmit}
          onCancel={() => setTarget(null)}
        >
          <p className="muted small">{t('campaign.autoFormNote')}</p>
          <div className="field">
            <label className="field-label" htmlFor="auto-valid-days">
              {t('campaign.validDays')}
            </label>
            <input
              id="auto-valid-days"
              type="number"
              min={1}
              max={90}
              required
              value={autoDays}
              onChange={(event) => setAutoDays(event.target.value)}
            />
          </div>
          <MeasurementFields measure={measure} onChange={setMeasure} auto />
        </VoucherForm>
      )}
      {(target === 'ALL' || target === 'CARE') && (
        <VoucherForm
          key={target}
          title={
            target === 'CARE'
              ? t('campaign.giveCareTitle', { count: recipients, n: formatNumber(recipients) })
              : t('campaign.giveAllTitle', { count: recipients, n: formatNumber(recipients) })
          }
          submitLabel={t('campaign.give')}
          initialForm={suggestedVoucherForm(profile.code, suggestion)}
          onSubmit={handleSubmit}
          onCancel={() => setTarget(null)}
        >
          <p className="muted small">{t('campaign.giveNote')}</p>
          <MeasurementFields measure={measure} onChange={setMeasure} />
        </VoucherForm>
      )}
    </section>
  );
}

const DEFAULT_MEASURE = { holdout: '10', margin: '', max: '' };

/** Đổi các ô đo hiệu quả thành trường gửi lên API; ô để trống thì không gửi. */
function measurementRequest(measure, auto) {
  const optional = (value) => (value === '' ? undefined : Number(value));
  return {
    holdoutPercent: optional(measure.holdout) ?? 0,
    grossMarginPercent: optional(measure.margin),
    maxRecipients: auto ? optional(measure.max) : undefined,
  };
}

/**
 * Ô đo hiệu quả của lần tặng: tỷ lệ khách giữ lại làm đối chứng, lãi gộp để tính lãi tăng thêm,
 * và (tự tặng) trần số khách.
 */
function MeasurementFields({ measure, onChange, auto = false }) {
  const field = (key, id, label, props) => (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        value={measure[key]}
        onChange={(event) => onChange({ ...measure, [key]: event.target.value })}
        {...props}
      />
    </div>
  );
  return (
    <>
      <p className="muted small">{t('campaign.holdoutNote')}</p>
      {field('holdout', 'holdout-percent', t('campaign.holdout'), {
        min: 0,
        max: 50,
        required: true,
      })}
      {field('margin', 'gross-margin', t('campaign.margin'), {
        min: 1,
        max: 100,
      })}
      {auto &&
        field('max', 'max-recipients', t('campaign.maxRecipients'), {
          min: 1,
          max: 100000,
        })}
    </>
  );
}

/** So khách nhận mã với khách bị giữ lại: tỷ lệ mua hai bên và chênh lệch. */
function HoldoutCell({ campaign: c }) {
  if (!c.holdoutCount) {
    return <span className="muted small">{t('campaign.noHoldout')}</span>;
  }
  return (
    <>
      {c.purchaseRate == null ? '—' : `${formatDecimal(c.purchaseRate)}%`} {t('campaign.versus')}{' '}
      {c.holdoutPurchaseRate == null ? '—' : `${formatDecimal(c.holdoutPurchaseRate)}%`}
      <div className="muted small">
        {t('campaign.holdoutCount', { count: c.holdoutCount, n: formatNumber(c.holdoutCount) })}
        {c.liftPoints != null &&
          t('campaign.lift', {
            sign: c.liftPoints > 0 ? '+' : '',
            liftPoints: formatDecimal(c.liftPoints),
          })}
      </div>
    </>
  );
}

/** Lãi tăng thêm nhờ mã; cần nhóm đối chứng và lãi gộp. */
function ProfitCell({ campaign: c }) {
  if (c.incrementalProfit != null) {
    return (
      <strong className={c.incrementalProfit < 0 ? 'text-danger' : undefined}>
        {formatPrice(c.incrementalProfit)}
      </strong>
    );
  }
  return (
    <span className="muted small">
      {c.holdoutCount ? t('campaign.noMargin') : t('campaign.needHoldout')}
    </span>
  );
}

/**
 * Kết quả các lần tặng mã cho nhóm: bao nhiêu khách quay lại mua, so với nhóm đối chứng, lãi tăng
 * thêm.
 */
function CampaignResults({ campaigns, onPageChange }) {
  const { data, lastData, error, loading, reload } = campaigns;
  const result = data ?? lastData;
  return (
    <section id="campaign-results" className="checkout-section">
      <h2>{t('campaign.results')}</h2>
      <p className="muted small">{t('campaign.resultsNote')}</p>
      {!result && loading && <p className="muted">{t('common.loading')}</p>}
      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('campaign.resultsError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {result?.totalElements === 0 && <p className="muted">{t('campaign.empty')}</p>}
      {result?.totalElements > 0 && (
        <>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th className="stt">{t('common.index')}</th>
                  <th>{t('campaign.sentAt')}</th>
                  <th>{t('voucher.code')}</th>
                  <th>{t('campaign.recipients')}</th>
                  <th>{t('campaign.buyers')}</th>
                  <th>{t('campaign.vsHoldout')}</th>
                  <th>{t('common.revenue')}</th>
                  <th>{t('campaign.discounted')}</th>
                  <th>{t('campaign.revenuePerDiscount')}</th>
                  <th>{t('campaign.profit')}</th>
                </tr>
              </thead>
              <tbody>
                {result.content.map((c, index) => (
                  <tr key={c.id}>
                    <td className="stt">{rowNumber(result.page, index)}</td>
                    <td className="small">{formatDateTime(c.createdAt)}</td>
                    <td>
                      <DetailTrigger
                        detail={VoucherDetailModal}
                        voucher={c.voucher}
                        className="voucher-code"
                      >
                        {c.voucher.code}
                      </DetailTrigger>
                      <div className="small">{describeDiscount(c.voucher)}</div>
                      <div className="muted small">
                        {VOUCHER_STATUS_LABELS[c.voucher.status] ?? c.voucher.status}
                      </div>
                    </td>
                    <td>
                      {t('common.customers', {
                        count: c.recipientCount,
                        n: formatNumber(c.recipientCount),
                      })}
                      <div className="muted small">{TARGET_LABELS[c.target] ?? c.target}</div>
                      {c.target === 'AUTO' && (
                        <div className="muted small">
                          {c.autoEnabled
                            ? t('campaign.statusRunning')
                            : t('campaign.statusStopped')}
                          {t('campaign.daysEach', { count: c.validDays })}
                          {c.maxRecipients != null &&
                            t('campaign.max', {
                              count: c.maxRecipients,
                              n: formatNumber(c.maxRecipients),
                            })}
                        </div>
                      )}
                    </td>
                    <td>
                      <strong>
                        {t('common.customers', { count: c.buyers, n: formatNumber(c.buyers) })}
                      </strong>
                      <div className="muted small">{formatDecimal(c.conversionRate)}%</div>
                    </td>
                    <td>
                      <HoldoutCell campaign={c} />
                    </td>
                    <td>
                      {formatPrice(c.revenue)}
                      <div className="muted small">
                        {t('common.orders', { count: c.orders, n: formatNumber(c.orders) })}
                      </div>
                    </td>
                    <td>{formatPrice(c.discount)}</td>
                    <td>
                      {c.revenuePerDiscount == null ? (
                        <span className="muted">{t('segment.noData')}</span>
                      ) : (
                        t('campaign.perDong', {
                          revenuePerDiscount: formatDecimal(c.revenuePerDiscount),
                        })
                      )}
                    </td>
                    <td>
                      <ProfitCell campaign={c} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={onPageChange} />
        </>
      )}
    </section>
  );
}

/** Khách cần chăm sóc (BR-44): mua từ 2 đơn, đã quá 1,5 lần nhịp mua riêng và quá 30 ngày. */
function CareList({ code }) {
  const [page, setPage] = useState(0);
  const { data, lastData, error, loading, reload } = useApiData(`${code}:${page}`, () =>
    getSegmentCare(code, page)
  );
  const result = data ?? lastData;
  return (
    <section className="checkout-section care-list">
      <h2>
        {t('segment.careTitle')}
        {result && ` (${formatNumber(result.totalElements)})`}
      </h2>
      <p className="muted small">{t('segment.careNote')}</p>
      {!result && loading && <p className="muted">{t('common.loading')}</p>}
      {error && (
        <div className="alert alert-error">
          <p>{getErrorMessage(error, t('segment.careError'))}</p>
          <button type="button" className="btn btn-ghost" onClick={reload}>
            {t('common.retry')}
          </button>
        </div>
      )}
      {result?.totalElements === 0 && <p className="muted">{t('segment.careEmpty')}</p>}
      {result?.totalElements > 0 && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th className="stt">{t('common.index')}</th>
                <th>{t('customer.customer')}</th>
                <th>{t('segment.orderCount')}</th>
                <th>{t('segment.lastOrder')}</th>
                <th>{t('segment.interval')}</th>
                <th>{t('segment.inactive')}</th>
              </tr>
            </thead>
            <tbody>
              {result.content.map((c, index) => (
                <tr key={c.accountId}>
                  <td className="stt">{rowNumber(result.page, index)}</td>
                  <td>
                    <DetailTrigger detail={CustomerDetailModal} id={c.accountId}>
                      {c.fullName}
                    </DetailTrigger>
                    <div className="muted small">{c.email}</div>
                  </td>
                  <td>{formatNumber(c.orders)}</td>
                  <td>{formatDateTime(c.lastOrderAt)}</td>
                  <td>
                    {t('common.days', {
                      count: c.purchaseIntervalDays,
                      n: formatDecimal(c.purchaseIntervalDays),
                    })}
                  </td>
                  <td>
                    <strong>
                      {t('common.days', {
                        count: c.daysSinceLastOrder,
                        n: formatNumber(c.daysSinceLastOrder),
                      })}
                    </strong>
                    <div className="muted small">
                      {t('segment.overdue', {
                        ratio: formatDecimal(
                          c.daysSinceLastOrder / Math.max(c.purchaseIntervalDays, 1)
                        ),
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
        </>
      )}
    </section>
  );
}

function SegmentNotFound() {
  return (
    <div>
      <h1>{t('segment.notFound')}</h1>
      <p className="muted">{t('segment.notFoundNote')}</p>
      <Link to="/segments" className="btn btn-ghost">
        {t('segment.all')}
      </Link>
    </div>
  );
}

export default SegmentDetailPage;
