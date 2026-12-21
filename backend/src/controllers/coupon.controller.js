const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');

function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon || !coupon.isActive) {
    throw new AppError('Invalid or inactive coupon code', 400);
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= new Date()) {
    throw new AppError('Coupon code has expired', 400);
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    throw new AppError('Coupon usage limit has been reached', 400);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${(coupon.minOrderAmount / 100).toFixed(2)} required for this coupon`,
      400
    );
  }

  let discountAmount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discountAmount = Math.floor((subtotal * coupon.discountValue) / 100);
  } else {
    discountAmount = Math.min(subtotal, coupon.discountValue);
  }

  return Math.max(0, Math.min(subtotal, discountAmount));
}

const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    message: 'Coupons retrieved successfully',
    data: { coupons },
  });
});

const createCoupon = asyncHandler(async (req, res) => {
  const { code, discountType, discountValue, minOrderAmount, maxUses, expiresAt, isActive } =
    req.body;

  const existing = await prisma.coupon.findUnique({
    where: { code },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(`Coupon code ${code} already exists`, 409);
  }

  const coupon = await prisma.coupon.create({
    data: {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxUses: maxUses ?? null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive,
    },
  });

  return res.status(201).json({
    success: true,
    message: 'Coupon created successfully',
    data: { coupon },
  });
});

const updateCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.coupon.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Coupon not found', 404);
  }

  const data = { ...req.body };
  if (data.expiresAt !== undefined) {
    data.expiresAt = data.expiresAt ? new Date(data.expiresAt) : null;
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data,
  });

  return res.status(200).json({
    success: true,
    message: 'Coupon updated successfully',
    data: { coupon },
  });
});

const deleteCoupon = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.coupon.findUnique({ where: { id }, select: { id: true } });
  if (!existing) {
    throw new AppError('Coupon not found', 404);
  }

  await prisma.coupon.delete({ where: { id } });

  return res.status(200).json({
    success: true,
    message: 'Coupon deleted successfully',
    data: { id },
  });
});

const validateCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  let subtotal = req.body.subtotal;

  if (subtotal === undefined) {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: { items: { include: { product: true } } },
    });
    subtotal = (cart?.items || []).reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } });
  const discountAmount = calculateCouponDiscount(coupon, subtotal);

  return res.status(200).json({
    success: true,
    message: 'Coupon is valid',
    data: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      subtotal,
      discountAmount,
      finalAmount: subtotal - discountAmount,
    },
  });
});

module.exports = {
  calculateCouponDiscount,
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
};
