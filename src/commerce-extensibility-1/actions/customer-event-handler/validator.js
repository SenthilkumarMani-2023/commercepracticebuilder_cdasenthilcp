export const EVENT_TYPE = 'observer.customer_save_commit_after';

export class EventValidationError extends Error {
  constructor(code) {
    super(code);
    this.name = 'EventValidationError';
    this.code = code;
  }
}

function parseTimestamp(value) {
  if (typeof value !== 'string') throw new EventValidationError('invalid_timestamp');
  const timestamp = value.trim();
  // Commerce dates are usually UTC SQL timestamps; also accept an ISO 8601 timestamp with a zone.
  const sql = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(timestamp);
  if (sql) {
    const [, year, month, day, hour, minute, second] = sql.map(String);
    const iso = `${year}-${month}-${day}T${hour}:${minute}:${second}Z`;
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime()) && date.toISOString() === `${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`) {
      return date.toISOString();
    }
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(timestamp)) {
    const date = new Date(timestamp);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  throw new EventValidationError('invalid_timestamp');
}

/** Extract only fields approved for this subscription and safe envelope metadata. */
export function extractCustomerEvent(params) {
  const value = params?.data?.value;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new EventValidationError('invalid_payload');
  }
  const id = value.id;
  if (!((typeof id === 'number' && Number.isSafeInteger(id) && id > 0) ||
        (typeof id === 'string' && /^[1-9]\d*$/.test(id) && id.length <= 20))) {
    throw new EventValidationError('invalid_customer_id');
  }
  const customerId = String(id);
  const eventTimestamp = parseTimestamp(value.updated_at);
  if (params?.type !== undefined && params.type !== EVENT_TYPE) {
    throw new EventValidationError('invalid_event_type');
  }
  if (params?.id !== undefined && (typeof params.id !== 'string' ||
      !/^[a-zA-Z0-9._-]{1,128}$/.test(params.id))) {
    throw new EventValidationError('invalid_event_id');
  }
  return {
    'Event ID': params?.id || `${customerId}.${eventTimestamp.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
    'Event Type': EVENT_TYPE,
    'Customer ID': customerId,
    'Event Timestamp': eventTimestamp,
  };
}
