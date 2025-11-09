import { CartItem } from './CartItem.js';

export interface CartProps {
  cartId: string;
  items?: CartItem[];
  createdAt?: Date;
  lastAccessedAt?: Date;
}

export class Cart {
  public readonly cartId: string;
  private _items: Map<string, CartItem>;
  public readonly createdAt: Date;
  private _lastAccessedAt: Date;

  constructor(props: CartProps) {
    if (!props.cartId || props.cartId.trim() === '') {
      throw new Error('Cart ID cannot be empty');
    }

    this.cartId = props.cartId;
    this._items = new Map();
    this.createdAt = props.createdAt || new Date();
    this._lastAccessedAt = props.lastAccessedAt || new Date();

    if (props.items) {
      props.items.forEach((item) => {
        this._items.set(item.itemId, item);
      });
    }
  }

  get items(): CartItem[] {
    return Array.from(this._items.values());
  }

  get lastAccessedAt(): Date {
    return this._lastAccessedAt;
  }

  get totalAmount(): number {
    const total = this.items.reduce((sum, item) => sum + item.subtotal, 0);
    return Number(total.toFixed(2));
  }

  addItem(item: CartItem): Cart {
    const existingItem = this._items.get(item.itemId);

    if (existingItem) {
      // If item already exists, update quantity
      const updatedItem = existingItem.updateQuantity(
        existingItem.quantity + item.quantity
      );
      const newItems = new Map(this._items);
      newItems.set(item.itemId, updatedItem);

      return new Cart({
        cartId: this.cartId,
        items: Array.from(newItems.values()),
        createdAt: this.createdAt,
        lastAccessedAt: new Date(),
      });
    }

    const newItems = new Map(this._items);
    newItems.set(item.itemId, item);

    return new Cart({
      cartId: this.cartId,
      items: Array.from(newItems.values()),
      createdAt: this.createdAt,
      lastAccessedAt: new Date(),
    });
  }

  updateItemQuantity(itemId: string, quantity: number): Cart {
    const item = this._items.get(itemId);

    if (!item) {
      throw new Error(`Item with ID ${itemId} not found in cart`);
    }

    const updatedItem = item.updateQuantity(quantity);
    const newItems = new Map(this._items);
    newItems.set(itemId, updatedItem);

    return new Cart({
      cartId: this.cartId,
      items: Array.from(newItems.values()),
      createdAt: this.createdAt,
      lastAccessedAt: new Date(),
    });
  }

  removeItem(itemId: string): Cart {
    if (!this._items.has(itemId)) {
      throw new Error(`Item with ID ${itemId} not found in cart`);
    }

    const newItems = new Map(this._items);
    newItems.delete(itemId);

    return new Cart({
      cartId: this.cartId,
      items: Array.from(newItems.values()),
      createdAt: this.createdAt,
      lastAccessedAt: new Date(),
    });
  }

  hasItem(itemId: string): boolean {
    return this._items.has(itemId);
  }

  getItem(itemId: string): CartItem | undefined {
    return this._items.get(itemId);
  }

  updateLastAccessed(): Cart {
    return new Cart({
      cartId: this.cartId,
      items: this.items,
      createdAt: this.createdAt,
      lastAccessedAt: new Date(),
    });
  }

  toJSON() {
    return {
      cartId: this.cartId,
      items: this.items.map((item) => item.toJSON()),
      totalAmount: this.totalAmount,
      createdAt: this.createdAt.toISOString(),
      lastAccessedAt: this._lastAccessedAt.toISOString(),
    };
  }
}
