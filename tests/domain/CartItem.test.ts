import { CartItem } from '../../src/domain/CartItem.js';

describe('CartItem', () => {
  describe('constructor', () => {
    it('should create a valid cart item', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      expect(item.itemId).toBe('item_123');
      expect(item.productName).toBe('iPhone 15 Pro');
      expect(item.productType).toBe('DEVICE');
      expect(item.price).toBe(999.99);
      expect(item.quantity).toBe(1);
    });

    it('should throw error for empty item ID', () => {
      expect(() => {
        new CartItem({
          itemId: '',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });
      }).toThrow('Item ID cannot be empty');
    });

    it('should throw error for empty product name', () => {
      expect(() => {
        new CartItem({
          itemId: 'item_123',
          productName: '',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });
      }).toThrow('Product name cannot be empty');
    });

    it('should throw error for negative price', () => {
      expect(() => {
        new CartItem({
          itemId: 'item_123',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: -10,
          quantity: 1,
        });
      }).toThrow('Price cannot be negative');
    });

    it('should throw error for zero quantity', () => {
      expect(() => {
        new CartItem({
          itemId: 'item_123',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 0,
        });
      }).toThrow('Quantity must be at least 1');
    });

    it('should throw error for non-integer quantity', () => {
      expect(() => {
        new CartItem({
          itemId: 'item_123',
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1.5,
        });
      }).toThrow('Quantity must be an integer');
    });
  });

  describe('subtotal', () => {
    it('should calculate subtotal correctly', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
      });

      expect(item.subtotal).toBe(1999.98);
    });

    it('should round subtotal to 2 decimal places', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 10.33,
        quantity: 3,
      });

      expect(item.subtotal).toBe(30.99);
    });
  });

  describe('updateQuantity', () => {
    it('should create new item with updated quantity', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      const updatedItem = item.updateQuantity(3);

      expect(updatedItem.quantity).toBe(3);
      expect(updatedItem.subtotal).toBe(2999.97);
      expect(item.quantity).toBe(1); // Original unchanged
    });

    it('should throw error for invalid quantity', () => {
      const item = new CartItem({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 1,
      });

      expect(() => item.updateQuantity(0)).toThrow('Quantity must be at least 1');
      expect(() => item.updateQuantity(1.5)).toThrow('Quantity must be an integer');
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

      const json = item.toJSON();

      expect(json).toEqual({
        itemId: 'item_123',
        productName: 'iPhone 15 Pro',
        productType: 'DEVICE',
        price: 999.99,
        quantity: 2,
        subtotal: 1999.98,
      });
    });
  });
});
