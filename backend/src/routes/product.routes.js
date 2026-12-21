const express = require('express');
const {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} = require('../controllers/product.controller');
const {
  listProductReviews,
  upsertProductReview,
  deleteProductReview,
} = require('../controllers/review.controller');
const authenticate = require('../middleware/auth.middleware');
const requireAdmin = require('../middleware/admin.middleware');
const validate = require('../middleware/validate.middleware');
const upload = require('../middleware/upload.middleware');
const {
  listProductsSchema,
  getProductSchema,
  createProductSchema,
  updateProductSchema,
  deleteProductSchema,
} = require('../validators/product.validator');
const {
  listReviewsSchema,
  createReviewSchema,
  deleteReviewSchema,
} = require('../validators/review.validator');

const router = express.Router();

router.get('/', validate(listProductsSchema), listProducts);
router.post('/upload', authenticate, requireAdmin, upload.single('image'), uploadProductImage);
router.get('/:id', validate(getProductSchema), getProductById);

router.post('/', authenticate, requireAdmin, validate(createProductSchema), createProduct);
router.patch('/:id', authenticate, requireAdmin, validate(updateProductSchema), updateProduct);
router.delete('/:id', authenticate, requireAdmin, validate(deleteProductSchema), deleteProduct);

// Product Reviews
router.get('/:id/reviews', validate(listReviewsSchema), listProductReviews);
router.post('/:id/reviews', authenticate, validate(createReviewSchema), upsertProductReview);
router.delete('/:id/reviews/:reviewId', authenticate, validate(deleteReviewSchema), deleteProductReview);

module.exports = router;
