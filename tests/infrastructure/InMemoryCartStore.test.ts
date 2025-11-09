import { InMemoryCartStore } from '../../src/infrastructure/InMemoryCartStore.js';

describe('InMemoryCartStore', () => {
  let store: InMemoryCartStore;

  beforeEach(() => {
    store = new InMemoryCartStore();
  });

  describe('save and get', () => {
    it('should save and retrieve cart metadata', () => {
      const metadata = {
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: new Date('2025-11-07T10:00:00Z'),
      };

      store.save(metadata);
      const retrieved = store.get('cart_123');

      expect(retrieved).toBeDefined();
      expect(retrieved?.cartId).toBe('cart_123');
      expect(retrieved?.salesforceCartId).toBe('sf_cart_456');
      expect(retrieved?.lastAccessedAt).toEqual(
        new Date('2025-11-07T10:00:00Z')
      );
    });

    it('should return undefined for non-existent cart', () => {
      const result = store.get('cart_999');
      expect(result).toBeUndefined();
    });
  });

  describe('has', () => {
    it('should return true if cart exists', () => {
      store.save({
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: new Date(),
      });

      expect(store.has('cart_123')).toBe(true);
    });

    it('should return false if cart does not exist', () => {
      expect(store.has('cart_999')).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete cart metadata', () => {
      store.save({
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: new Date(),
      });

      const deleted = store.delete('cart_123');

      expect(deleted).toBe(true);
      expect(store.has('cart_123')).toBe(false);
    });

    it('should return false for non-existent cart', () => {
      const deleted = store.delete('cart_999');
      expect(deleted).toBe(false);
    });
  });

  describe('updateLastAccessed', () => {
    it('should update last accessed timestamp', async () => {
      const originalTime = new Date('2025-11-07T10:00:00Z');
      store.save({
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: originalTime,
      });

      // Wait a bit
      await new Promise((resolve) => setTimeout(resolve, 10));

      store.updateLastAccessed('cart_123');

      const metadata = store.get('cart_123');
      expect(metadata?.lastAccessedAt.getTime()).toBeGreaterThan(
        originalTime.getTime()
      );
    });

    it('should do nothing for non-existent cart', () => {
      expect(() => {
        store.updateLastAccessed('cart_999');
      }).not.toThrow();
    });
  });

  describe('clear', () => {
    it('should clear all cart metadata', () => {
      store.save({
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: new Date(),
      });
      store.save({
        cartId: 'cart_789',
        salesforceCartId: 'sf_cart_101',
        lastAccessedAt: new Date(),
      });

      store.clear();

      expect(store.has('cart_123')).toBe(false);
      expect(store.has('cart_789')).toBe(false);
      expect(store.getAllCartIds()).toHaveLength(0);
    });
  });

  describe('getAllCartIds', () => {
    it('should return all cart IDs', () => {
      store.save({
        cartId: 'cart_123',
        salesforceCartId: 'sf_cart_456',
        lastAccessedAt: new Date(),
      });
      store.save({
        cartId: 'cart_789',
        salesforceCartId: 'sf_cart_101',
        lastAccessedAt: new Date(),
      });

      const cartIds = store.getAllCartIds();

      expect(cartIds).toHaveLength(2);
      expect(cartIds).toContain('cart_123');
      expect(cartIds).toContain('cart_789');
    });

    it('should return empty array for empty store', () => {
      const cartIds = store.getAllCartIds();
      expect(cartIds).toHaveLength(0);
    });
  });
});
