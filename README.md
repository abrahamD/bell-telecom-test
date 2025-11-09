# Telecom Shopping Cart Experience API

A thin Experience API for a telecom shopping cart that wraps a non-persistent Salesforce cart context. Built with TypeScript, Node.js, and Express.js using Hexagonal Architecture.

## Features

- **Cart Management**: Create, retrieve, update, and clear shopping carts
- **Item Operations**: Add, update quantity, and remove items from cart
- **Context Expiry Handling**: Automatically handles Salesforce session expiry (15 minutes of inactivity)
- **Clean Architecture**: Implements Hexagonal Architecture (Ports & Adapters) pattern
- **Type-Safe**: Written in TypeScript with strict type checking
- **Well-Tested**: Comprehensive unit and integration tests with 80%+ coverage

## Architecture

The project follows **Hexagonal Architecture** with clear separation of concerns:

```
src/
├── domain/           # Core business logic (Cart, CartItem)
├── application/      # Use cases and orchestration (CartService)
├── infrastructure/   # External dependencies (SalesforceCartClient, InMemoryCartStore)
└── api/             # HTTP layer (Express routes, middleware)
```

### Key Components

- **Domain Layer**: Pure TypeScript classes with no external dependencies
  - `Cart`: Shopping cart aggregate
  - `CartItem`: Line item value object
  - Custom error classes

- **Application Layer**: Business logic orchestration
  - `CartService`: Handles context expiry and coordinates between layers

- **Infrastructure Layer**: External integrations
  - `SalesforceCartClient`: Test double simulating Salesforce API with context expiry
  - `InMemoryCartStore`: Simple Map-based storage for cart metadata

- **API Layer**: HTTP interface
  - Express routes for cart operations
  - Error handling middleware

## API Endpoints

Base URL: `http://localhost:3000/api/v1`

### Create Cart
```
POST /carts
Response: 201 Created
```

### Get Cart
```
GET /carts/:cartId
Response: 200 OK
```

### Add Item to Cart
```
POST /carts/:cartId/items
Body: { productName, productType, price, quantity }
Response: 200 OK
```

### Update Item Quantity
```
PATCH /carts/:cartId/items/:itemId
Body: { quantity }
Response: 200 OK
```

### Remove Item
```
DELETE /carts/:cartId/items/:itemId
Response: 200 OK
```

### Clear Cart
```
DELETE /carts/:cartId
Response: 204 No Content
```

## Product Types

- `MOBILE_PLAN`
- `DEVICE`
- `ADDON`
- `ACCESSORY`
- `HOME_INTERNET`

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
# Run in development mode with auto-reload
npm run dev

# Build the project
npm run build

# Start production server
npm start
```

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## Context Expiry Handling

The API transparently handles Salesforce context expiry:

1. Each cart has a session context that expires after 15 minutes of inactivity
2. When the context expires, the `CartService` automatically:
   - Calls `refreshContext()` on the Salesforce client
   - Re-establishes the session
   - Retries the operation
3. Cart data persists in Salesforce storage even when the context expires
4. This is handled transparently - API consumers don't need to worry about it

## Example Usage

```bash
# Create a cart
curl -X POST http://localhost:3000/api/v1/carts

# Add an iPhone
curl -X POST http://localhost:3000/api/v1/carts/cart_123/items \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "iPhone 15 Pro",
    "productType": "DEVICE",
    "price": 999.99,
    "quantity": 1
  }'

# Add a mobile plan
curl -X POST http://localhost:3000/api/v1/carts/cart_123/items \
  -H "Content-Type: application/json" \
  -d '{
    "productName": "5G Unlimited Plan",
    "productType": "MOBILE_PLAN",
    "price": 75.00,
    "quantity": 1
  }'

# Update item quantity
curl -X PATCH http://localhost:3000/api/v1/carts/cart_123/items/item_456 \
  -H "Content-Type: application/json" \
  -d '{ "quantity": 2 }'

# Get cart
curl http://localhost:3000/api/v1/carts/cart_123

# Clear cart
curl -X DELETE http://localhost:3000/api/v1/carts/cart_123
```

## Error Handling

All errors follow a consistent format:

```json
{
  "error": {
    "code": "CART_NOT_FOUND",
    "message": "Cart with ID cart_123 not found or has expired",
    "statusCode": 404
  }
}
```

Error codes:
- `CART_NOT_FOUND` (404)
- `ITEM_NOT_FOUND` (404)
- `INVALID_ITEM` (400)
- `INVALID_REQUEST` (400)
- `INTERNAL_SERVER_ERROR` (500)

## Testing Strategy

The project includes comprehensive tests:

- **Unit Tests**: Test domain logic in isolation
- **Infrastructure Tests**: Test Salesforce client and store with mocks
- **Application Tests**: Test CartService with context expiry scenarios
- **Integration Tests**: Test full API workflows end-to-end

Coverage thresholds are set at 80% for branches, functions, lines, and statements.

## Design Decisions

1. **Immutable Domain Models**: Cart and CartItem return new instances on updates
2. **Context Expiry Transparency**: Application layer handles context refresh automatically
3. **Separation of Storage**: InMemoryCartStore only tracks metadata, not cart items
4. **Test Doubles**: SalesforceCartClient simulates real behavior without external dependencies
5. **Error Types**: Custom error classes for different failure scenarios

## Non-Requirements

- No authentication/authorization
- No database persistence
- No real Salesforce integration
- No advanced cart features (discounts, taxes, shipping)

## License

ISC
