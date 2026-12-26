import { defineConfig } from '@adobe/aio-commerce-lib-app/config';

export default defineConfig({
  metadata: {
    id: 'proj-a9b4f4bf-90c6-4b84-bacc-745a4c7045e0',
    displayName: 'Customer Event Logger',
    description: 'Log validated Adobe Commerce customer save events.',
    version: '1.0.0',
  },
  eventing: {
    commerce: [{
      provider: {
        label: 'Customer Events',
        description: 'Customer save event logging provider.',
      },
      events: [{
        name: 'observer.customer_save_commit_after',
        label: 'Customer Saved',
        description: 'Log customer saves after the transaction commits.',
        fields: [{ name: 'id' }, { name: 'updated_at' }],
        runtimeActions: ['customer-events/customer-event-handler'],
        env: ['saas'],
      }],
    }],
  },
});
