const express = require('express');
const {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require('../controllers/wishlist.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  addWishlistSchema,
  removeWishlistSchema,
} = require('../validators/wishlist.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', getWishlist);
router.post('/', validate(addWishlistSchema), addToWishlist);
router.delete('/:productId', validate(removeWishlistSchema), removeFromWishlist);

module.exports = router;
