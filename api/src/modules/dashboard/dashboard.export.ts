import ExcelJS from 'exceljs';
import { now } from '../../core/time/clock.js';
import { vnToday } from '../../core/time/vn.js';
import type { OrderStatus } from '../order/order.model.js';
import { addCharts, type Chart } from './dashboard.charts.js';
import type { dashboardService } from './dashboard.service.js';

type Overview = Awaited<ReturnType<typeof dashboardService.overview>>;

const SHEET = 'Báo cáo';
const FONT = 'Times New Roman';
const NAVY = 'FF1F3864';
const PALE = 'FFD9E2F3';
const COUNT = '#,##0';
const MONEY = '#,##0" đ"';
/** Dòng bắt đầu phần bảng số liệu: biểu đồ ở trang in 1, bảng ở trang in 2. */
const TABLES_ROW = 42;
const TOP_PRODUCTS = 5;

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};

/** Ngày yyyy-MM-dd → dd/MM/yyyy, dd/MM, MM/yyyy. */
const vnDate = (iso: string) => iso.split('-').reverse().join('/');
const dayMonth = (iso: string) => vnDate(iso).slice(0, 5);
const monthYear = (iso: string) => vnDate(iso).slice(3);

interface Bucket {
  label: string;
  from: string;
  to: string;
  revenue: number;
}

/**
 * Gộp doanh thu cho vừa biểu đồ cột: tới 14 ngày thì theo ngày, tới 120 ngày theo tuần (7 ngày
 * tính từ ngày đầu), dài hơn theo tháng.
 */
function revenueBuckets(days: Overview['days']): { title: string; buckets: Bucket[] } {
  const byMonth = days.length > 120;
  const size = days.length > 14 ? 7 : 1;
  const groups = new Map<string, Overview['days']>();
  days.forEach((d, i) => {
    const key = byMonth ? d.date.slice(0, 7) : String(Math.floor(i / size));
    groups.set(key, [...(groups.get(key) ?? []), d]);
  });
  const buckets = [...groups.values()].map((group) => {
    const [first, last] = [group[0].date, group[group.length - 1].date];
    return {
      label: byMonth ? monthYear(first) : dayMonth(first),
      from: dayMonth(first),
      to: dayMonth(last),
      revenue: group.reduce((s, d) => s + d.revenue, 0),
    };
  });
  const title = byMonth
    ? 'Doanh thu theo tháng (triệu đồng)'
    : size === 7
      ? 'Doanh thu theo tuần (triệu đồng, ghi theo ngày đầu tuần)'
      : 'Doanh thu theo ngày (triệu đồng)';
  return { title, buckets };
}

const THIN = { style: 'thin', color: { argb: 'FFBFBFBF' } } as const;
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

interface Style {
  size?: number;
  bold?: boolean;
  italic?: boolean;
  color?: string;
  fill?: string;
  align?: 'left' | 'center' | 'right';
  numFmt?: string;
  border?: boolean;
}

const HEAD: Style = { bold: true, color: 'FFFFFFFF', fill: NAVY, align: 'center', border: true };
const CELL: Style = { border: true };
const NUMBER: Style = { border: true, align: 'right', numFmt: COUNT };
const TOTAL: Style = { border: true, bold: true, fill: PALE };

/** Ghi 1 ô hoặc 1 vùng gộp (vd "A1:D1"); tô nền và kẻ viền cả vùng. */
function put(sheet: ExcelJS.Worksheet, range: string, value: ExcelJS.CellValue, style: Style = {}) {
  const [from, to = from] = range.split(':');
  if (to !== from) sheet.mergeCells(range);
  const first = sheet.getCell(from);
  first.value = value;
  const { size = 11, bold, italic, color, align = 'left' } = style;
  first.font = { name: FONT, size, bold, italic, ...(color && { color: { argb: color } }) };
  first.alignment = { horizontal: align, vertical: 'middle' };
  if (style.numFmt) first.numFmt = style.numFmt;
  const last = sheet.getCell(to);
  for (let r = Number(first.row); r <= Number(last.row); r++) {
    for (let c = Number(first.col); c <= Number(last.col); c++) {
      const cell = sheet.getCell(r, c);
      if (style.fill) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.fill } };
      }
      if (style.border) cell.border = BORDER;
    }
  }
}

