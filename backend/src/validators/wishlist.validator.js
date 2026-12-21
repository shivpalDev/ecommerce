const { z } = require('zod');

const addWishlistSchema = z.object({
  body: z.object({
    productId: z.string().uuid('Invalid product ID format'),
  }),
});

const removeWishlistSchema = z.object({
  params: z.object({
    productId: z.string().uuid('Invalid product ID format'),
  }),
});

module.exports = {
  addWishlistSchema,
  removeWishlistSchema,
};
