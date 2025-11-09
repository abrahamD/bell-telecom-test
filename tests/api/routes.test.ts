import { jest } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import { CartService } from '../../src/application/CartService.js';
import { SalesforceCartClient } from '../../src/infrastructure/SalesforceCartClient.js';
import { InMemoryCartStore } from '../../src/infrastructure/InMemoryCartStore.js';
import { createRouter } from '../../src/api/routes.js';
import { errorHandler } from '../../src/api/middleware/errorHandler.js';
import { ContextExpiredError } from "../../src/domain/errors";

describe('API Routes', () => {
  let app: express.Application;
  let cartService: CartService;
  let salesforceClient: SalesforceCartClient;
  let cartStore: InMemoryCartStore;

  beforeEach(() => {
    salesforceClient = new SalesforceCartClient({ contextExpiryMinutes: 15 });
    cartStore = new InMemoryCartStore();
    cartService = new CartService(salesforceClient, cartStore);

    app = express();
    app.use(express.json());
    app.use('/api/v1', createRouter(cartService));
    app.use(errorHandler);
  });

  describe('POST /api/v1/carts', () => {
    it('should create a new cart', async () => {
      const response = await request(app).post('/api/v1/carts').expect(201);

      expect(response.body).toMatchObject({
        cartId: expect.stringMatching(/^cart_/),
        items: [],
        totalAmount: 0,
        createdAt: expect.any(String),
      });
    });
  });

  describe('GET /api/v1/carts/:cartId', () => {
    it('should retrieve a cart', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .get(`/api/v1/carts/${cartId}`)
        .expect(200);

      expect(response.body).toMatchObject({
        cartId,
        items: [],
        totalAmount: 0,
      });
    });

    it('should return 404 for non-existent cart', async () => {
      const response = await request(app)
        .get('/api/v1/carts/cart_nonexistent')
        .expect(404);

      expect(response.body).toMatchObject({
        error: {
          code: 'CART_NOT_FOUND',
          message: expect.stringContaining('not found'),
          statusCode: 404,
        },
      });
    });
  });

  describe('POST /api/v1/carts/:cartId/items', () => {
    it('should add item to cart', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
        .expect(200);

      expect(response.body).toMatchObject({
        cartId,
        items: [
          {
            itemId: expect.stringMatching(/^item_/),
            productName: 'iPhone 15 Pro',
            productType: 'DEVICE',
            price: 999.99,
            quantity: 1,
            subtotal: 999.99,
          },
        ],
        totalAmount: 999.99,
      });
    });

    it('should return 400 for invalid item data', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: '',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_ITEM');
    });

    it('should return 404 for non-existent cart', async () => {
      const response = await request(app)
        .post('/api/v1/carts/cart_nonexistent/items')
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        })
        .expect(404);

      expect(response.body.error.code).toBe('CART_NOT_FOUND');
    });
  });

  describe('PATCH /api/v1/carts/:cartId/items/:itemId', () => {
    it('should update item quantity', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const addResponse = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      const itemId = addResponse.body.items[0].itemId;

      const response = await request(app)
        .patch(`/api/v1/carts/${cartId}/items/${itemId}`)
        .send({ quantity: 3 })
        .expect(200);

      expect(response.body).toMatchObject({
        cartId,
        items: [
          {
            itemId,
            quantity: 3,
            subtotal: 2999.97,
          },
        ],
        totalAmount: 2999.97,
      });
    });

    it('should return 400 for invalid quantity', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const addResponse = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      const itemId = addResponse.body.items[0].itemId;

      const response = await request(app)
        .patch(`/api/v1/carts/${cartId}/items/${itemId}`)
        .send({ quantity: 0 })
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_ITEM');
    });

    it('should return 400 when quantity is missing', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .patch(`/api/v1/carts/${cartId}/items/item_123`)
        .send({})
        .expect(400);

      expect(response.body.error.message).toContain('required');
    });

    it('should return 404 for non-existent item', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .patch(`/api/v1/carts/${cartId}/items/item_nonexistent`)
        .send({ quantity: 2 })
        .expect(404);

      expect(response.body.error.code).toBe('ITEM_NOT_FOUND');
    });
  });

  describe('DELETE /api/v1/carts/:cartId/items/:itemId', () => {
    it('should remove item from cart', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const addResponse = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      const itemId = addResponse.body.items[0].itemId;

      const response = await request(app)
        .delete(`/api/v1/carts/${cartId}/items/${itemId}`)
        .expect(200);

      expect(response.body).toMatchObject({
        cartId,
        items: [],
        totalAmount: 0,
      });
    });

    it('should return 404 for non-existent item', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      const response = await request(app)
        .delete(`/api/v1/carts/${cartId}/items/item_nonexistent`)
        .expect(404);

      expect(response.body.error.code).toBe('ITEM_NOT_FOUND');
    });
  });

  describe('DELETE /api/v1/carts/:cartId', () => {
    it('should clear cart', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      await request(app).delete(`/api/v1/carts/${cartId}`).expect(204);

      // Verify cart is deleted
      await request(app).get(`/api/v1/carts/${cartId}`).expect(404);
    });

    it('should return 404 for non-existent cart', async () => {
      const response = await request(app)
        .delete('/api/v1/carts/cart_nonexistent')
        .expect(404);

      expect(response.body.error.code).toBe('CART_NOT_FOUND');
    });
  });

  describe('Complete cart workflow', () => {
    it('should handle complete shopping workflow', async () => {
      // Create cart
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      // Add iPhone
      const add1Response = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      const iPhoneItemId = add1Response.body.items[0].itemId;
      expect(add1Response.body.totalAmount).toBe(999.99);

      // Add mobile plan
      const add2Response = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: '5G Unlimited Plan',
          productType: 'MOBILE_PLAN',
          price: 75.0,
          quantity: 1,
        });

      expect(add2Response.body.items).toHaveLength(2);
      expect(add2Response.body.totalAmount).toBe(1074.99);

      // Add accessories
      const add3Response = await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'Phone Case',
          productType: 'ACCESSORY',
          price: 29.99,
          quantity: 2,
        });

      expect(add3Response.body.items).toHaveLength(3);
      expect(add3Response.body.totalAmount).toBe(1134.97);

      // Update iPhone quantity
      const updateResponse = await request(app)
        .patch(`/api/v1/carts/${cartId}/items/${iPhoneItemId}`)
        .send({ quantity: 2 });

      expect(updateResponse.body.totalAmount).toBe(2134.96);

      // Remove one item
      const caseItemId = add3Response.body.items[2].itemId;
      const removeResponse = await request(app)
        .delete(`/api/v1/carts/${cartId}/items/${caseItemId}`);

      expect(removeResponse.body.items).toHaveLength(2);
      expect(removeResponse.body.totalAmount).toBe(2074.98);

      // Get final cart state
      const getResponse = await request(app).get(`/api/v1/carts/${cartId}`);

      expect(getResponse.body.items).toHaveLength(2);
      expect(getResponse.body.totalAmount).toBe(2074.98);
    });
  });

  describe('Context expiry handling', () => {
    it('should handle context expiry transparently', async () => {
      const createResponse = await request(app).post('/api/v1/carts');
      const cartId = createResponse.body.cartId;

      // Add item
      await request(app)
        .post(`/api/v1/carts/${cartId}/items`)
        .send({
          productName: 'iPhone 15 Pro',
          productType: 'DEVICE',
          price: 999.99,
          quantity: 1,
        });

      // Expire context
      jest.spyOn(salesforceClient, 'getCartById').mockImplementationOnce(() => {
        throw new ContextExpiredError();
      });

      // Should still work (context gets refreshed)
      const response = await request(app)
        .get(`/api/v1/carts/${cartId}`)
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].productName).toBe('iPhone 15 Pro');
    });
  });
});
