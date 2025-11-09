import { Cart } from '../domain/Cart.js';
import { CartItem, CartItemProps } from '../domain/CartItem.js';
import { ContextExpiredError, CartNotFoundError } from '../domain/errors.js';

interface SalesforceCartData {
  cartId: string;
  items: CartItemProps[];
  createdAt: Date;
  lastAccessedAt: Date;
  contextExpiresAt: Date;
}

export interface SalesforceCartClientConfig {
  contextExpiryMinutes?: number;
}

/**
 * Test double simulating Salesforce cart API with context expiry behavior.
 * Simulates session/context expiry after a configured period of inactivity (default: 15 minutes).
 * Cart data persists in simulated Salesforce storage even after context expiry.
 */
export class SalesforceCartClient {
  private readonly storage: Map<string, SalesforceCartData>;
  private readonly contextExpiryMinutes: number;

  constructor(config: SalesforceCartClientConfig = {}) {
    this.storage = new Map();
    // Default to 15 minutes of inactivity before context expires
    this.contextExpiryMinutes = (config.contextExpiryMinutes || 15) * 60 * 1000;
  }

  /**
   * Creates a new cart in Salesforce with an active context
   */
  createCart(cartId: string): Cart {
    const now = new Date();
    const cartData: SalesforceCartData = {
      cartId,
      items: [],
      createdAt: now,
      lastAccessedAt: now,
      contextExpiresAt: new Date(now.getTime() + this.contextExpiryMinutes),
    };

    this.storage.set(cartId, cartData);

    return new Cart({
      cartId,
      items: [],
      createdAt: cartData.createdAt,
      lastAccessedAt: cartData.lastAccessedAt,
    });
  }

  /**
   * Adds an item to the cart
   * @throws {ContextExpiredError} if the cart's context has expired
   * @throws {CartNotFoundError} if the cart doesn't exist
   */
  addItemToCart(cartId: string, item: CartItemProps): Cart {
    const cartData = this.storage.get(cartId);

    if (!cartData) {
      throw new CartNotFoundError(cartId);
    }

    this.checkContextExpiry(cartData);

    // Add or update item
    const existingItemIndex = cartData.items.findIndex(
      (i) => i.itemId === item.itemId
    );

    if (existingItemIndex >= 0) {
      // Update quantity if item exists
      cartData.items[existingItemIndex].quantity += item.quantity;
    } else {
      // Add new item
      cartData.items.push(item);
    }

    // Update access time and extend context
    const now = new Date();
    cartData.lastAccessedAt = now;
    cartData.contextExpiresAt = new Date(now.getTime() + this.contextExpiryMinutes);

    return this.cartDataToCart(cartData);
  }

  /**
   * Gets a cart by ID
   * @throws {ContextExpiredError} if the cart's context has expired
   * @throws {CartNotFoundError} if the cart doesn't exist
   */
  getCartById(cartId: string): Cart {
    const cartData = this.storage.get(cartId);

    if (!cartData) {
      throw new CartNotFoundError(cartId);
    }

    this.checkContextExpiry(cartData);

    // Update access time and extend context
    const now = new Date();
    cartData.lastAccessedAt = now;
    cartData.contextExpiresAt = new Date(now.getTime() + this.contextExpiryMinutes);

    return this.cartDataToCart(cartData);
  }

  /**
   * Updates an item's quantity in the cart
   * @throws {ContextExpiredError} if the cart's context has expired
   * @throws {CartNotFoundError} if the cart doesn't exist
   */
  updateItemQuantity(
    cartId: string,
    itemId: string,
    quantity: number
  ): Cart {
    const cartData = this.storage.get(cartId);

    if (!cartData) {
      throw new CartNotFoundError(cartId);
    }

    this.checkContextExpiry(cartData);

    const itemIndex = cartData.items.findIndex((i) => i.itemId === itemId);

    if (itemIndex < 0) {
      throw new Error(`Item with ID ${itemId} not found in cart`);
    }

    cartData.items[itemIndex].quantity = quantity;

    // Update access time and extend context
    const now = new Date();
    cartData.lastAccessedAt = now;
    cartData.contextExpiresAt = new Date(now.getTime() + this.contextExpiryMinutes);

    return this.cartDataToCart(cartData);
  }

  /**
   * Removes an item from the cart
   * @throws {ContextExpiredError} if the cart's context has expired
   * @throws {CartNotFoundError} if the cart doesn't exist
   */
  removeItemFromCart(cartId: string, itemId: string): Cart {
    const cartData = this.storage.get(cartId);

    if (!cartData) {
      throw new CartNotFoundError(cartId);
    }

    this.checkContextExpiry(cartData);

    const itemIndex = cartData.items.findIndex((i) => i.itemId === itemId);

    if (itemIndex < 0) {
      throw new Error(`Item with ID ${itemId} not found in cart`);
    }

    cartData.items.splice(itemIndex, 1);

    // Update access time and extend context
    const now = new Date();
    cartData.lastAccessedAt = now;
    cartData.contextExpiresAt = new Date(now.getTime() + this.contextExpiryMinutes);

    return this.cartDataToCart(cartData);
  }

  /**
   * Deletes a cart from Salesforce storage
   * @throws {CartNotFoundError} if the cart doesn't exist
   */
  deleteCart(cartId: string): void {
    if (!this.storage.has(cartId)) {
      throw new CartNotFoundError(cartId);
    }

    this.storage.delete(cartId);
  }

  /**
   * Refreshes the context for an expired cart
   * Re-establishes the session and returns the persisted cart data
   * @throws {CartNotFoundError} if the cart doesn't exist in storage
   */
  refreshContext(cartId: string): Cart {
    const cartData = this.storage.get(cartId);

    if (!cartData) {
      throw new CartNotFoundError(cartId);
    }

    // Re-establish context with new expiry time
    const now = new Date();
    cartData.lastAccessedAt = now;
    cartData.contextExpiresAt = new Date(now.getTime() + this.contextExpiryMinutes);

    return this.cartDataToCart(cartData);
  }

  /**
   * Checks if a cart's context has expired
   * @throws {ContextExpiredError} if the context has expired
   */
  private checkContextExpiry(cartData: SalesforceCartData): void {
    const now = new Date();
    if (now >= cartData.contextExpiresAt) {
      throw new ContextExpiredError(
        `Context for cart ${cartData.cartId} has expired`
      );
    }
  }

  /**
   * Converts internal storage format to Cart domain model
   */
  private cartDataToCart(cartData: SalesforceCartData): Cart {
    const cartItems = cartData.items.map((itemProps) => new CartItem(itemProps));

    return new Cart({
      cartId: cartData.cartId,
      items: cartItems,
      createdAt: cartData.createdAt,
      lastAccessedAt: cartData.lastAccessedAt,
    });
  }

  /**
   * Helper method for testing: manually expire a cart's context
   */
  _expireContext(cartId: string): void {
    const cartData = this.storage.get(cartId);
    if (cartData) {
      cartData.contextExpiresAt = new Date(Date.now() - 1000);
    }
  }

  /**
   * Helper method for testing: check if cart exists in storage
   */
  _hasCart(cartId: string): boolean {
    return this.storage.has(cartId);
  }
}
