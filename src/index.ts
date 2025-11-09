import express from 'express';
import { CartService } from './application/CartService.js';
import { SalesforceCartClient } from './infrastructure/SalesforceCartClient.js';
import { InMemoryCartStore } from './infrastructure/InMemoryCartStore.js';
import { createRouter } from './api/routes.js';
import { errorHandler } from './api/middleware/errorHandler.js';

const PORT = process.env.PORT || 3000;

// Initialize infrastructure
const salesforceClient = new SalesforceCartClient({
  contextExpiryMinutes: 15, // 15 minutes of inactivity
});
const cartStore = new InMemoryCartStore();

// Initialize application service
const cartService = new CartService(salesforceClient, cartStore);

// Initialize Express app
const app = express();

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

// API routes
app.use('/api/v1', createRouter(cartService));

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Telecom Cart API listening on port ${PORT}`);
  console.log(`📍 Base URL: http://localhost:${PORT}/api/v1`);
});

export { app, cartService, salesforceClient, cartStore };
