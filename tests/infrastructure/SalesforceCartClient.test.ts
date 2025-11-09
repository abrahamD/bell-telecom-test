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
    it('should create a new cart', () => {
      const cart = client.createCart('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
      expect(cart.createdAt).toBeInstanceOf(Date);
      expect(cart.lastAccessedAt).toBeInstanceOf(Date);
    });

    it('should store cart in internal storage', () => {
      client.createCart('cart_123');
      expect(client.getCartById('cart_123')).toBeDefined();
    });
  });

  describe('addItemToCart', () => {
    it('should add item to cart', () => {
      client.createCart('cart_123');

      const cart = client.addItemToCart('cart_123', {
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

    it('should increase quantity if item already exists', () => {
      client.createCart('cart_123');

      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(3);
    });

    it('should throw CartNotFoundError for non-existent cart', () => {
      expect(() => {
        client.addItemToCart('cart_999', {
          itemId: 'item_456',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });
      }).toThrow(CartNotFoundError);
    });

    it('should throw ContextExpiredError if context has expired', () => {
      client.createCart('cart_123');

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      expect(() => {
        client.addItemToCart('cart_123', {
          itemId: 'item_456',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });
      }).toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('getCartById', () => {
    it('should retrieve cart by ID', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = client.getCartById('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(1);
    });

    it('should throw CartNotFoundError for non-existent cart', () => {
      expect(() => {
        client.getCartById('cart_999');
      }).toThrow(CartNotFoundError);
    });

    it('should throw ContextExpiredError if context has expired', () => {
      client.createCart('cart_123');

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      expect(() => {
        client.getCartById('cart_123');
      }).toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('updateItemQuantity', () => {
    it('should update item quantity', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = client.updateItemQuantity('cart_123', 'item_456', 3);

      expect(cart.items[0].quantity).toBe(3);
      expect(cart.totalAmount).toBe(2999.97);
    });

    it('should throw error for non-existent item', () => {
      client.createCart('cart_123');

      expect(() => {
        client.updateItemQuantity('cart_123', 'item_999', 2);
      }).toThrow('not found');
    });

    it('should throw ContextExpiredError if context has expired', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      expect(() => {
        client.updateItemQuantity('cart_123', 'item_456', 3);
      }).toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('removeItemFromCart', () => {
    it('should remove item from cart', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = client.removeItemFromCart('cart_123', 'item_456');

      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
    });

    it('should throw error for non-existent item', () => {
      client.createCart('cart_123');

      expect(() => {
        client.removeItemFromCart('cart_123', 'item_999');
      }).toThrow('not found');
    });

    it('should throw ContextExpiredError if context has expired', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      expect(() => {
        client.removeItemFromCart('cart_123', 'item_456');
      }).toThrow(ContextExpiredError);

      jest.useRealTimers();
    });
  });

  describe('deleteCart', () => {
    it('should delete cart from storage', () => {
      client.createCart('cart_123');
      client.deleteCart('cart_123');

      expect(() => client.getCartById('cart_123')).toThrow(CartNotFoundError);
    });

    it('should throw CartNotFoundError for non-existent cart', () => {
      expect(() => {
        client.deleteCart('cart_999');
      }).toThrow(CartNotFoundError);
    });
  });

  describe('refreshContext', () => {
    it('should refresh expired context and return cart data', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      const cart = client.refreshContext('cart_123');

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(1);

      // Should be able to access cart again after refresh
      expect(() => {
        client.getCartById('cart_123');
      }).not.toThrow();

      jest.useRealTimers();
    });

    it('should throw CartNotFoundError for non-existent cart', () => {
      expect(() => {
        client.refreshContext('cart_999');
      }).toThrow(CartNotFoundError);
    });
  });

  describe('context expiry behavior', () => {
    it('should extend context on each operation', async () => {
      const shortClient = new SalesforceCartClient({
        contextExpiryMinutes: 0.01, // 0.6 seconds
      });

      shortClient.createCart('cart_123');

      // Wait half the expiry time
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Access cart (should extend context)
      shortClient.getCartById('cart_123');

      // Wait another half expiry time (total less than new expiry)
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Should still be accessible
      expect(() => {
        shortClient.getCartById('cart_123');
      }).not.toThrow();
    });

    it('should persist cart data after context expiry', () => {
      client.createCart('cart_123');
      client.addItemToCart('cart_123', {
        itemId: 'item_456',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      jest.useFakeTimers().setSystemTime(Date.now() + 1000);

      // Can refresh and access data
      const cart = client.refreshContext('cart_123');
      expect(cart.items).toHaveLength(1);

      jest.useRealTimers();
    });
  });
});
