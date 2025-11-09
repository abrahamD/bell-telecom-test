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
  save(metadata: CartMetadata): void {
    this.store.set(metadata.cartId, {
      ...metadata,
      lastAccessedAt: new Date(metadata.lastAccessedAt),
    });
  }

  /**
   * Gets cart metadata by cartId
   */
  get(cartId: string): CartMetadata | undefined {
    return this.store.get(cartId);
  }

  /**
   * Checks if a cart exists
   */
  has(cartId: string): boolean {
    return this.store.has(cartId);
  }

  /**
   * Deletes cart metadata
   */
  delete(cartId: string): boolean {
    return this.store.delete(cartId);
  }

  /**
   * Updates the last accessed timestamp for a cart
   */
  updateLastAccessed(cartId: string): void {
    const metadata = this.store.get(cartId);
    if (metadata) {
      metadata.lastAccessedAt = new Date();
    }
  }

  /**
   * Clears all cart metadata (useful for testing)
   */
  clear(): void {
    this.store.clear();
  }

  /**
   * Gets all cart IDs (useful for testing)
   */
  getAllCartIds(): string[] {
    return Array.from(this.store.keys());
  }
}
