const { z } = require('zod');

const createAddressSchema = z.object({
  body: z.object({
    label: z.string().trim().min(1).max(40).default('Home'),
    shippingName: z.string().trim().min(2).max(100),
    shippingPhone: z.string().trim().min(7).max(20),
    addressLine: z.string().trim().min(5).max(255),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    country: z.string().trim().min(2).max(100),
    isDefault: z.boolean().optional().default(false),
  }),
});

const updateAddressSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid address ID format') }),
  body: z
    .object({
      label: z.string().trim().min(1).max(40).optional(),
      shippingName: z.string().trim().min(2).max(100).optional(),
      shippingPhone: z.string().trim().min(7).max(20).optional(),
      addressLine: z.string().trim().min(5).max(255).optional(),
      city: z.string().trim().min(2).max(100).optional(),
      state: z.string().trim().min(2).max(100).optional(),
      postalCode: z.string().trim().min(3).max(20).optional(),
      country: z.string().trim().min(2).max(100).optional(),
      isDefault: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field is required',
    }),
});

const addressIdParamSchema = z.object({
  params: z.object({ id: z.string().uuid('Invalid address ID format') }),
});

module.exports = {
  createAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
};
