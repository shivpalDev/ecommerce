const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, search, category, minPrice, maxPrice, sort } = req.query;

  const where = {
    isActive: true,
  };

  if (search) {
    where.name = {
      contains: search,
      mode: 'insensitive',
    };
  }

  if (category) {
    where.category = {
      equals: category,
      mode: 'insensitive',
    };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }

  const sortMap = {
    newest: { createdAt: 'desc' },
    price_asc: { price: 'asc' },
    price_desc: { price: 'desc' },
  };
  const orderBy = sortMap[sort] || sortMap.newest;

  const skip = (page - 1) * limit;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take: limit,
      orderBy,
    }),
    prisma.product.count({ where }),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Products retrieved successfully',
    data: {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404);
  }

  return res.status(200).json({
    success: true,
    message: 'Product retrieved successfully',
    data: { product },
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, imageUrl, stock, category, isActive } = req.body;

  const product = await prisma.product.create({
    data: {
      name,
      description,
      price,
      imageUrl: imageUrl ?? null,
      stock,
      category,
      isActive,
    },
  });

  return res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: { product },
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Product not found', 404);
  }

  const product = await prisma.product.update({
    where: { id },
    data: req.body,
  });

  return res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: { product },
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const existing = await prisma.product.findUnique({
    where: { id },
    select: { id: true, isActive: true },
  });

  if (!existing) {
    throw new AppError('Product not found', 404);
  }

  const product = await prisma.product.update({
    where: { id },
    data: { isActive: false },
  });

  return res.status(200).json({
    success: true,
    message: 'Product deactivated successfully',
    data: { product },
  });
});

const uploadProductImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      500
    );
  }

  if (!req.file) {
    throw new AppError('Please attach an image file under the "image" field', 400);
  }

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'ecommerce-products',
        resource_type: 'image',
      },
      (error, uploadResult) => {
        if (error) return reject(new AppError('Image upload failed', 502));
        return resolve(uploadResult);
      }
    );
    stream.end(req.file.buffer);
  });

  return res.status(200).json({
    success: true,
    message: 'Image uploaded successfully',
    data: {
      imageUrl: result.secure_url,
      publicId: result.public_id,
    },
  });
});

module.exports = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
};