/** Tên phần, gạch chân hết bề ngang trang. */
function section(sheet: ExcelJS.Worksheet, row: number, title: string): void {
  put(sheet, `A${row}:H${row}`, title, { bold: true, size: 12, color: NAVY });
  for (let c = 1; c <= 8; c++) {
    sheet.getCell(row, c).border = { bottom: { style: 'medium', color: { argb: NAVY } } };
  }
  sheet.getRow(row).height = 20;
}

/** Tên, khoảng ngày và 6 chỉ số chính. */
function header(sheet: ExcelJS.Worksheet, data: Overview): void {
  put(sheet, 'A1:D1', 'AURA BOUTIQUE', { bold: true });
  put(sheet, 'E1:H1', `Ngày xuất: ${vnDate(vnToday(now()))}`, { italic: true, align: 'right' });
  put(sheet, 'A2:H2', 'BÁO CÁO KINH DOANH', { bold: true, size: 18, align: 'center' });
  sheet.getRow(2).height = 28;
  const period = `Từ ngày ${vnDate(data.from)} đến ngày ${vnDate(data.to)}`;
  put(sheet, 'A3:H3', period, { italic: true, align: 'center' });

  const s = data.summary;
  const cards: [string, number | string, string][] = [
    ['Doanh thu', s.revenue, MONEY],
    ['Đơn đặt', s.orders, COUNT],
    ['Đơn đã giao', s.deliveredOrders, COUNT],
    ['Giá trị đơn trung bình', s.averageOrderValue ?? '–', MONEY],
    ['Khách hàng mới', s.newCustomers, COUNT],
    ['Doanh thu từ gợi ý', s.recommendedRevenue, MONEY],
  ];
  const slots = [
    ['A', 'B'],
    ['C', 'E'],
    ['F', 'H'],
  ];
  cards.forEach(([label, value, numFmt], i) => {
    const row = 5 + Math.floor(i / 3) * 2;
    const [a, b] = slots[i % 3];
    const center = { align: 'center', border: true } as const;
    put(sheet, `${a}${row}:${b}${row}`, label, { ...center, size: 10, fill: PALE });
    put(sheet, `${a}${row + 1}:${b}${row + 1}`, value, {
      ...center,
      bold: true,
      size: 14,
      color: NAVY,
      numFmt,
    });
    sheet.getRow(row + 1).height = 22;
  });
}

const sum = (col: string, from: number, to: number, result: number) => ({
  formula: `SUM(${col}${from}:${col}${to})`,
  result,
});

const ref = (col: string, from: number, to: number) => `'${SHEET}'!$${col}$${from}:$${col}$${to}`;

/** Bảng doanh thu và bảng trạng thái nằm cạnh nhau; trả về dòng cuối và liên kết cho biểu đồ. */
function tables(sheet: ExcelJS.Worksheet, data: Overview, buckets: Bucket[]) {
  const head = TABLES_ROW + 1;
  const first = head + 1;
  section(sheet, TABLES_ROW, 'Số liệu chi tiết');

  put(sheet, `A${head}`, 'Từ ngày', HEAD);
  put(sheet, `B${head}`, 'Đến ngày', HEAD);
  put(sheet, `C${head}`, 'Doanh thu (đ)', HEAD);
  buckets.forEach((b, i) => {
    put(sheet, `A${first + i}`, b.from, { ...CELL, align: 'center' });
    put(sheet, `B${first + i}`, b.to, { ...CELL, align: 'center' });
    put(sheet, `C${first + i}`, b.revenue, NUMBER);
  });
  const last = first + buckets.length - 1;
  put(sheet, `A${last + 1}:B${last + 1}`, 'Tổng cộng', { ...TOTAL, align: 'center' });
  put(sheet, `C${last + 1}`, sum('C', first, last, data.summary.revenue), {
    ...TOTAL,
    align: 'right',
    numFmt: COUNT,
  });

  put(sheet, `E${head}:G${head}`, 'Trạng thái đơn', HEAD);
  put(sheet, `H${head}`, 'Số đơn', HEAD);
  data.ordersByStatus.forEach((o, i) => {
    put(sheet, `E${first + i}:G${first + i}`, STATUS_LABELS[o.status], CELL);
    put(sheet, `H${first + i}`, o.count, NUMBER);
  });
  const statusLast = first + data.ordersByStatus.length - 1;
  put(sheet, `E${statusLast + 1}:G${statusLast + 1}`, 'Tổng cộng', TOTAL);
  put(sheet, `H${statusLast + 1}`, sum('H', first, statusLast, data.summary.orders), {
    ...TOTAL,
    align: 'right',
    numFmt: COUNT,
  });

  // Phần ghi nhãn cho biểu đồ cột nằm ở cột ẩn J, cạnh bảng: nhãn theo tháng khác cột "Từ ngày".
  buckets.forEach((b, i) => {
    sheet.getCell(`J${first + i}`).value = b.label;
  });
  sheet.getColumn('J').hidden = true;

  return {
    end: Math.max(last, statusLast) + 1,
    revenue: {
      labels: buckets.map((b) => b.label),
      values: buckets.map((b) => b.revenue),
      labelRef: ref('J', first, last),
      valueRef: ref('C', first, last),
    },
    status: {
      labels: data.ordersByStatus.map((o) => STATUS_LABELS[o.status]),
      values: data.ordersByStatus.map((o) => o.count),
      labelRef: ref('E', first, statusLast),
      valueRef: ref('H', first, statusLast),
    },
  };
}

