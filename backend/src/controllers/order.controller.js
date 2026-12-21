const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');
const { calculateCouponDiscount } = require('./coupon.controller');

const ALLOWED_STATUS_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const restoreOrderStock = async (tx, items) => {
  for (const item of items) {
    await tx.product.update({
      where: { id: item.productId },
      data: {
        stock: { increment: item.quantity },
      },
    });
  }
};

const createOrder = asyncHandler(async (req, res) => {
  const {
    shippingName,
    shippingPhone,
    addressLine,
    city,
    state,
    postalCode,
    country,
    couponCode,
  } = req.body;

  const order = await prisma.$transaction(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          orderBy: { productId: 'asc' },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new AppError('Cannot place order with an empty cart', 400);
    }

    const productIds = cart.items.map((item) => item.productId);
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    let subtotal = 0;
    const orderItemsData = [];

    for (const item of cart.items) {
      const product = productMap.get(item.productId);

      if (!product || !product.isActive) {
        throw new AppError(
          `Product ${product ? product.name : item.productId} is no longer available`,
          400
        );
      }

      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          isActive: true,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updated.count === 0) {
        throw new AppError(
          `Insufficient stock for product: ${product.name}`,
          400
        );
      }

      subtotal += product.price * item.quantity;
      orderItemsData.push({
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
        quantity: item.quantity,
      });
    }

    let discountAmount = 0;
    let appliedCouponCode = null;

    if (couponCode) {
      const coupon = await tx.coupon.findUnique({
        where: { code: couponCode },
      });
      discountAmount = calculateCouponDiscount(coupon, subtotal);

      const couponUpdateWhere = {
        id: coupon.id,
        isActive: true,
      };
      if (coupon.maxUses !== null) {
        couponUpdateWhere.usedCount = { lt: coupon.maxUses };
      }

      const couponUpdated = await tx.coupon.updateMany({
        where: couponUpdateWhere,
        data: { usedCount: { increment: 1 } },
      });

      if (couponUpdated.count === 0) {
        throw new AppError('Coupon usage limit has been reached', 400);
      }

      appliedCouponCode = coupon.code;
    }

    const totalAmount = Math.max(0, subtotal - discountAmount);

    const createdOrder = await tx.order.create({
      data: {
        userId: req.user.id,
        couponCode: appliedCouponCode,
        discountAmount,
        totalAmount,
        status: 'PENDING',
        shippingName,
        shippingPhone,
        addressLine,
        city,
        state,
        postalCode,
        country,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        items: true,
      },
    });

    await tx.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    return createdOrder;
  });

  return res.status(201).json({
    success: true,
    message: 'Order placed successfully',
    data: { order },
  });
});

const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  return res.status(200).json({
    success: true,
    message: 'Orders retrieved successfully',
    data: { orders },
  });
});

const listAllOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const where = status ? { status } : {};
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return res.status(200).json({
    success: true,
    message: 'All orders retrieved successfully',
    data: {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true },
  });

  if (!order) {
    throw new AppError('Order not found', 404);
  }

  if (order.userId !== req.user.id && req.user.role !== 'ADMIN') {
    throw new AppError('Access denied. You do not own this order.', 403);
  }

  return res.status(200).json({
    success: true,
    message: 'Order retrieved successfully',
    data: { order },
  });
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const cancelledOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    if (order.userId !== req.user.id) {
      throw new AppError('Access denied. You do not own this order.', 403);
    }

    if (order.status !== 'PENDING') {
      throw new AppError('Only PENDING orders can be cancelled by the customer', 400);
    }

    await restoreOrderStock(tx, order.items);

    return tx.order.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { items: true },
    });
  });

  return res.status(200).json({
    success: true,
    message: 'Order cancelled and stock restored',
    data: { order: cancelledOrder },
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status: nextStatus } = req.body;

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        `Invalid status transition from ${order.status} to ${nextStatus}`,
        400
      );
    }

    if (nextStatus === 'CANCELLED') {
      await restoreOrderStock(tx, order.items);
    }

    return tx.order.update({
      where: { id },
      data: { status: nextStatus },
      include: { items: true },
    });
  });

  return res.status(200).json({
    success: true,
    message: 'Order status updated successfully',
    data: { order: updatedOrder },
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  listAllOrders,
  getOrderById,
  cancelMyOrder,
  updateOrderStatus,
};
