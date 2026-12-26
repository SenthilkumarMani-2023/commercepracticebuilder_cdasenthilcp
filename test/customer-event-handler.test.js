import { afterEach, describe, expect, it, vi } from 'vitest';
import { main } from '../src/commerce-extensibility-1/actions/customer-event-handler/index.js';

const params = () => ({ LOG_LEVEL: 'info', data: { value: { id: 12, updated_at: '2026-01-02 03:04:05', email: 'do-not-log@example.test' } } });
afterEach(() => vi.restoreAllMocks());

describe('customer-event-handler', () => {
  it('returns 200 and logs only the requested identifiers', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => {});
    const result = await main(params());
    expect(result.statusCode).toBe(200);
    expect(result.body).toMatchObject({ success: true, 'Customer ID': '12', 'Event Type': 'observer.customer_save_commit_after' });
    expect(log).toHaveBeenCalledOnce();
    expect(log.mock.calls[0][0]).toContain('"Event ID"');
    expect(log.mock.calls[0][0]).not.toContain('do-not-log@example.test');
  });
  it('returns 400 and logs only sanitized payload shape for invalid input', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const result = await main({ data: { value: { id: null, email: 'private@example.test' } } });
    expect(result).toMatchObject({ statusCode: 400, body: { success: false, error: 'invalid_event' } });
    expect(log.mock.calls[0][0]).not.toContain('private@example.test');
  });
  it('returns 500 if the logger fails unexpectedly without leaking internals', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => { throw new Error('logger_failed'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await main(params())).toEqual({ statusCode: 500, body: { success: false, error: 'internal_error' } });
  });
  it('suppresses info logs at error level but still processes events', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => {});
    expect((await main({ ...params(), LOG_LEVEL: 'error' })).statusCode).toBe(200);
    expect(log).not.toHaveBeenCalled();
  });
});
