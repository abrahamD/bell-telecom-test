import { jest } from '@jest/globals';
import { CartService } from '../../src/application/CartService.js';
import { SalesforceCartClient } from '../../src/infrastructure/SalesforceCartClient.js';
import { InMemoryCartStore } from '../../src/infrastructure/InMemoryCartStore.js';
import {
  CartNotFoundError, ContextExpiredError,
  InvalidItemError,
  ItemNotFoundError,
} from '../../src/domain/errors.js';

describe('CartService', () => {
  let cartService: CartService;
  let salesforceClient: SalesforceCartClient;
  let cartStore: InMemoryCartStore;

  beforeEach(() => {
    salesforceClient = new SalesforceCartClient({ contextExpiryMinutes: 15 });
    cartStore = new InMemoryCartStore();
    cartService = new CartService(salesforceClient, cartStore);
  });

  describe('createCart', () => {
    it('should create a new cart', async () => {
      const cart = await cartService.createCart();

      expect(cart.cartId).toMatch(/^cart_/);
      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
      expect(await cartStore.has(cart.cartId)).toBe(true);
    });

    it('should store cart metadata', async () => {
      const cart = await cartService.createCart();
      const metadata = await cartStore.get(cart.cartId);

      expect(metadata).toBeDefined();
      expect(metadata?.cartId).toBe(cart.cartId);
      expect(metadata?.salesforceCartId).toBe(cart.cartId);
    });
  });

  describe('addItem', () => {
    it('should add item to cart', async () => {
      const cart = await cartService.createCart();

      const updatedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      expect(updatedCart.items).toHaveLength(1);
      expect(updatedCart.items[0].productName).toBe('iPhone 15 Pro');
      expect(updatedCart.totalAmount).toBe(999.99);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(
        cartService.addItem('cart_999', {
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
      ).rejects.toThrow(CartNotFoundError);
    });

    it('should validate item data', async () => {
      const cart = await cartService.createCart();

      await expect(
        cartService.addItem(cart.cartId, {
          productName: '',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
      ).rejects.toThrow(InvalidItemError);

      await expect(
        cartService.addItem(cart.cartId, {
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: -10,
          quantity: 1,
        })
      ).rejects.toThrow(InvalidItemError);

      await expect(
        cartService.addItem(cart.cartId, {
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 0,
        })
      ).rejects.toThrow(InvalidItemError);
    });

    it('should handle context expiry by refreshing', async () => {
      const cart = await cartService.createCart();

      // Add initial item
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      // Expire context
      jest.spyOn(salesforceClient, 'addItemToCart').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // Should still work after context refresh
      const updatedCart = await cartService.addItem(cart.cartId, {
        productName: 'Case',
        productType: 'ACCESSORY',
        price: 29.99,
        quantity: 1,
      });

      expect(updatedCart.items).toHaveLength(2);
      expect(updatedCart.totalAmount).toBe(1029.98);
    });
  });

  describe('getCart', () => {
    it('should retrieve cart', async () => {
      const cart = await cartService.createCart();
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const retrievedCart = await cartService.getCart(cart.cartId);

      expect(retrievedCart.cartId).toBe(cart.cartId);
      expect(retrievedCart.items).toHaveLength(1);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(cartService.getCart('cart_999')).rejects.toThrow(
        CartNotFoundError
      );
    });

    it('should handle context expiry by refreshing', async () => {
      const cart = await cartService.createCart();
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      // Expire context
      jest.spyOn(salesforceClient, 'getCartById').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // Should still work after context refresh
      const retrievedCart = await cartService.getCart(cart.cartId);

      expect(retrievedCart.items).toHaveLength(1);
    });

    it('should update last accessed timestamp', async () => {
      const cart = await cartService.createCart();
      const originalMetadata = await cartStore.get(cart.cartId);
      const originalTime = originalMetadata!.lastAccessedAt;

      await new Promise((resolve) => setTimeout(resolve, 10));

      await cartService.getCart(cart.cartId);

      const updatedMetadata = await cartStore.get(cart.cartId);
      expect(updatedMetadata!.lastAccessedAt.getTime()).toBeGreaterThan(
        originalTime.getTime()
      );
    });
  });

  describe('updateItemQuantity', () => {
    it('should update item quantity', async () => {
      const cart = await cartService.createCart();
      const addedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const itemId = addedCart.items[0].itemId;

      const updatedCart = await cartService.updateItemQuantity(
        cart.cartId,
        itemId,
        3
      );

      expect(updatedCart.items[0].quantity).toBe(3);
      expect(updatedCart.totalAmount).toBe(2999.97);
    });

    it('should throw ItemNotFoundError for non-existent item', async () => {
      const cart = await cartService.createCart();

      await expect(
        cartService.updateItemQuantity(cart.cartId, 'item_999', 2)
      ).rejects.toThrow(ItemNotFoundError);
    });

    it('should validate quantity', async () => {
      const cart = await cartService.createCart();
      const addedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const itemId = addedCart.items[0].itemId;

      await expect(
        cartService.updateItemQuantity(cart.cartId, itemId, 0)
      ).rejects.toThrow(InvalidItemError);

      await expect(
        cartService.updateItemQuantity(cart.cartId, itemId, 1.5)
      ).rejects.toThrow(InvalidItemError);
    });

    it('should handle context expiry by refreshing', async () => {
      const cart = await cartService.createCart();
      const addedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const itemId = addedCart.items[0].itemId;

      // Expire context
      jest.spyOn(salesforceClient, 'updateItemQuantity').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // Should still work after context refresh
      const updatedCart = await cartService.updateItemQuantity(
        cart.cartId,
        itemId,
        3
      );

      expect(updatedCart.items[0].quantity).toBe(3);
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      const cart = await cartService.createCart();
      const addedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const itemId = addedCart.items[0].itemId;

      const updatedCart = await cartService.removeItem(cart.cartId, itemId);

      expect(updatedCart.items).toHaveLength(0);
      expect(updatedCart.totalAmount).toBe(0);
    });

    it('should throw ItemNotFoundError for non-existent item', async () => {
      const cart = await cartService.createCart();

      await expect(
        cartService.removeItem(cart.cartId, 'item_999')
      ).rejects.toThrow(ItemNotFoundError);
    });

    it('should handle context expiry by refreshing', async () => {
      const cart = await cartService.createCart();
      const addedCart = await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const itemId = addedCart.items[0].itemId;

      // Expire context
      jest.spyOn(salesforceClient, 'removeItemFromCart').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // Should still work after context refresh
      const updatedCart = await cartService.removeItem(cart.cartId, itemId);

      expect(updatedCart.items).toHaveLength(0);
    });
  });

  describe('clearCart', () => {
    it('should delete cart', async () => {
      const cart = await cartService.createCart();
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      await cartService.clearCart(cart.cartId);

      expect(await cartStore.has(cart.cartId)).toBe(false);
    });

    it('should throw CartNotFoundError for non-existent cart', async () => {
      await expect(cartService.clearCart('cart_999')).rejects.toThrow(
        CartNotFoundError
      );
    });

    it('should handle case where cart is only in store', async () => {
      const cart = await cartService.createCart();

      // Manually delete from Salesforce but keep in store
      await salesforceClient.deleteCart(cart.cartId);

      // Should not throw, should just clean up store
      await expect(cartService.clearCart(cart.cartId)).resolves.not.toThrow();
      expect(await cartStore.has(cart.cartId)).toBe(false);
    });
  });

  describe('context expiry scenarios', () => {
    it('should handle multiple context expiries in sequence', async () => {
      const cart = await cartService.createCart();

      // Add item
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      // Expire and access
      jest.spyOn(salesforceClient, 'getCartById').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });
      const cart1 = await cartService.getCart(cart.cartId);
      expect(cart1.items).toHaveLength(1);

      // Expire and update
      jest.spyOn(salesforceClient, 'updateItemQuantity').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });
      const itemId = cart1.items[0].itemId;
      const cart2 = await cartService.updateItemQuantity(cart.cartId, itemId, 2);
      expect(cart2.items[0].quantity).toBe(2);

      // Expire and add another item
      jest.spyOn(salesforceClient, 'addItemToCart').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });
      const cart3 = await cartService.addItem(cart.cartId, {
        productName: 'Case',
        productType: 'ACCESSORY',
        price: 29.99,
        quantity: 1,
      });
      expect(cart3.items).toHaveLength(2);
    });

    it('should preserve cart data across context expiry', async () => {
      const cart = await cartService.createCart();

      // Add multiple items
      await cartService.addItem(cart.cartId, {
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      await cartService.addItem(cart.cartId, {
        productName: '5G Plan',
        productType: 'MOBILE_PLAN',
        price: 75.0,
        quantity: 1,
      });

      await cartService.addItem(cart.cartId, {
        productName: 'Screen Protector',
        productType: 'ACCESSORY',
        price: 19.99,
        quantity: 2,
      });

      const beforeExpiry = await cartService.getCart(cart.cartId);
      expect(beforeExpiry.items).toHaveLength(3);
      // 999.99 + 75.00 + (19.99 * 2) = 999.99 + 75.00 + 39.98 = 1114.97
      expect(beforeExpiry.totalAmount).toBe(1114.97);

      // Expire context
      jest.spyOn(salesforceClient, 'getCartById').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // All data should be preserved after refresh
      const afterExpiry = await cartService.getCart(cart.cartId);
      expect(afterExpiry.items).toHaveLength(3);
      expect(afterExpiry.totalAmount).toBe(1114.97);
      expect(afterExpiry.items[0].productName).toBe('iPhone 15 Pro');
      expect(afterExpiry.items[1].productName).toBe('5G Plan');
      expect(afterExpiry.items[2].productName).toBe('Screen Protector');
    });
  });
});
