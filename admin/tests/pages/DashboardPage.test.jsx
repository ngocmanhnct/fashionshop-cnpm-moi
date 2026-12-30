import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '../../src/pages/DashboardPage';
import * as dashboardApi from '../../src/services/dashboardApi';
import { renderWithContext } from '../renderWithContext';

vi.mock('../../src/services/dashboardApi');

function row(placement, source, shown, clicked) {
  return { placement, source, shown, clicked, ctr: shown ? (clicked * 100) / shown : null };
}

const DATA = {
  from: '2026-10-29',
  to: '2026-10-31',
  summary: {
    revenue: 1_530_000,
    deliveredOrders: 3,
    orders: 5,
    averageOrderValue: 510_000,
    newCustomers: 2,
    goodsRevenue: 1_440_000,
    recommendedRevenue: 360_000,
    recommendedShare: 25,
  },
  days: [
    { date: '2026-10-29', revenue: 330_000, deliveredOrders: 1, orders: 2 },
    { date: '2026-10-30', revenue: 0, deliveredOrders: 0, orders: 1 },
    { date: '2026-10-31', revenue: 1_200_000, deliveredOrders: 2, orders: 2 },
  ],
  ordersByStatus: [
    { status: 'PENDING', count: 1 },
    { status: 'PROCESSING', count: 0 },
    { status: 'SHIPPING', count: 0 },
    { status: 'DELIVERED', count: 3 },
    { status: 'CANCELLED', count: 1 },
  ],
  topProducts: [
    { productId: 7, name: 'Giày chạy bộ', quantity: 4, revenue: 1_200_000 },
    { productId: 9, name: 'Tất cổ thấp', quantity: 2, revenue: 60_000 },
  ],
  recommendations: {
    total: row(null, null, 200, 16),
    byPlacement: [row('HOME', null, 120, 12), row('PRODUCT_DETAIL', null, 80, 4)],
    bySource: [row(null, 'BEHAVIOR', 150, 14), row(null, 'POPULAR', 50, 2)],
  },
};

const EMPTY = {
  ...DATA,
  summary: {
    revenue: 0,
    deliveredOrders: 0,
    orders: 0,
    averageOrderValue: null,
    newCustomers: 0,
    goodsRevenue: 0,
    recommendedRevenue: 0,
    recommendedShare: null,
  },
  days: DATA.days.map((d) => ({ ...d, revenue: 0, deliveredOrders: 0, orders: 0 })),
  ordersByStatus: DATA.ordersByStatus.map((s) => ({ ...s, count: 0 })),
  topProducts: [],
  recommendations: { total: row(null, null, 0, 0), byPlacement: [], bySource: [] },
};

/** Số liệu của khoảng đang xem là current, của khoảng liền trước (kết thúc trước ngày 2/10) là previous. */
function mockPeriods(current, previous) {
  dashboardApi.getDashboard.mockImplementation(({ to }) =>
    to < '2026-10-02' ? previous() : Promise.resolve(current)
  );
}

