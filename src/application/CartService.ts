import { Cart } from '../domain/Cart.js';
import { CartItem, ProductType } from '../domain/CartItem.js';
import {
  ContextExpiredError,
  CartNotFoundError,
  InvalidItemError,
  ItemNotFoundError,
} from '../domain/errors.js';
import { SalesforceCartClient } from '../infrastructure/SalesforceCartClient.js';
import { InMemoryCartStore } from '../infrastructure/InMemoryCartStore.js';
import { randomBytes } from 'crypto';

export interface AddItemRequest {
  productName: string;
  productType: ProductType;
  price: number;
  quantity: number;
}

/**
 * Application service that orchestrates cart operations
 * Handles Salesforce context expiry and refresh logic
 * Coordinates between domain and infrastructure
 */
export class CartService {
  constructor(
    private readonly salesforceClient: SalesforceCartClient,
    private readonly cartStore: InMemoryCartStore
  ) {}

  /**
   * Creates a new cart
   */
  async createCart(): Promise<Cart> {
    const cartId = this.generateCartId();

    // Create cart in Salesforce
    const cart = this.salesforceClient.createCart(cartId);

    // Save metadata
    this.cartStore.save({
      cartId,
      salesforceCartId: cartId,
      lastAccessedAt: new Date(),
    });

    return cart;
  }

  /**
   * Adds an item to the cart
   * Handles context expiry by refreshing if needed
   */
  async addItem(cartId: string, request: AddItemRequest): Promise<Cart> {
    this.validateAddItemRequest(request);

    const metadata = this.cartStore.get(cartId);
    if (!metadata) {
      throw new CartNotFoundError(cartId);
    }

    const itemId = this.generateItemId();
    const cartItem = new CartItem({
      itemId,
      productName: request.productName,
      productType: request.productType,
      price: request.price,
      quantity: request.quantity,
    });

    try {
      const cart = this.salesforceClient.addItemToCart(cartId, cartItem.toJSON());
      this.cartStore.updateLastAccessed(cartId);
      return cart;
    } catch (error) {
      if (error instanceof ContextExpiredError) {
        // Refresh context and retry
        return this.handleContextExpiryAndRetry(
          cartId,
          () => this.salesforceClient.addItemToCart(cartId, cartItem.toJSON())
        );
      }
      throw error;
    }
  }

  /**
   * Gets a cart by ID
   * Handles context expiry by refreshing if needed
   */
  async getCart(cartId: string): Promise<Cart> {
    const metadata = this.cartStore.get(cartId);
    if (!metadata) {
      throw new CartNotFoundError(cartId);
    }

    try {
      const cart = this.salesforceClient.getCartById(cartId);
      this.cartStore.updateLastAccessed(cartId);
      return cart;
    } catch (error) {
      if (error instanceof ContextExpiredError) {
        // Refresh context and retry
        return this.handleContextExpiryAndRetry(
          cartId,
          () => this.salesforceClient.getCartById(cartId)
        );
      }
      throw error;
    }
  }

  /**
   * Updates an item's quantity in the cart
   * Handles context expiry by refreshing if needed
   */
  async updateItemQuantity(
    cartId: string,
    itemId: string,
    quantity: number
  ): Promise<Cart> {
    if (quantity < 1) {
      throw new InvalidItemError('Quantity must be at least 1');
    }
    if (!Number.isInteger(quantity)) {
      throw new InvalidItemError('Quantity must be an integer');
    }

    const metadata = this.cartStore.get(cartId);
    if (!metadata) {
      throw new CartNotFoundError(cartId);
    }

    try {
      const cart = this.salesforceClient.updateItemQuantity(
        cartId,
        itemId,
        quantity
      );
      this.cartStore.updateLastAccessed(cartId);
      return cart;
    } catch (error) {
      if (error instanceof ContextExpiredError) {
        // Refresh context and retry
        return this.handleContextExpiryAndRetry(
          cartId,
          () =>
            this.salesforceClient.updateItemQuantity(cartId, itemId, quantity)
        );
      }
      if (error instanceof Error && error.message.includes('not found')) {
        throw new ItemNotFoundError(itemId);
      }
      throw error;
    }
  }

  /**
   * Removes an item from the cart
   * Handles context expiry by refreshing if needed
   */
  async removeItem(cartId: string, itemId: string): Promise<Cart> {
    const metadata = this.cartStore.get(cartId);
    if (!metadata) {
      throw new CartNotFoundError(cartId);
    }

    try {
      const cart = this.salesforceClient.removeItemFromCart(cartId, itemId);
      this.cartStore.updateLastAccessed(cartId);
      return cart;
    } catch (error) {
      if (error instanceof ContextExpiredError) {
        // Refresh context and retry
        return this.handleContextExpiryAndRetry(
          cartId,
          () => this.salesforceClient.removeItemFromCart(cartId, itemId)
        );
      }
      if (error instanceof Error && error.message.includes('not found')) {
        throw new ItemNotFoundError(itemId);
      }
      throw error;
    }
  }

  /**
   * Clears (deletes) a cart
   */
  async clearCart(cartId: string): Promise<void> {
    const metadata = this.cartStore.get(cartId);
    if (!metadata) {
      throw new CartNotFoundError(cartId);
    }

    try {
      this.salesforceClient.deleteCart(cartId);
      this.cartStore.delete(cartId);
    } catch (error) {
      if (error instanceof CartNotFoundError) {
        // If cart doesn't exist in Salesforce, still remove from our store
        this.cartStore.delete(cartId);
      } else {
        throw error;
      }
    }
  }

  /**
   * Handles context expiry by refreshing the Salesforce context and retrying the operation
   */
  private async handleContextExpiryAndRetry<T>(
    cartId: string,
    operation: () => T
  ): Promise<T> {
    try {
      // Refresh the Salesforce context
      this.salesforceClient.refreshContext(cartId);
      this.cartStore.updateLastAccessed(cartId);

      // Retry the operation
      return operation();
    } catch (error) {
      if (error instanceof CartNotFoundError) {
        // Cart was deleted from Salesforce storage
        this.cartStore.delete(cartId);
      }
      throw error;
    }
  }

  /**
   * Validates add item request
   */
  private validateAddItemRequest(request: AddItemRequest): void {
    if (!request.productName || request.productName.trim() === '') {
      throw new InvalidItemError('Product name is required');
    }
    if (!request.productType) {
      throw new InvalidItemError('Product type is required');
    }
    if (request.price < 0) {
      throw new InvalidItemError('Price cannot be negative');
    }
    if (request.quantity < 1) {
      throw new InvalidItemError('Quantity must be at least 1');
    }
    if (!Number.isInteger(request.quantity)) {
      throw new InvalidItemError('Quantity must be an integer');
    }
  }

  /**
   * Generates a unique cart ID
   */
  private generateCartId(): string {
    return `cart_${randomBytes(8).toString('hex')}`;
  }

  /**
   * Generates a unique item ID
   */
  private generateItemId(): string {
    return `item_${randomBytes(8).toString('hex')}`;
  }
}
