import { durationBand, metricArea } from './performance';

describe('Performance event dimensions', () => {
  it('keeps identifiers, addresses and query strings out of event labels', () => {
    expect(metricArea('/api/orders/CS-123?contact=steven')).toBe('orders');
    expect(metricArea('/receipt/INV-555')).toBe('receipt');
    expect(metricArea('/someone@example.org')).toBe('other');
    expect(metricArea('/?status=welcome')).toBe('home');
  });
  it('assigns the exact dashboard latency buckets at both boundaries', () => {
    expect([249, 250, 999, 1000].map(durationBand)).toEqual([
      'under 250 ms',
      '250-999 ms',
      '250-999 ms',
      '1 s or more',
    ]);
  });
});