/** 5 sản phẩm bán chạy và chỗ ký; trả về dòng cuối. */
function topProducts(sheet: ExcelJS.Worksheet, data: Overview, row: number): number {
  section(sheet, row, `${TOP_PRODUCTS} sản phẩm bán chạy nhất`);
  put(sheet, `A${row + 1}`, 'STT', HEAD);
  put(sheet, `B${row + 1}:F${row + 1}`, 'Sản phẩm', HEAD);
  put(sheet, `G${row + 1}`, 'Đã bán', HEAD);
  put(sheet, `H${row + 1}`, 'Tiền hàng (đ)', HEAD);
  const products = data.topProducts.slice(0, TOP_PRODUCTS);
  products.forEach((p, i) => {
    const r = row + 2 + i;
    put(sheet, `A${r}`, i + 1, { ...CELL, align: 'center' });
    put(sheet, `B${r}:F${r}`, p.name, CELL);
    put(sheet, `G${r}`, p.quantity, NUMBER);
    put(sheet, `H${r}`, p.revenue, NUMBER);
  });
  if (products.length === 0) {
    put(sheet, `A${row + 2}:H${row + 2}`, 'Chưa có đơn đã giao trong khoảng này.', {
      ...CELL,
      italic: true,
      align: 'center',
    });
  }
  const sign = row + 3 + Math.max(products.length, 1);
  put(sheet, `F${sign}:H${sign}`, 'Người lập biểu', { bold: true, align: 'center' });
  put(sheet, `F${sign + 1}:H${sign + 1}`, '(Ký, ghi rõ họ tên)', {
    italic: true,
    align: 'center',
  });
  return sign + 1;
}

/**
 * Tệp .xlsx của bảng điều khiển (US-26): 1 trang tính khổ A4 gồm chỉ số chính, biểu đồ doanh thu,
 * biểu đồ đơn theo trạng thái, rồi tới các bảng số liệu.
 */
export async function dashboardWorkbook(data: Overview): Promise<Buffer> {
  const book = new ExcelJS.Workbook();
  book.creator = 'Aura Boutique';
  const sheet = book.addWorksheet(SHEET, {
    views: [{ showGridLines: false }],
    properties: { defaultRowHeight: 17 },
    pageSetup: {
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
    },
  });
  [13, 13, 17, 3, 11, 11, 11, 15].forEach((width, i) => {
    sheet.getColumn(i + 1).width = width;
  });

  const { title, buckets } = revenueBuckets(data.days);
  header(sheet, data);
  section(sheet, 10, title);
  section(sheet, 27, 'Tỷ lệ đơn hàng theo trạng thái');
  sheet.getRow(TABLES_ROW - 1).addPageBreak();
  const { end, revenue, status } = tables(sheet, data, buckets);
  const lastRow = topProducts(sheet, data, end + 2);
  // Chiều cao cố định để biểu đồ và chỗ ngắt trang rơi đúng chỗ.
  for (let r = 11; r <= lastRow; r++) {
    if (!sheet.getRow(r).height) sheet.getRow(r).height = 17;
  }
  sheet.pageSetup.printArea = `A1:H${lastRow}`;

  const charts: Chart[] = [{ kind: 'column', series: revenue, place: [0, 10, 8, 25] }];
  if (data.summary.orders > 0) {
    charts.push({ kind: 'pie', series: status, place: [1, 27, 7, 40] });
  } else {
    put(sheet, 'A29:H29', 'Chưa có đơn đặt trong khoảng này.', { italic: true, align: 'center' });
  }
  return addCharts((await book.xlsx.writeBuffer()) as ArrayBuffer, charts);
}
