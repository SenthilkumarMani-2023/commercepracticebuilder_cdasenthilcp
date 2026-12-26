import { describe, expect, it } from 'vitest';
import { EVENT_TYPE, EventValidationError, extractCustomerEvent } from '../src/commerce-extensibility-1/actions/customer-event-handler/validator.js';

const valid = () => ({ id: 'delivery-01', type: EVENT_TYPE, data: { value: { id: '42', updated_at: '2026-01-02 03:04:05' } } });

describe('customer event extraction', () => {
  it('extracts requested identifiers and a normalized timestamp', () => {
    expect(extractCustomerEvent(valid())).toEqual({
      'Event ID': 'delivery-01', 'Event Type': EVENT_TYPE, 'Customer ID': '42',
      'Event Timestamp': '2026-01-02T03:04:05.000Z',
    });
  });
  it('uses a stable trace ID when no envelope event ID is supplied', () => {
    const params = valid();
    delete params.id;
    expect(extractCustomerEvent(params)['Event ID']).toBe('42.2026-01-02T03_04_05.000Z');
  });
  it.each([
    [undefined, 'invalid_payload'],
    [{ data: { value: [] } }, 'invalid_payload'],
    [{ data: { value: { id: 0, updated_at: '2026-01-02 03:04:05' } } }, 'invalid_customer_id'],
    [{ data: { value: { id: '42', updated_at: '2026-02-30 00:00:00' } } }, 'invalid_timestamp'],
    [{ data: { value: { id: '42' } } }, 'invalid_timestamp'],
    [{ ...valid(), type: 'observer.other' }, 'invalid_event_type'],
    [{ ...valid(), id: 'invalid id' }, 'invalid_event_id'],
  ])('rejects malformed input %#', (params, code) => {
    expect(() => extractCustomerEvent(params)).toThrow(EventValidationError);
    try { extractCustomerEvent(params); } catch (error) { expect(error.code).toBe(code); }
  });
  it('accepts numeric IDs and ISO timestamps with a timezone', () => {
    const params = { data: { value: { id: 42, updated_at: '2026-01-02T04:04:05+01:00' } } };
    expect(extractCustomerEvent(params)['Event Timestamp']).toBe('2026-01-02T03:04:05.000Z');
  });
});
