const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../middleware/error.middleware');

const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await prisma.address.findMany({
    where: { userId: req.user.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });

  return res.status(200).json({
    success: true,
    message: 'Addresses retrieved successfully',
    data: { addresses },
  });
});

const createAddress = asyncHandler(async (req, res) => {
  const data = req.body;

  const address = await prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        ...data,
        userId: req.user.id,
      },
    });
  });

  return res.status(201).json({
    success: true,
    message: 'Address saved successfully',
    data: { address },
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.address.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError('Address not found', 404);
  }
  if (existing.userId !== req.user.id) {
    throw new AppError('Access denied. You do not own this address.', 403);
  }

  const address = await prisma.$transaction(async (tx) => {
    if (req.body.isDefault) {
      await tx.address.updateMany({
        where: { userId: req.user.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id },
      data: req.body,
    });
  });

  return res.status(200).json({
    success: true,
    message: 'Address updated successfully',
    data: { address },
  });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await prisma.address.findUnique({ where: { id } });

  if (!existing) {
    throw new AppError('Address not found', 404);
  }
  if (existing.userId !== req.user.id) {
    throw new AppError('Access denied. You do not own this address.', 403);
  }

  await prisma.address.delete({ where: { id } });

  return res.status(200).json({
    success: true,
    message: 'Address deleted successfully',
    data: { id },
  });
});

module.exports = {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
