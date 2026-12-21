const { z } = require('zod');

const uuidParam = z.object({
  id: z.string().uuid('Invalid product ID format'),
});

const listProductsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
    search: z.string().trim().optional(),
    category: z.string().trim().optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  }),
});

const getProductSchema = z.object({
  params: uuidParam,
});

const createProductSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(150),
    description: z.string().trim().min(5, 'Description must be at least 5 characters').max(2000),
    price: z
      .number({ invalid_type_error: 'Price must be an integer in paise' })
      .int('Price must be an integer in paise')
      .positive('Price must be greater than 0'),
    imageUrl: z.string().trim().url('Invalid image URL').optional().nullable(),
    stock: z
      .number({ invalid_type_error: 'Stock must be an integer' })
      .int('Stock must be an integer')
      .min(0, 'Stock cannot be negative')
      .default(0),
    category: z.string().trim().min(2, 'Category is required').max(100),
    isActive: z.boolean().optional().default(true),
  }),
});

const updateProductSchema = z.object({
  params: uuidParam,
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      description: z.string().trim().min(5).max(2000).optional(),
      price: z.number().int('Price must be an integer in paise').positive().optional(),
      imageUrl: z.string().trim().url('Invalid image URL').optional().nullable(),
      stock: z.number().int('Stock must be an integer').min(0).optional(),
      category: z.string().trim().min(2).max(100).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

const deleteProductSchema = z.object({
  params: uuidParam,
});

module.exports = {
  listProductsSchema,
  getProductSchema,
  createProductSchema,
  updateProductSchema,
  deleteProductSchema,
};
