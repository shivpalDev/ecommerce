const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');

const getAnalytics = asyncHandler(async (req, res) => {
  const [orders, lowStockProducts, activeProductsCount] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
    }),
    prisma.product.findMany({
      where: {
        isActive: true,
        stock: { lte: 5 },
      },
      orderBy: { stock: 'asc' },
      select: {
        id: true,
        name: true,
        category: true,
        stock: true,
        price: true,
      },
    }),
    prisma.product.count({ where: { isActive: true } }),
  ]);

  const ordersByStatus = {
    PENDING: 0,
    CONFIRMED: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };

  let totalRevenue = 0;
  const productSalesMap = new Map();

  for (const order of orders) {
    ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
    if (order.status !== 'CANCELLED') {
      totalRevenue += order.totalAmount;
      for (const item of order.items || []) {
        const current = productSalesMap.get(item.productId) || {
          productId: item.productId,
          productName: item.productName,
          unitsSold: 0,
          revenue: 0,
        };
        current.unitsSold += item.quantity;
        current.revenue += item.unitPrice * item.quantity;
        productSalesMap.set(item.productId, current);
      }
    }
  }

  const topProducts = Array.from(productSalesMap.values())
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 5);

  return res.status(200).json({
    success: true,
    message: 'Analytics retrieved successfully',
    data: {
      totalRevenue,
      totalOrders: orders.length,
      activeProductsCount,
      ordersByStatus,
      lowStockProducts,
      topProducts,
    },
  });
});

module.exports = {
  getAnalytics,
};
