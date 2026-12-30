import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import { beforeEach, describe, expect, it } from 'vitest';
import { ProductEventLogModel } from '../../../src/modules/activity/activity.model.js';
import { AccountModel } from '../../../src/modules/auth/account.model.js';
import { insertOrder } from '../../analytics.js';
import { createProduct } from '../../fixtures.js';
import { api, bearer, createAdmin, createCustomer } from '../../helpers.js';

const at = (local: string) => new Date(`${local}:00+07:00`);
let admin: string;

beforeEach(async () => {
  admin = (await createAdmin()).token;
});

const dashboard = (query: Record<string, string> = {}) =>
  api().get('/api/admin/dashboard').query(query).set(bearer(admin));

async function customerSince(local: string) {
  const { id } = await createCustomer();
  // createdAt là trường bất biến của Mongoose nên ghi thẳng qua driver.
  await AccountModel.collection.updateOne({ _id: id as never }, { $set: { createdAt: at(local) } });
  return id;
}

let eventSeq = 0;
const event = (
  accountId: number,
  productId: number,
  type: 'SHOWN' | 'CLICKED',
  placement: string,
  source: string,
  local: string
) =>
  ProductEventLogModel.create({
    _id: ++eventSeq,
    accountId,
    productId,
    eventType: `RECOMMENDATION_${type}`,
    placement,
    source,
    rankPosition: 1,
    createdAt: at(local),
  });

describe('bảng điều khiển (US-26, BR-45)', () => {
  it('doanh thu theo ngày Việt Nam, trạng thái, bán chạy, hiệu quả gợi ý', async () => {
    const buyer = await customerSince('2031-03-02T09:00');
    await customerSince('2031-02-27T09:00');
    const shoe = await createProduct({ name: 'Giày tổng quan' });
    const sock = await createProduct({ name: 'Vớ tổng quan' });
    // 01:00 ngày 3/3 giờ Việt Nam là 18:00 ngày 2/3 UTC: vẫn là doanh thu ngày 3/3.
    await insertOrder(buyer, {
      totalAmount: 230_000,
      subtotalAmount: 200_000,
      createdAt: at('2031-03-03T01:00'),
      items: [{ productId: shoe.id, quantity: 2 }],
    });
    await insertOrder(buyer, {
      totalAmount: 100_000,
      subtotalAmount: 100_000,
      createdAt: at('2031-03-03T12:00'),
      items: [{ productId: sock.id, quantity: 5 }],
    });
    await insertOrder(buyer, {
      status: 'PENDING',
      totalAmount: 500_000,
      createdAt: at('2031-03-01T10:00'),
    });
    await insertOrder(buyer, {
      status: 'CANCELLED',
      totalAmount: 900_000,
      createdAt: at('2031-03-02T10:00'),
    });
    await insertOrder(buyer, { totalAmount: 700_000, createdAt: at('2031-03-06T00:00') });
    // Bấm giày 2 ngày trước đơn: tính (bấm 2 lần vẫn tính 1). Bấm vớ 10 ngày trước: không tính.
    await event(buyer, shoe.id, 'SHOWN', 'HOME', 'BEHAVIOR', '2031-03-01T08:00');
    await event(buyer, shoe.id, 'CLICKED', 'HOME', 'BEHAVIOR', '2031-03-01T08:00');
    await event(buyer, sock.id, 'SHOWN', 'PRODUCT_DETAIL', 'RELATED', '2031-03-02T08:00');
    await event(buyer, sock.id, 'CLICKED', 'HOME', 'BEHAVIOR', '2031-02-21T08:00');
    await event(buyer, shoe.id, 'CLICKED', 'HOME', 'BEHAVIOR', '2031-02-28T08:00');

    const { body } = await dashboard({ from: '2031-03-01', to: '2031-03-05' }).expect(200);
    expect(body).toMatchObject({ from: '2031-03-01', to: '2031-03-05' });
    expect(body.summary).toEqual({
      revenue: 330_000,
      deliveredOrders: 2,
      orders: 4,
      averageOrderValue: 165_000,
      newCustomers: 1,
      goodsRevenue: 300_000,
      recommendedRevenue: 2_000,
      recommendedShare: 0.67,
    });
    expect(body.days).toEqual([
      { date: '2031-03-01', revenue: 0, deliveredOrders: 0, orders: 1 },
      { date: '2031-03-02', revenue: 0, deliveredOrders: 0, orders: 1 },
      { date: '2031-03-03', revenue: 330_000, deliveredOrders: 2, orders: 2 },
      { date: '2031-03-04', revenue: 0, deliveredOrders: 0, orders: 0 },
      { date: '2031-03-05', revenue: 0, deliveredOrders: 0, orders: 0 },
    ]);
    expect(body.ordersByStatus).toEqual([
      { status: 'PENDING', count: 1 },
      { status: 'PROCESSING', count: 0 },
      { status: 'SHIPPING', count: 0 },
      { status: 'DELIVERED', count: 2 },
      { status: 'CANCELLED', count: 1 },
    ]);
    expect(body.topProducts).toEqual([
      { productId: sock.id, name: 'Vớ tổng quan', quantity: 5, revenue: 5_000 },
      { productId: shoe.id, name: 'Giày tổng quan', quantity: 2, revenue: 2_000 },
    ]);
    expect(body.recommendations).toEqual({
      total: { placement: null, source: null, shown: 2, clicked: 1, ctr: 50 },
      byPlacement: [
        { placement: 'HOME', source: null, shown: 1, clicked: 1, ctr: 100 },
        { placement: 'PRODUCT_DETAIL', source: null, shown: 1, clicked: 0, ctr: 0 },
      ],
      bySource: [
        { placement: null, source: 'BEHAVIOR', shown: 1, clicked: 1, ctr: 100 },
        { placement: null, source: 'RELATED', shown: 1, clicked: 0, ctr: 0 },
      ],
    });
  });

  it('khoảng không có gì thì toàn số 0, tỷ lệ null', async () => {
    const { body } = await dashboard({ from: '2031-07-01', to: '2031-07-01' }).expect(200);
    expect(body.summary).toMatchObject({
      revenue: 0,
      averageOrderValue: null,
      recommendedShare: null,
    });
    expect(body.days).toHaveLength(1);
    expect(body.topProducts).toEqual([]);
    expect(body.recommendations).toMatchObject({ total: { ctr: null }, byPlacement: [] });
  });

  it('mặc định 30 ngày; khoảng ngược, quá 366 ngày, ngày không có thật thì 400', async () => {
    expect((await dashboard().expect(200)).body.days).toHaveLength(30);
    const reversed = await dashboard({ from: '2031-03-05', to: '2031-03-01' }).expect(400);
    expect(reversed.body.detail).toBe('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc');
    const long = await dashboard({ from: '2030-01-01', to: '2031-01-02' }).expect(400);
    expect(long.body.detail).toBe('Chỉ xem được tối đa 366 ngày mỗi lần');
    const year = await dashboard({ from: '2030-01-01', to: '2031-01-01' }).expect(200);
    expect(year.body.days).toHaveLength(366);
    await dashboard({ from: '2031-13-01' }).expect(400);
    await dashboard({ from: '2031-02-30' }).expect(400);
  });
});

