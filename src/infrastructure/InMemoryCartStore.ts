/**
 * Simple in-memory store for cart metadata
 * Tracks Salesforce cartId mappings and last context access timestamps
 * Does NOT store cart items (those are in SalesforceCartClient's simulated storage)
 */
export interface CartMetadata {
  cartId: string;
  salesforceCartId: string;
  lastAccessedAt: Date;
}

export class InMemoryCartStore {
  private readonly store: Map<string, CartMetadata>;

  constructor() {
    this.store = new Map();
  }

  /**
   * Saves cart metadata
   */
  async save(metadata: CartMetadata): Promise<void> {
    this.store.set(metadata.cartId, {
      ...metadata,
      lastAccessedAt: new Date(metadata.lastAccessedAt),
    });
  }

  /**
   * Gets cart metadata by cartId
   */
  async get(cartId: string): Promise<CartMetadata | undefined> {
    return this.store.get(cartId);
  }

  /**
   * Checks if a cart exists
   */
  async has(cartId: string): Promise<boolean> {
    return this.store.has(cartId);
  }

  /**
   * Deletes cart metadata
   */
  async delete(cartId: string): Promise<boolean> {
    return this.store.delete(cartId);
  }

  /**
   * Updates the last accessed timestamp for a cart
   */
  async updateLastAccessed(cartId: string): Promise<void> {
    const metadata = this.store.get(cartId);
    if (metadata) {
      metadata.lastAccessedAt = new Date();
    }
  }

  /**
   * Clears all cart metadata (useful for testing)
   */
  async clear(): Promise<void> {
    this.store.clear();
  }

  /**
   * Gets all cart IDs (useful for testing)
   */
  async getAllCartIds(): Promise<string[]> {
    return Array.from(this.store.keys());
  }
}
