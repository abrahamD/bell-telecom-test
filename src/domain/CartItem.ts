export type ProductType =
  | 'MOBILE_PLAN'
  | 'DEVICE'
  | 'ADDON'
  | 'ACCESSORY'
  | 'HOME_INTERNET';

export interface CartItemProps {
  itemId: string;
  productName: string;
  productType: ProductType;
  price: number;
  quantity: number;
}

export class CartItem {
  public readonly itemId: string;
  public readonly productName: string;
  public readonly productType: ProductType;
  public readonly price: number;
  private _quantity: number;

  constructor(props: CartItemProps) {
    this.validateProps(props);

    this.itemId = props.itemId;
    this.productName = props.productName;
    this.productType = props.productType;
    this.price = props.price;
    this._quantity = props.quantity;
  }

  private validateProps(props: CartItemProps): void {
    if (!props.itemId || props.itemId.trim() === '') {
      throw new Error('Item ID cannot be empty');
    }
    if (!props.productName || props.productName.trim() === '') {
      throw new Error('Product name cannot be empty');
    }
    if (props.price < 0) {
      throw new Error('Price cannot be negative');
    }
    if (props.quantity < 1) {
      throw new Error('Quantity must be at least 1');
    }
    if (!Number.isInteger(props.quantity)) {
      throw new Error('Quantity must be an integer');
    }
  }

  get quantity(): number {
    return this._quantity;
  }

  get subtotal(): number {
    return Number((this.price * this._quantity).toFixed(2));
  }

  updateQuantity(newQuantity: number): CartItem {
    if (newQuantity < 1) {
      throw new Error('Quantity must be at least 1');
    }
    if (!Number.isInteger(newQuantity)) {
      throw new Error('Quantity must be an integer');
    }

    return new CartItem({
      itemId: this.itemId,
      productName: this.productName,
      productType: this.productType,
      price: this.price,
      quantity: newQuantity,
    });
  }

  toJSON() {
    return {
      itemId: this.itemId,
      productName: this.productName,
      productType: this.productType,
      price: this.price,
      quantity: this._quantity,
      subtotal: this.subtotal,
    };
  }
}
