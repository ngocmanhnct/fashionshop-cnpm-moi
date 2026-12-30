import ExcelJS from 'exceljs';
import { now } from '../../core/time/clock.js';
import { vnToday } from '../../core/time/vn.js';
import type { OrderStatus } from '../order/order.model.js';
import type { dashboardService } from './dashboard.service.js';

type Overview = Awaited<ReturnType<typeof dashboardService.overview>>;
type Cell = string | number | null;

const MONEY = '#,##0';
const COUNT = '#,##0';
const PERCENT = '0.00"%"';
const FONT = 'Times New Roman';
const HEADER_FILL = 'FF1F3864';
const TOTAL_FILL = 'FFD9E1F2';
/** Dòng tên cột: sau tên đơn vị, tiêu đề, khoảng ngày, ngày xuất, đơn vị tính. */
const HEADER_ROW = 6;

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
};
/** Cùng tên với trang quản trị (admin/src/locales/vi/recommendation.json). */
const PLACEMENT_LABELS: Record<string, string> = {
  HOME: 'Trang chủ',
  HOME_RECENT: 'Vừa xem / vừa thêm vào giỏ',
  PRODUCT_DETAIL: 'Chi tiết sản phẩm',
  SURVEY_RESULT: 'Kết quả khảo sát',
  CART: 'Giỏ hàng',
};
const SOURCE_LABELS: Record<string, string> = {
  BEHAVIOR: 'Theo hành vi',
  SURVEY: 'Theo khảo sát',
  RELATED: 'Sản phẩm tương tự',
  RULE: 'Quy tắc',
  POPULAR: 'Bán chạy',
};

interface Column {
  header: string;
  width: number;
  numFmt?: string;
  align?: 'left' | 'center';
  /** Cột tiền: trang tính ghi đơn vị VNĐ. */
  money?: boolean;
}

interface Table {
  /** Tên trang tính. */
  name: string;
  /** Tiêu đề báo cáo in giữa trang. */
  title: string;
  columns: Column[];
  rows: Cell[][];
  /** Dòng tổng cộng, in đậm dưới bảng. */
  total?: Cell[];
}

/** Ngày yyyy-MM-dd → dd/MM/yyyy. */
const vnDate = (iso: string) => iso.split('-').reverse().join('/');

const THIN = { style: 'thin' } as const;
const BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };

/** Một dòng chữ trải hết bề rộng bảng. */
function banner(
  sheet: ExcelJS.Worksheet,
  row: number,
  width: number,
  text: string,
  font: Partial<ExcelJS.Font>,
  horizontal: 'left' | 'center' | 'right' = 'center'
): void {
  sheet.mergeCells(row, 1, row, width);
  const cell = sheet.getCell(row, 1);
  cell.value = text;
  cell.font = { name: FONT, ...font };
  cell.alignment = { horizontal, vertical: 'middle' };
}

