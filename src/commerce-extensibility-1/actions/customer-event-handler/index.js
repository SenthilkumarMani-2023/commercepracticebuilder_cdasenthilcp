import { EventValidationError, extractCustomerEvent } from './validator.js';

const levels = { debug: 0, info: 1, warn: 2, error: 3 };

export async function main(params) {
  try {
    const details = extractCustomerEvent(params);
    const level = typeof params?.LOG_LEVEL === 'string' && Object.hasOwn(levels, params.LOG_LEVEL.toLowerCase())
      ? params.LOG_LEVEL.toLowerCase() : 'info';
    // Runtime captures console output in activation logs; no outbound logger connection is needed.
    if (levels[level] <= levels.info) console.info(JSON.stringify({ level: 'info', ...details }));
    return { statusCode: 200, body: { success: true, ...details } };
  } catch (error) {
    if (error instanceof EventValidationError) {
      const value = params?.data?.value;
      const shape = { payload: Array.isArray(value) ? 'array' : typeof value,
        id: typeof value?.id, updated_at: typeof value?.updated_at };
      console.error(JSON.stringify({ level: 'error', operation: 'validate_customer_event', code: error.code, shape }));
      return { statusCode: 400, body: { success: false, error: 'invalid_event', code: error.code } };
    }
    // Do not log the original payload or return internal details to event senders.
    try {
      console.error('customer_event_handler_failed', error instanceof Error ? error.stack : 'unknown error');
    } catch (_) { /* preserve the response even if logging itself fails */ }
    return { statusCode: 500, body: { success: false, error: 'internal_error' } };
  }
}
