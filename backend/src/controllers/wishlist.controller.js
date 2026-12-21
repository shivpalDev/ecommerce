const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');

const getWishlist = asyncHandler(async (req, res) => {
  const items = await prisma.wishlistItem.findMany({
    where: { userId: req.user.id },
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  });

  const activeItems = items.filter((item) => item.product && item.product.isActive);

  return res.status(200).json({
    success: true,
    message: 'Wishlist retrieved successfully',
    data: { items: activeItems },
  });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) {
    throw new AppError('Product not found or unavailable', 404);
  }

  const item = await prisma.wishlistItem.upsert({
    where: {
      userId_productId: {
        userId: req.user.id,
        productId,
      },
    },
    update: {},
    create: {
      userId: req.user.id,
      productId,
    },
    include: { product: true },
  });

  return res.status(201).json({
    success: true,
    message: 'Added to wishlist',
    data: { item },
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const existing = await prisma.wishlistItem.findUnique({
    where: {
      userId_productId: {
        userId: req.user.id,
        productId,
      },
    },
  });

  if (!existing) {
    throw new AppError('Product not found in wishlist', 404);
  }

  await prisma.wishlistItem.delete({ where: { id: existing.id } });

  return res.status(200).json({
    success: true,
    message: 'Removed from wishlist',
    data: { productId },
  });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