/** Kẻ khung, phông và canh lề cho 1 dòng của bảng. */
function styleRow(row: ExcelJS.Row, columns: Column[], fill?: string): void {
  columns.forEach((c, i) => {
    const cell = row.getCell(i + 1);
    cell.border = BORDER;
    cell.font = { name: FONT, size: 12, bold: fill !== undefined };
    cell.alignment = {
      horizontal: c.align ?? (c.numFmt ? 'right' : 'left'),
      vertical: 'middle',
      wrapText: true,
      indent: c.align === 'center' ? 0 : 1,
    };
    row.height = 19;
    if (c.numFmt) cell.numFmt = c.numFmt;
    if (fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
  });
}

/** Một trang tính theo mẫu báo cáo: đầu đề, bảng có khung, dòng tổng, chỗ ký. */
function addSheet(
  book: ExcelJS.Workbook,
  period: string,
  exportedOn: string,
  table: Table
): ExcelJS.Worksheet {
  const { name, title, columns, rows, total } = table;
  const sheet = book.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: HEADER_ROW, showGridLines: false }],
    pageSetup: {
      paperSize: 9,
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      printTitlesRow: `${HEADER_ROW}:${HEADER_ROW}`,
      margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    },
    headerFooter: { oddFooter: '&CTrang &P / &N' },
  });
  const width = columns.length;
  columns.forEach((c, i) => {
    sheet.getColumn(i + 1).width = c.width;
  });
  banner(sheet, 1, width, 'AURA BOUTIQUE', { bold: true, size: 12 }, 'left');
  banner(sheet, 2, width, title, { bold: true, size: 16 });
  banner(sheet, 3, width, period, { italic: true, size: 12 });
  banner(sheet, 4, width, `Ngày xuất: ${exportedOn}`, { italic: true, size: 11 });
  if (columns.some((c) => c.money)) {
    banner(sheet, 5, width, 'Đơn vị tính: VNĐ', { italic: true, size: 11 }, 'right');
  }
  sheet.getRow(2).height = 26;

  const header = sheet.getRow(HEADER_ROW);
  header.values = columns.map((c) => c.header);
  header.height = 22;
  styleRow(header, columns, HEADER_FILL);
  header.eachCell((cell) => {
    cell.font = { name: FONT, size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  });

  for (const values of rows) styleRow(sheet.addRow(values), columns);
  if (total) styleRow(sheet.addRow(total), columns, TOTAL_FILL);

  const sign = sheet.rowCount + 2;
  const middle = Math.max(1, Math.floor(width / 2));
  const signature = (from: number, to: number, role: string) => {
    [role, '(Ký, ghi rõ họ tên)'].forEach((text, i) => {
      if (to > from) sheet.mergeCells(sign + i, from, sign + i, to);
      const cell = sheet.getCell(sign + i, from);
      cell.value = text;
      cell.font = { name: FONT, size: 12, bold: i === 0, italic: i === 1 };
      cell.alignment = { horizontal: 'center' };
    });
  };
  signature(1, middle, 'Người lập biểu');
  signature(middle + 1, width, 'Quản lý cửa hàng');
  return sheet;
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Tệp .xlsx của bảng điều khiển (US-26) cho khoảng ngày đã tính. */
export async function dashboardWorkbook(data: Overview): Promise<Buffer> {
  const book = new ExcelJS.Workbook();
  book.creator = 'Aura Boutique';
  const period = `Từ ngày ${vnDate(data.from)} đến ngày ${vnDate(data.to)}`;
  const exportedOn = vnDate(vnToday(now()));
  const add = (table: Table) => addSheet(book, period, exportedOn, table);
  const s = data.summary;

  const summary: [string, number | null, string][] = [
    ['Doanh thu', s.revenue, MONEY],
    ['Đơn đã giao', s.deliveredOrders, COUNT],
    ['Đơn đặt', s.orders, COUNT],
    ['Giá trị đơn trung bình', s.averageOrderValue, MONEY],
    ['Khách hàng mới', s.newCustomers, COUNT],
    ['Tiền hàng đã giao', s.goodsRevenue, MONEY],
    ['Doanh thu từ gợi ý', s.recommendedRevenue, MONEY],
    ['Tỷ trọng doanh thu từ gợi ý', s.recommendedShare, PERCENT],
  ];
  const overview = add({
    name: 'Tổng quan',
    title: 'BÁO CÁO TỔNG QUAN KINH DOANH',
    columns: [
      { header: 'Chỉ số', width: 48 },
      { header: 'Giá trị', width: 28, numFmt: COUNT, money: true },
    ],
    rows: summary.map(([label, value]) => [label, value]),
  });
  // Mỗi chỉ số một kiểu số, nên định dạng theo dòng thay vì theo cột.
  summary.forEach(([, , numFmt], i) => {
    overview.getRow(HEADER_ROW + 1 + i).getCell(2).numFmt = numFmt;
  });

  add({
    name: 'Theo ngày',
    title: 'BÁO CÁO DOANH THU THEO NGÀY',
    columns: [
      { header: 'Ngày', width: 20, align: 'center' },
      { header: 'Doanh thu', width: 26, numFmt: MONEY, money: true },
      { header: 'Đơn đã giao', width: 18, numFmt: COUNT },
      { header: 'Đơn đặt', width: 18, numFmt: COUNT },
    ],
    rows: data.days.map((d) => [vnDate(d.date), d.revenue, d.deliveredOrders, d.orders]),
    total: ['Tổng cộng', s.revenue, s.deliveredOrders, s.orders],
  });
  add({
    name: 'Trạng thái đơn',
    title: 'BÁO CÁO ĐƠN HÀNG THEO TRẠNG THÁI',
    columns: [
      { header: 'Trạng thái', width: 48 },
      { header: 'Số đơn', width: 28, numFmt: COUNT },
    ],
    rows: data.ordersByStatus.map((o) => [STATUS_LABELS[o.status], o.count]),
    total: ['Tổng cộng', sum(data.ordersByStatus.map((o) => o.count))],
  });
  add({
    name: 'Sản phẩm bán chạy',
    title: 'BÁO CÁO SẢN PHẨM BÁN CHẠY',
    columns: [
      { header: 'STT', width: 8, align: 'center' },
      { header: 'Sản phẩm', width: 50 },
      { header: 'Đã bán', width: 12, numFmt: COUNT },
      { header: 'Tiền hàng', width: 20, numFmt: MONEY, money: true },
    ],
    rows: data.topProducts.map((p, i) => [i + 1, p.name, p.quantity, p.revenue]),
    total: [
      null,
      'Tổng cộng',
      sum(data.topProducts.map((p) => p.quantity)),
      sum(data.topProducts.map((p) => p.revenue)),
    ],
  });

  // Vị trí và nguồn là 2 cách chia cùng một tổng, nên mỗi cách 1 trang để dòng tổng cộng đúng.
  const r = data.recommendations;
  const clicks = (name: string, title: string, header: string, rows: [string, typeof r.total][]) =>
    add({
      name,
      title,
      columns: [
        { header, width: 46 },
        { header: 'Lượt hiện', width: 14, numFmt: COUNT },
        { header: 'Lượt bấm', width: 14, numFmt: COUNT },
        { header: 'Tỷ lệ bấm', width: 14, numFmt: PERCENT },
      ],
      rows: rows.map(([label, c]): Cell[] => [label, c.shown, c.clicked, c.ctr]),
      total: ['Tổng cộng', r.total.shown, r.total.clicked, r.total.ctr],
    });
  clicks(
    'Gợi ý theo vị trí',
    'BÁO CÁO HIỆU QUẢ GỢI Ý THEO VỊ TRÍ',
    'Vị trí hiển thị',
    r.byPlacement.map((c) => [PLACEMENT_LABELS[c.placement!] ?? String(c.placement), c])
  );
  clicks(
    'Gợi ý theo nguồn',
    'BÁO CÁO HIỆU QUẢ GỢI Ý THEO NGUỒN',
    'Nguồn gợi ý',
    r.bySource.map((c) => [SOURCE_LABELS[c.source!] ?? String(c.source), c])
  );

  return Buffer.from(await book.xlsx.writeBuffer());
}