function renderPage() {
  return renderWithContext(<DashboardPage />, {
    path: '/',
    route: '/',
  });
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 31, 10, 0));
    dashboardApi.getDashboard.mockResolvedValue(DATA);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mặc định 30 ngày gần nhất, hiện số tổng, đơn theo trạng thái và sản phẩm bán chạy', async () => {
    renderPage();
    expect(await screen.findByText('1.530.000 ₫', { exact: false })).toBeInTheDocument();
    expect(dashboardApi.getDashboard).toHaveBeenCalledWith({
      from: '2026-10-02',
      to: '2026-10-31',
    });
    expect(screen.getByRole('button', { name: '30 ngày' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('3 đơn đã giao')).toBeInTheDocument();
    expect(screen.getByText('Từ 29/10/2026 đến 31/10/2026', { exact: false })).toBeInTheDocument();

    const statuses = screen.getByRole('list', { name: 'Đơn hàng theo trạng thái' });
    expect(within(statuses).getByText('Đã giao').closest('li')).toHaveTextContent('3 đơn · 60%');
    expect(within(statuses).getByText('Đang giao').closest('li')).toHaveClass('is-empty');
    expect(document.querySelector('.status-donut-chart')).toHaveTextContent('5 đơn');

    expect(screen.getByRole('button', { name: 'Giày chạy bộ' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    );
  });

  it('biểu đồ doanh thu có trục tròn số, thu gọn được, hiện số khi rê chuột và có dạng bảng', async () => {
    renderPage();
    const bars = await screen.findByRole('list', { name: 'Doanh thu theo ngày' });
    // Đỉnh 1,2 triệu làm tròn lên 2 triệu, giữa trục 1 triệu.
    expect(screen.getByText('2 tr')).toBeInTheDocument();
    expect(screen.getByText('1 tr')).toBeInTheDocument();
    const items = within(bars).getAllByRole('button');
    expect(items).toHaveLength(3);
    expect(items[2].querySelector('.dash-dot')).toHaveStyle({ bottom: '60%' });

    fireEvent.mouseEnter(items[0]);
    const tooltip = document.querySelector('.dash-tooltip');
    expect(tooltip).toHaveTextContent('29/10/2026');
    expect(tooltip).toHaveTextContent('1 đơn đã giao · 2 đơn đặt');
    expect(tooltip).toHaveClass('is-start');
    fireEvent.mouseLeave(bars);
    expect(document.querySelector('.dash-tooltip')).toBeNull();

    fireEvent.focus(items[2]);
    expect(document.querySelector('.dash-tooltip')).toHaveClass('is-end');

    const table = screen.getByText('Xem dạng bảng').closest('details');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
  });

  it('hiện hiệu quả gợi ý theo vị trí và nguồn', async () => {
    renderPage();
    await screen.findByText('Hiệu quả gợi ý');
    expect(screen.getByText('25% tiền hàng đã giao')).toBeInTheDocument();
    expect(screen.getByText('8%')).toBeInTheDocument();
    const byPlacement = screen.getByRole('table', { name: 'Theo vị trí' });
    expect(
      within(byPlacement).getByText('Trang chủ: Gợi ý cho bạn').closest('tr')
    ).toHaveTextContent('1201210%');
    const bySource = screen.getByRole('table', { name: 'Theo nguồn' });
    expect(within(bySource).getByText('Bán chạy')).toBeInTheDocument();
  });

  it('chọn nhanh 7 ngày, chọn ngày tự do và báo lỗi khi ngày bắt đầu sau ngày kết thúc', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Hiệu quả gợi ý');

    await user.click(screen.getByRole('button', { name: '7 ngày' }));
    expect(dashboardApi.getDashboard).toHaveBeenCalledWith({
      from: '2026-10-25',
      to: '2026-10-31',
    });

    const from = screen.getByLabelText('Từ ngày');
    const to = screen.getByLabelText('Đến ngày');
    fireEvent.change(from, { target: { value: '2026-10-20' } });
    fireEvent.change(to, { target: { value: '2026-10-10' } });
    const calls = dashboardApi.getDashboard.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Xem' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc'
    );
    expect(dashboardApi.getDashboard).toHaveBeenCalledTimes(calls);

    fireEvent.change(to, { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Xem' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Chọn đủ ngày bắt đầu và ngày kết thúc');

    fireEvent.change(to, { target: { value: '2026-10-25' } });
    await user.click(screen.getByRole('button', { name: 'Xem' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(dashboardApi.getDashboard).toHaveBeenCalledWith({
      from: '2026-10-20',
      to: '2026-10-25',
    });
    expect(screen.getByRole('button', { name: '7 ngày' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('khoảng không có dữ liệu thì hiện câu báo, biểu đồ nằm ở mức 0', async () => {
    dashboardApi.getDashboard.mockResolvedValue(EMPTY);
    renderPage();
    expect(await screen.findByText('Chưa có đơn đặt trong khoảng này.')).toBeInTheDocument();
    expect(screen.getAllByText('Chưa có đơn đã giao trong khoảng này.')).toHaveLength(2);
    expect(screen.getByText('Chưa có lượt hiện gợi ý nào trong khoảng này.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có tiền hàng đã giao')).toBeInTheDocument();
    expect(screen.getByText('100k')).toBeInTheDocument();
    const chart = screen.getByRole('list', { name: 'Doanh thu theo ngày' });
    expect(chart.querySelector('.dash-dot')).toHaveStyle({ bottom: '0%' });
  });

  it('tải lỗi thì báo lỗi, bấm Thử lại thì tải lại', async () => {
    const user = userEvent.setup();
    const failed = {
      response: { status: 400, data: { detail: 'Chỉ xem được tối đa 366 ngày mỗi lần' } },
    };
    dashboardApi.getDashboard.mockRejectedValueOnce(failed);
    renderPage();
    expect(await screen.findByText('Chỉ xem được tối đa 366 ngày mỗi lần')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(screen.getByText('Hiệu quả gợi ý')).toBeInTheDocument());
    // Khoảng đang xem tải 2 lần, khoảng liền trước 1 lần.
    expect(dashboardApi.getDashboard).toHaveBeenCalledTimes(3);
  });

  it('so với khoảng liền trước cùng số ngày', async () => {
    const previous = {
      ...DATA,
      summary: { ...DATA.summary, revenue: 1_020_000, orders: 10, newCustomers: 0 },
      recommendations: { ...DATA.recommendations, total: row(null, null, 200, 15) },
    };
    mockPeriods(DATA, () => Promise.resolve(previous));
    renderPage();
    const tile = (label) => screen.getByText(label, { selector: 'dt' }).closest('.stat-tile');
    await waitFor(() => expect(tile('Doanh thu')).toHaveTextContent('+50% so với kỳ trước'));
    expect(dashboardApi.getDashboard).toHaveBeenCalledWith({
      from: '2026-09-02',
      to: '2026-10-01',
    });
    expect(tile('Đơn đặt')).toHaveTextContent('-50% so với kỳ trước');
    expect(tile('Khách hàng mới')).toHaveTextContent('Kỳ trước chưa có số liệu để so');
    expect(tile('Tỷ lệ bấm')).toHaveTextContent('+0,5% điểm phần trăm so với kỳ trước');
  });

  it('khoảng liền trước tải lỗi thì trang vẫn hiện, chỉ thiếu mức so sánh', async () => {
    mockPeriods(DATA, () => Promise.reject(new Error('lỗi')));
    renderPage();
    expect(await screen.findByText('Hiệu quả gợi ý')).toBeInTheDocument();
    expect(screen.queryByText('lỗi')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
  });

  it('bảng bán chạy dài thì vòng tròn trạng thái to ra, ngắn thì để gọn', async () => {
    const donut = () => document.querySelector('.status-donut');
    const { unmount } = renderPage();
    await screen.findByText('Hiệu quả gợi ý');
    expect(donut()).not.toHaveClass('is-tall');
    unmount();

    const topProducts = Array.from({ length: 10 }, (_, i) => ({
      ...DATA.topProducts[0],
      productId: i + 1,
    }));
    dashboardApi.getDashboard.mockResolvedValue({ ...DATA, topProducts });
    renderPage();
    await screen.findByText('Hiệu quả gợi ý');
    expect(donut()).toHaveClass('is-tall');
  });

  it('ô chọn trên biểu đồ chỉ thu gọn biểu đồ, không tải lại số liệu', async () => {
    const days = Array.from({ length: 30 }, (_, i) => ({
      ...DATA.days[1],
      date: `2026-10-${String(i + 1).padStart(2, '0')}`,
    }));
    dashboardApi.getDashboard.mockResolvedValue({ ...DATA, days });
    renderPage();
    const select = await screen.findByLabelText('Số ngày trên biểu đồ');
    const shown = () =>
      within(screen.getByRole('list', { name: 'Doanh thu theo ngày' })).getAllByRole('button');
    expect(shown()).toHaveLength(30);
    const calls = dashboardApi.getDashboard.mock.calls.length;
    expect(select).toHaveValue('30 ngày');
    await userEvent.click(select);
    await userEvent.click(screen.getByRole('option', { name: '7 ngày' }));
    expect(shown()).toHaveLength(7);
    expect(dashboardApi.getDashboard).toHaveBeenCalledTimes(calls);
  });
});

describe('xuất Excel', () => {
  beforeEach(() => {
    vi.mocked(dashboardApi.getDashboard).mockResolvedValue(DATA);
    URL.createObjectURL = vi.fn(() => 'blob:report');
    URL.revokeObjectURL = vi.fn();
  });

  it('tải tệp của đúng khoảng ngày đang xem, lỗi thì báo', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.mocked(dashboardApi.exportDashboard).mockResolvedValue(new Blob(['x']));
    renderWithContext(<DashboardPage />);
    const button = await screen.findByRole('button', { name: 'Xuất Excel' });
    await userEvent.click(button);
    await waitFor(() => expect(click).toHaveBeenCalled());
    const [range] = vi.mocked(dashboardApi.getDashboard).mock.calls[0];
    expect(dashboardApi.exportDashboard).toHaveBeenCalledWith(range);
    expect(click.mock.contexts[0].download).toBe(`bao-cao-${range.from}_${range.to}.xlsx`);

    vi.mocked(dashboardApi.exportDashboard).mockRejectedValue(new Error('x'));
    await userEvent.click(button);
    expect(await screen.findByText('Không xuất được tệp Excel')).toBeInTheDocument();
  });
});
