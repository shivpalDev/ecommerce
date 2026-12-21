const { z } = require('zod');

const listReviewsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID format'),
  }),
});

const createReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID format'),
  }),
  body: z.object({
    rating: z.number().int().min(1, 'Rating must be 1 to 5').max(5, 'Rating must be 1 to 5'),
    comment: z.string().trim().min(3, 'Review must be at least 3 characters').max(1000),
  }),
});

const deleteReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid product ID format'),
    reviewId: z.string().uuid('Invalid review ID format'),
  }),
});

module.exports = {
  listReviewsSchema,
  createReviewSchema,
  deleteReviewSchema,
};
