const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');

const formatCartResponse = (cart) => {
  const items = cart.items || [];
  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  return {
    id: cart.id,
    userId: cart.userId,
    items,
    totalAmount,
    totalItems,
    createdAt: cart.createdAt,
    updatedAt: cart.updatedAt,
  };
};

const fetchCartByUserId = async (userId) => {
  return prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      items: {
        include: {
          product: true,
        },
        orderBy: { id: 'asc' },
      },
    },
  });
};

const getCart = asyncHandler(async (req, res) => {
  const cart = await fetchCartByUserId(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Cart retrieved successfully',
    data: { cart: formatCartResponse(cart) },
  });
});

const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product not found or unavailable', 404);
  }

  const cart = await prisma.cart.upsert({
    where: { userId: req.user.id },
    update: {},
    create: { userId: req.user.id },
  });

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
  });

  const newQuantity = existingItem ? existingItem.quantity + quantity : quantity;

  if (newQuantity > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
    update: { quantity: newQuantity },
    create: {
      cartId: cart.id,
      productId,
      quantity: newQuantity,
    },
  });

  const updatedCart = await fetchCartByUserId(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Item added to cart',
    data: { cart: formatCartResponse(updatedCart) },
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  const cart = await prisma.cart.findUnique({
    where: { userId: req.user.id },
  });

  if (!cart) {
    throw new AppError('Item not found in cart', 404);
  }

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
  });

  if (!existingItem) {
    throw new AppError('Item not found in cart', 404);
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product is no longer available', 404);
  }

  if (quantity > product.stock) {
    throw new AppError(
      `Insufficient stock. Available stock: ${product.stock}`,
      400
    );
  }

  await prisma.cartItem.update({
    where: { id: existingItem.id },
    data: { quantity },
  });

  const updatedCart = await fetchCartByUserId(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Cart item updated',
    data: { cart: formatCartResponse(updatedCart) },
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await prisma.cart.findUnique({
    where: { userId: req.user.id },
  });

  if (!cart) {
    throw new AppError('Item not found in cart', 404);
  }

  const existingItem = await prisma.cartItem.findUnique({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
  });

  if (!existingItem) {
    throw new AppError('Item not found in cart', 404);
  }

  await prisma.cartItem.delete({
    where: { id: existingItem.id },
  });

  const updatedCart = await fetchCartByUserId(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Item removed from cart',
    data: { cart: formatCartResponse(updatedCart) },
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await prisma.cart.findUnique({
    where: { userId: req.user.id },
  });

  if (cart) {
    await prisma.cartItem.deleteMany({
      where: { cartId: cart.id },
    });
  }

  const updatedCart = await fetchCartByUserId(req.user.id);

  return res.status(200).json({
    success: true,
    message: 'Cart cleared successfully',
    data: { cart: formatCartResponse(updatedCart) },
  });
});

module.exports = {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
};
