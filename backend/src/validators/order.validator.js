const { z } = require('zod');

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

const createOrderSchema = z.object({
  body: z.object({
    shippingName: z.string().trim().min(2, 'Shipping name is required').max(100),
    shippingPhone: z.string().trim().min(7, 'Valid shipping phone is required').max(20),
    addressLine: z.string().trim().min(5, 'Address line is required').max(255),
    city: z.string().trim().min(2, 'City is required').max(100),
    state: z.string().trim().min(2, 'State is required').max(100),
    postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
    country: z.string().trim().min(2, 'Country is required').max(100),
    couponCode: z.string().trim().toUpperCase().min(2).max(32).optional().nullable(),
  }),
});

const listAllOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(ORDER_STATUSES).optional(),
  }),
});

const getOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid order ID format'),
  }),
});

const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid order ID format'),
  }),
  body: z.object({
    status: z.enum(ORDER_STATUSES, {
      errorMap: () => ({
        message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`,
      }),
    }),
  }),
});

module.exports = {
  createOrderSchema,
  listAllOrdersSchema,
  getOrderSchema,
  updateOrderStatusSchema,
};
