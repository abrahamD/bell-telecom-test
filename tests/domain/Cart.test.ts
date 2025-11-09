import { Cart } from '../../src/domain/Cart.js';
import { CartItem } from '../../src/domain/CartItem.js';

describe('Cart', () => {
  describe('constructor', () => {
    it('should create an empty cart', () => {
      const cart = new Cart({ cartId: 'cart_123' });

      expect(cart.cartId).toBe('cart_123');
      expect(cart.items).toHaveLength(0);
      expect(cart.totalAmount).toBe(0);
      expect(cart.createdAt).toBeInstanceOf(Date);
      expect(cart.lastAccessedAt).toBeInstanceOf(Date);
    });

    it('should create cart with items', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = new Cart({
        cartId: 'cart_123',
        items: [item],
      });

      expect(cart.items).toHaveLength(1);
      expect(cart.items[0]).toBe(item);
    });

    it('should throw error for empty cart ID', () => {
      expect(() => {
        new Cart({ cartId: '' });
      }).toThrow('Cart ID cannot be empty');
    });
  });

  describe('addItem', () => {
    it('should add new item to cart', () => {
      const cart = new Cart({ cartId: 'cart_123' });
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const updatedCart = cart.addItem(item);

      expect(updatedCart.items).toHaveLength(1);
      expect(updatedCart.items[0].itemId).toBe('item_123');
      expect(cart.items).toHaveLength(0); // Original unchanged
    });

    it('should increase quantity if item already exists', () => {
      const item1 = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = new Cart({ cartId: 'cart_123', items: [item1] });

      const item2 = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      const updatedCart = cart.addItem(item2);

      expect(updatedCart.items).toHaveLength(1);
      expect(updatedCart.items[0].quantity).toBe(3);
    });

    it('should update lastAccessedAt when adding item', () => {
      const cart = new Cart({ cartId: 'cart_123' });
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const before = new Date();
      const updatedCart = cart.addItem(item);

      expect(updatedCart.lastAccessedAt.getTime()).toBeGreaterThanOrEqual(
        before.getTime()
      );
    });
  });

  describe('updateItemQuantity', () => {
    it('should update item quantity', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = new Cart({ cartId: 'cart_123', items: [item] });
      const updatedCart = cart.updateItemQuantity('item_123', 3);

      expect(updatedCart.items[0].quantity).toBe(3);
      expect(updatedCart.items[0].subtotal).toBe(2999.97);
    });

    it('should throw error for non-existent item', () => {
      const cart = new Cart({ cartId: 'cart_123' });

      expect(() => {
        cart.updateItemQuantity('item_999', 2);
      }).toThrow('Item with ID item_999 not found in cart');
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = new Cart({ cartId: 'cart_123', items: [item] });
      const updatedCart = cart.removeItem('item_123');

      expect(updatedCart.items).toHaveLength(0);
      expect(cart.items).toHaveLength(1); // Original unchanged
    });

    it('should throw error for non-existent item', () => {
      const cart = new Cart({ cartId: 'cart_123' });

      expect(() => {
        cart.removeItem('item_999');
      }).toThrow('Item with ID item_999 not found in cart');
    });
  });

  describe('totalAmount', () => {
    it('should calculate total amount correctly', () => {
      const item1 = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      const item2 = new CartItem({
        itemId: 'item_456',
        productName: 'Case',
        productType: 'ACCESSORY',
        price: 29.99,
        quantity: 1,
      });

      const cart = new Cart({ cartId: 'cart_123', items: [item1, item2] });

      expect(cart.totalAmount).toBe(2029.97);
    });

    it('should return 0 for empty cart', () => {
      const cart = new Cart({ cartId: 'cart_123' });
      expect(cart.totalAmount).toBe(0);
    });
  });

  describe('hasItem', () => {
    it('should return true if item exists', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const cart = new Cart({ cartId: 'cart_123', items: [item] });

      expect(cart.hasItem('item_123')).toBe(true);
    });

    it('should return false if item does not exist', () => {
      const cart = new Cart({ cartId: 'cart_123' });

      expect(cart.hasItem('item_999')).toBe(false);
    });
  });

  describe('toJSON', () => {
    it('should serialize to JSON correctly', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      const createdAt = new Date('2025-11-07T10:00:00Z');
      const lastAccessedAt = new Date('2025-11-07T10:05:00Z');

      const cart = new Cart({
        cartId: 'cart_123',
        items: [item],
        createdAt,
        lastAccessedAt,
      });

      const json = cart.toJSON();

      expect(json.cartId).toBe('cart_123');
      expect(json.items).toHaveLength(1);
      expect(json.totalAmount).toBe(1999.98);
      expect(json.createdAt).toBe('2025-11-07T10:00:00.000Z');
      expect(json.lastAccessedAt).toBe('2025-11-07T10:05:00.000Z');
    });
  });
});
