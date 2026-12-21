const { z } = require('zod');

const createCouponSchema = z.object({
  body: z
    .object({
      code: z
        .string()
        .trim()
        .toUpperCase()
        .min(3, 'Coupon code must be at least 3 characters')
        .max(32)
        .regex(/^[A-Z0-9_-]+$/, 'Code may only contain letters, numbers, hyphens, and underscores'),
      discountType: z.enum(['PERCENTAGE', 'FIXED']),
      discountValue: z.number().int().positive('Discount value must be greater than 0'),
      minOrderAmount: z.number().int().min(0).default(0),
      maxUses: z.number().int().positive().nullable().optional(),
      expiresAt: z.string().datetime().nullable().optional(),
      isActive: z.boolean().optional().default(true),
    })
    .refine(
      (data) => data.discountType !== 'PERCENTAGE' || data.discountValue <= 100,
      { message: 'Percentage discount cannot exceed 100', path: ['discountValue'] }
    ),
});

const updateCouponSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid coupon ID format') }),
  body: z
    .object({
      isActive: z.boolean().optional(),
      maxUses: z.number().int().positive().nullable().optional(),
      minOrderAmount: z.number().int().min(0).optional(),
      expiresAt: z.string().datetime().nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field is required',
    }),
});

const deleteCouponSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid coupon ID format') }),
});

const validateCouponSchema = z.object({
  body: z.object({
    code: z.string().trim().toUpperCase().min(1, 'Coupon code is required'),
    subtotal: z.number().int().min(0).optional(),
  }),
});

module.exports = {
  createCouponSchema,
  updateCouponSchema,
  deleteCouponSchema,
  validateCouponSchema,
};