/** Tải tệp nhị phân qua supertest. */
const download = (query: Record<string, string>, token = admin) =>
  api()
    .get('/api/admin/dashboard/export')
    .query(query)
    .set(bearer(token))
    .buffer(true)
    .parse((res, done) => {
      const chunks: Buffer[] = [];
      res.on('data', (c: Buffer) => chunks.push(c));
      res.on('end', () => done(null, Buffer.concat(chunks)));
    });

describe('xuất Excel bảng điều khiển', () => {
  it('1 trang tính, 2 biểu đồ, số liệu là số, đúng khoảng ngày', async () => {
    const buyer = await customerSince('2032-03-02T09:00');
    const shoe = await createProduct({ name: '=Giày xuất Excel' });
    await insertOrder(buyer, {
      totalAmount: 230_000,
      subtotalAmount: 200_000,
      createdAt: at('2032-03-03T01:00'),
      items: [{ productId: shoe.id, quantity: 2 }],
    });
    const res = await download({ from: '2032-03-01', to: '2032-03-05' }).expect(200);
    expect(res.headers['content-type']).toContain('spreadsheetml.sheet');
    expect(res.headers['content-disposition']).toBe(
      'attachment; filename=bao-cao-2032-03-01_2032-03-05.xlsx'
    );
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(res.body as never);
    expect(book.worksheets.map((s) => s.name)).toEqual(['Báo cáo']);
    const values: unknown[][] = [];
    book.worksheets[0].eachRow((r) =>
      r.eachCell((c) => values.push([c.address.replace(/\d+/, ''), c.value]))
    );
    const texts = values.map(([, v]) => v);
    expect(texts).toContain('BÁO CÁO KINH DOANH');
    expect(texts).toContain('Doanh thu theo ngày (triệu đồng)');
    expect(texts).toContain('03/03');
    expect(texts).toContain(230_000);
    // Tên bắt đầu bằng "=" vẫn là chữ, không thành công thức.
    expect(texts).toContain('=Giày xuất Excel');
    expect(texts).toContain('Người lập biểu');

    const zip = await JSZip.loadAsync(res.body as Buffer);
    const bar = await zip.file('xl/charts/chart1.xml')!.async('string');
    const pie = await zip.file('xl/charts/chart2.xml')!.async('string');
    expect(bar).toContain('<c:barChart>');
    // Nhãn nằm ở cột ẩn: Excel phải vẫn vẽ.
    expect(bar).toContain('<c:plotVisOnly val="0"/>');
    expect(bar).toContain('<c:v>230000</c:v>');
    expect(pie).toContain('<c:pieChart>');
    expect(pie).toContain('<c:v>Đã giao</c:v>');
  });

  it('khoảng dài gộp theo tuần, dài hơn nữa gộp theo tháng', async () => {
    const title = async (from: string, to: string) => {
      const res = await download({ from, to }).expect(200);
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(res.body as never);
      return book.worksheets[0].getCell('A10').value;
    };
    expect(await title('2033-01-01', '2033-03-31')).toBe(
      'Doanh thu theo tuần (triệu đồng, ghi theo ngày đầu tuần)'
    );
    expect(await title('2033-01-01', '2033-12-31')).toBe('Doanh thu theo tháng (triệu đồng)');
  });

  it('không có đơn thì không vẽ biểu đồ tròn', async () => {
    const res = await download({ from: '2034-01-01', to: '2034-01-05' }).expect(200);
    const zip = await JSZip.loadAsync(res.body as Buffer);
    expect(zip.file('xl/charts/chart2.xml')).toBeNull();
    const book = new ExcelJS.Workbook();
    await book.xlsx.load(res.body as never);
  });

  it('chỉ quản trị viên tải được; khoảng ngày sai thì 400', async () => {
    const customer = await createCustomer();
    await api().get('/api/admin/dashboard/export').expect(401);
    await download({}, customer.token).expect(403);
    await download({ from: '2032-03-05', to: '2032-03-01' }).expect(400);
  });
});
