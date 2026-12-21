const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');

const listProductReviews = asyncHandler(async (req, res) => {
  const { id: productId } = req.params;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, isActive: true },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404);
  }

  const reviews = await prisma.review.findMany({
    where: { productId },
    include: {
      user: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
        )
      : 0;

  return res.status(200).json({
    success: true,
    message: 'Reviews retrieved successfully',
    data: {
      reviews,
      summary: {
        averageRating,
        totalReviews,
      },
    },
  });
});

const upsertProductReview = asyncHandler(async (req, res) => {
  const { id: productId } = req.params;
  const { rating, comment } = req.body;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, isActive: true },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404);
  }

  // Verified purchase check: user must have at least one non-cancelled order containing this product
  const purchasedOrder = await prisma.order.findFirst({
    where: {
      userId: req.user.id,
      status: { not: 'CANCELLED' },
      items: {
        some: { productId },
      },
    },
    select: { id: true },
  });

  if (!purchasedOrder) {
    throw new AppError('Only customers who have purchased this product can leave a review', 403);
  }

  const review = await prisma.review.upsert({
    where: {
      userId_productId: {
        userId: req.user.id,
        productId,
      },
    },
    update: { rating, comment },
    create: {
      userId: req.user.id,
      productId,
      rating,
      comment,
    },
    include: {
      user: { select: { id: true, name: true } },
    },
  });

  return res.status(201).json({
    success: true,
    message: 'Review saved successfully',
    data: { review },
  });
});

const deleteProductReview = asyncHandler(async (req, res) => {
  const { id: productId, reviewId } = req.params;

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
  });

  if (!review || review.productId !== productId) {
    throw new AppError('Review not found', 404);
  }

  if (review.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Access denied. You cannot delete this review.', 403);
  }

  await prisma.review.delete({ where: { id: reviewId } });

  return res.status(200).json({
    success: true,
    message: 'Review deleted successfully',
    data: { id: reviewId },
  });
});

module.exports = {
  listProductReviews,
  upsertProductReview,
  deleteProductReview,
};
