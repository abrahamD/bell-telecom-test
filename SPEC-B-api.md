# API Endpoint Contracts Specification

Base URL: `http://localhost:3000/api/v1`

## Endpoints

### 1. Create Cart
```
POST /carts
```

**Request Body**: None (or optional customer info)
```json
{}
```

**Response** (201 Created):
```json
{
  "cartId": "cart_abc123",
  "items": [],
  "totalAmount": 0,
  "createdAt": "2025-11-07T10:00:00Z"
}
```

---

### 2. Add Item to Cart
```
POST /carts/:cartId/items
```

**Path Parameters**:
- `cartId`: string

**Request Body**:
```json
{
  "productName": "iPhone 15 Pro",
  "productType": "DEVICE",
  "price": 999.99,
  "quantity": 1
}
```

**Product Types**: MOBILE_PLAN, DEVICE, ADDON, ACCESSORY, HOME_INTERNET

**Response** (200 OK):
```json
{
  "cartId": "cart_abc123",
  "items": [
    {
      "itemId": "item_xyz789",
      "productName": "iPhone 15 Pro",
      "productType": "DEVICE",
      "price": 999.99,
      "quantity": 1,
      "subtotal": 999.99
    }
  ],
  "totalAmount": 999.99,
  "createdAt": "2025-11-07T10:00:00Z",
  "lastAccessedAt": "2025-11-07T10:05:00Z"
}
```

**Error Responses**:
- 404: Cart not found
- 400: Invalid item data

---

### 3. Get Cart
```
GET /carts/:cartId
```

**Path Parameters**:
- `cartId`: string

**Response** (200 OK): Same as cart object above

**Error Responses**:
- 404: Cart not found or expired

---

### 4. Update Item Quantity
```
PATCH /carts/:cartId/items/:itemId
```

**Path Parameters**:
- `cartId`: string
- `itemId`: string

**Request Body**:
```json
{
  "quantity": 2
}
```

**Response** (200 OK): Updated cart object with recalculated totals
```json
{
  "cartId": "cart_abc123",
  "items": [
    {
      "itemId": "item_xyz789",
      "productName": "iPhone 15 Pro",
      "productType": "DEVICE",
      "price": 999.99,
      "quantity": 2,
      "subtotal": 1999.98
    }
  ],
  "totalAmount": 1999.98,
  "createdAt": "2025-11-07T10:00:00Z",
  "lastAccessedAt": "2025-11-07T10:08:00Z"
}
```

**Error Responses**:
- 404: Cart or item not found
- 400: Invalid quantity


### 5. Remove Item from Cart
```
DELETE /carts/:cartId/items/:itemId
```

**Path Parameters**:
- `cartId`: string
- `itemId`: string

**Response** (200 OK): Updated cart object

**Error Responses**:
- 404: Cart or item not found

---

### 6. Clear Cart
```
DELETE /carts/:cartId
```

**Path Parameters**:
- `cartId`: string

**Response** (204 No Content)

**Error Responses**:
- 404: Cart not found

---

## Error Response Format
All errors follow this structure:
```json
{
  "error": {
    "code": "CART_NOT_FOUND",
    "message": "Cart with ID cart_abc123 not found or has expired",
    "statusCode": 404
  }
}
```

## Notes for Implementation
- Use Express.js as the HTTP framework
- All monetary values are in CAD with 2 decimal places
- CartId and ItemId should be generated as unique strings
- Timestamps in ISO 8601 format
- Context expiry should be handled transparently (create new Salesforce cart if needed)
