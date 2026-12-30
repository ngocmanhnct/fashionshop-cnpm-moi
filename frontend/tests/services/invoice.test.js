import { describe, expect, it } from 'vitest';
import { amountInWords, canInvoice } from '../../src/services/invoice';

describe('amountInWords', () => {
  it.each([
    [0, 'Không đồng'],
    [15, 'Mười lăm đồng'],
    [448000, 'Bốn trăm bốn mươi tám nghìn đồng'],
    [21015, 'Hai mươi mốt nghìn không trăm mười lăm đồng'],
    [1005000, 'Một triệu không trăm lẻ năm nghìn đồng'],
    [2000000000, 'Hai tỷ đồng'],
    [1000000015, 'Một tỷ không trăm mười lăm đồng'],
    [1500000000000, 'Một nghìn năm trăm tỷ đồng'],
  ])('%i đọc là "%s"', (value, words) => {
    expect(amountInWords(value)).toBe(words);
  });
});

describe('canInvoice', () => {
  it.each([
    [{ status: 'PENDING', paymentStatus: 'PAID' }, true],
    [{ status: 'DELIVERED', paymentStatus: null }, true],
    [{ status: 'PENDING', paymentStatus: null }, false],
    [{ status: 'PENDING', paymentStatus: 'PENDING' }, false],
    [{ status: 'CANCELLED', paymentStatus: 'PAID' }, false],
  ])('%o → %s', (order, expected) => {
    expect(canInvoice(order)).toBe(expected);
  });
});
