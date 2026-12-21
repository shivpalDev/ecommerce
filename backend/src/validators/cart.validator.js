const { z } = require('zod');

const addCartItemSchema = z.object({
  body: z.object({
    productId: z.string().uuid('Invalid product ID format'),
    quantity: z
      .number({ invalid_type_error: 'Quantity must be an integer' })
      .int('Quantity must be an integer')
      .min(1, 'Quantity must be at least 1')
      .max(100, 'Quantity cannot exceed 100 per item'),
  }),
});

const updateCartItemSchema = z.object({
  params: z.object({
    productId: z.string().uuid('Invalid product ID format'),
  }),
  body: z.object({
    quantity: z
      .number({ invalid_type_error: 'Quantity must be an integer' })
      .int('Quantity must be an integer')
      .min(1, 'Quantity must be at least 1')
      .max(100, 'Quantity cannot exceed 100 per item'),
  }),
});

const removeCartItemSchema = z.object({
  params: z.object({
    productId: z.string().uuid('Invalid product ID format'),
  }),
});

module.exports = {
  addCartItemSchema,
  updateCartItemSchema,
  removeCartItemSchema,
};
