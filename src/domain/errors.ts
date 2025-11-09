export class ContextExpiredError extends Error {
  constructor(message: string = 'Salesforce context has expired') {
    super(message);
    this.name = 'ContextExpiredError';
    Object.setPrototypeOf(this, ContextExpiredError.prototype);
  }
}

export class CartNotFoundError extends Error {
  constructor(cartId: string) {
    super(`Cart with ID ${cartId} not found or has expired`);
    this.name = 'CartNotFoundError';
    Object.setPrototypeOf(this, CartNotFoundError.prototype);
  }
}

export class InvalidItemError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidItemError';
    Object.setPrototypeOf(this, InvalidItemError.prototype);
  }
}

export class ItemNotFoundError extends Error {
  constructor(itemId: string) {
    super(`Item with ID ${itemId} not found in cart`);
    this.name = 'ItemNotFoundError';
    Object.setPrototypeOf(this, ItemNotFoundError.prototype);
  }
}
