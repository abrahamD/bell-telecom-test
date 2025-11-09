import { jest } from '@jest/globals';
import { SalesforceCartClient } from '../../src/infrastructure/SalesforceCartClient.js';
import { ContextExpiredError, CartNotFoundError } from '../../src/domain/errors.js';

describe('SalesforceCartClient', () => {
  let client: SalesforceCartClient;

  beforeEach(() => {
    // Use very short expiry time for testing (1 second)
    client = new SalesforceCartClient({ contextExpiryMinutes: 1 / 60 });
  });

  describe('createCart', () => {
    it('should create a new cart', async () => {
      const cart = await client.createCart('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
      expect(cart.createdAt).toBeInstanceOf(Date);
      expect(cart.lastAccessedAt).toBeInstanceOf(Date);
    });

    it('should store cart in internal storage', async () => {
      await client.createCart('cart_123');
      expect(await client.getCartById('cart_123')).toBeDefined();
    });
  });

  describe('addItemToCart', () => {
    it('should add item to cart', async () => {
      await client.createCart('cart_123');

      const cart = await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].productName).toBe('iPhone 15 Pro');
      expect(cart.totalAmount).toBe(999.99);
    });

    it('should increase quantity if item already exists', async () => {
      await client.createCart('cart_123');

      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(3);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(
        client.addItemToCart('cart_999', {
          itemId: 'item_456',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
      ).rejects.toThrow(CartNotFoundError);
    });

    it('should throw ContextExpiredError if context has expired', async () => {
      await client.createCart('cart_123');

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      await expect(
        client.addItemToCart('cart_123', {
          itemId: 'item_456',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
      ).rejects.toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('getCartById', () => {
    it('should retrieve cart by ID', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = await client.getCartById('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(1);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(
        client.getCartById('cart_999')
      ).rejects.toThrow(CartNotFoundError);
    });

    it('should throw ContextExpiredError if context has expired', async () => {
      await client.createCart('cart_123');

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      await expect(
        client.getCartById('cart_123')
      ).rejects.toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('updateItemQuantity', () => {
    it('should update item quantity', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = await client.updateItemQuantity('cart_123', 'item_456', 3);

      expect(cart.items[0].quantity).toBe(3);
      expect(cart.totalAmount).toBe(2999.97);
    });

    it('should throw error for non-existent item', async () => {
      await client.createCart('cart_123');

      await expect(
        client.updateItemQuantity('cart_123', 'item_999', 2)
      ).rejects.toThrow('not found');
    });

    it('should throw ContextExpiredError if context has expired', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      await expect(
        client.updateItemQuantity('cart_123', 'item_456', 3)
      ).rejects.toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('removeItemFromCart', () => {
    it('should remove item from cart', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = await client.removeItemFromCart('cart_123', 'item_456');

      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
    });

    it('should throw error for non-existent item', async () => {
      await client.createCart('cart_123');

      await expect(
        client.removeItemFromCart('cart_123', 'item_999')
      ).rejects.toThrow('not found');
    });

    it('should throw ContextExpiredError if context has expired', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      await expect(
        client.removeItemFromCart('cart_123', 'item_456')
      ).rejects.toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('deleteCart', () => {
    it('should delete cart from storage', async () => {
      await client.createCart('cart_123');
      await client.deleteCart('cart_123');

      await expect(client.getCartById('cart_123')).rejects.toThrow(CartNotFoundError);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(
        client.deleteCart('cart_999')
      ).rejects.toThrow(CartNotFoundError);
    });
  });

  describe('refreshContext', () => {
    it('should refresh expired context and return cart data', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      const cart = await client.refreshContext('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(1);

      // Should be able to access cart again after refresh
      await expect(
        client.getCartById('cart_123')
      ).resolves.not.toThrow();

      jest.useRealTimers();
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(
        client.refreshContext('cart_999')
      ).rejects.toThrow(CartNotFoundError);
    });
  });

  describe('context expiry behavior', () => {
    it('should extend context on each operation', async () => {
      const shortClient = new SalesforceCartClient({
        contextExpiryMinutes: 0.01, // 0.6 seconds
      });

      await shortClient.createCart('cart_123');

      // Wait half the expiry time
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Access cart (should extend context)
      await shortClient.getCartById('cart_123');

      // Wait another half expiry time (total less than new expiry)
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Should still be accessible
      await expect(
        shortClient.getCartById('cart_123')
      ).resolves.not.toThrow();
    });

    it('should persist cart data after context expiry', async () => {
      await client.createCart('cart_123');
      await client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      // Can refresh and access data
      const cart = await client.refreshContext('cart_123');
      expect(cart.items).toHaveLength(1);

      jest.useRealTimers();
    });
  });
});
