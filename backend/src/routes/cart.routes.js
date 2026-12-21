const express = require('express');
const {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} = require('../controllers/cart.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  addCartItemSchema,
  updateCartItemSchema,
  removeCartItemSchema,
} = require('../validators/cart.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.patch('/items/:productId', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:productId', validate(removeCartItemSchema), removeCartItem);
router.delete('/', clearCart);

module.exports = router;
