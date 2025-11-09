# Architecture & Abstractions Specification

## Overview
Build a thin Experience API for a telecom shopping cart that wraps a non-persistent Salesforce cart context. The API must handle context expiry gracefully and provide a clean interface for cart operations.

## Architectural Pattern
Use **Hexagonal Architecture** (Ports & Adapters):

### Core Domain (src/domain/)
- `Cart`: Domain model representing a telecom cart
    - Properties: cartId, items (product name, type, price, quantity), totalAmount, createdAt, lastAccessedAt
    - Product types: MOBILE_PLAN, DEVICE, ADDON, ACCESSORY, HOME_INTERNET
- `CartItem`: Value object for cart line items
- Pure domain logic, no external dependencies

### Application Layer (src/application/)
- `CartService`: Orchestrates cart operations
    - addItem(cartId, item)
    - updateItemQuantity(cartId, itemId, quantity)
    - removeItem(cartId, itemId)
    - getCart(cartId)
    - clearCart(cartId)
- Handles Salesforce context expiry and refresh logic
- Coordinates between domain and infrastructure

### Infrastructure Layer (src/infrastructure/)
- `SalesforceCartClient`: Test double simulating Salesforce cart API
    - Simulates session/context expiry (e.g., 15 minutes of inactivity)
    - Methods: createCart(), addItemToCart(), getCartById(), deleteCart(), refreshContext(cartId)
    - Throws ContextExpiredError when session context is stale
    - refreshContext() re-establishes the session and returns the persisted cart data
    - Cart data persists in simulated Salesforce storage even after context expiry
- `InMemoryCartStore`: Simple Map-based storage for cart metadata
    - Tracks Salesforce cartId mappings
    - Stores last context access timestamps
    - Does NOT store cart items (those are in SalesforceCartClient's simulated storage)

### API Layer (src/api/)
- HTTP endpoints exposing cart operations
- Request/response DTOs
- Error handling middleware

## Key Design Decisions

1. **Context Expiry Handling**:
    - Track lastAccessedAt for each cart
    - Before each Salesforce operation, check if context is likely expired
    - If expired, create a new Salesforce cart and migrate items

2. **Separation of Concerns**:
    - Domain models are pure TypeScript classes
    - CartService contains no HTTP or Salesforce details
    - SalesforceCartClient is completely mockable

3. **Error Handling**:
    - Custom error types: ContextExpiredError, CartNotFoundError, InvalidItemError
    - Graceful degradation when Salesforce context expires

4. **Testing Strategy**:
    - Unit test domain logic in isolation
    - Test CartService with mocked SalesforceCartClient
    - Test context expiry scenarios explicitly

## File Structure
```
src/
  domain/
    Cart.ts
    CartItem.ts
  application/
    CartService.ts
  infrastructure/
    SalesforceCartClient.ts
    InMemoryCartStore.ts
  api/
    routes.ts
    middleware/
      errorHandler.ts
  index.ts
tests/
  domain/
  application/
  infrastructure/
```

## Non-Requirements
- No authentication/authorization
- No database persistence
- No real Salesforce integration
- No advanced cart features (discounts, taxes, shipping)
