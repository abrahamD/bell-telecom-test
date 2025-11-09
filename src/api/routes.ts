import { Router, Request, Response, NextFunction } from 'express';
import { CartService } from '../application/CartService.js';

export function createRouter(cartService: CartService): Router {
  const router = Router();

  /**
   * POST /api/v1/carts
   * Create a new cart
   */
  router.post('/carts', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const cart = await cartService.createCart();
      res.status(201).json(cart.toJSON());
    } catch (error) {
      next(error);
    }
  });

  /**
   * GET /api/v1/carts/:cartId
   * Get a cart by ID
   */
  router.get('/carts/:cartId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cartId } = req.params;
      const cart = await cartService.getCart(cartId);
      res.status(200).json(cart.toJSON());
    } catch (error) {
      next(error);
    }
  });

  /**
   * POST /api/v1/carts/:cartId/items
   * Add an item to the cart
   */
  router.post('/carts/:cartId/items', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cartId } = req.params;
      const { productName, productType, price, quantity } = req.body;

      const cart = await cartService.addItem(cartId, {
        productName,
        productType,
        price,
        quantity,
      });

      res.status(200).json(cart.toJSON());
    } catch (error) {
      next(error);
    }
  });

  /**
   * PATCH /api/v1/carts/:cartId/items/:itemId
   * Update an item's quantity
   */
  router.patch('/carts/:cartId/items/:itemId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cartId, itemId } = req.params;
      const { quantity } = req.body;

      if (quantity === undefined || quantity === null) {
        res.status(400).json({
          error: {
            code: 'INVALID_REQUEST',
            message: 'Quantity is required',
            statusCode: 400,
          },
        });
        return;
      }

      const cart = await cartService.updateItemQuantity(cartId, itemId, quantity);
      res.status(200).json(cart.toJSON());
    } catch (error) {
      next(error);
    }
  });

  /**
   * DELETE /api/v1/carts/:cartId/items/:itemId
   * Remove an item from the cart
   */
  router.delete('/carts/:cartId/items/:itemId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cartId, itemId } = req.params;
      const cart = await cartService.removeItem(cartId, itemId);
      res.status(200).json(cart.toJSON());
    } catch (error) {
      next(error);
    }
  });

  /**
   * DELETE /api/v1/carts/:cartId
   * Clear (delete) a cart
   */
  router.delete('/carts/:cartId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cartId } = req.params;
      await cartService.clearCart(cartId);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
