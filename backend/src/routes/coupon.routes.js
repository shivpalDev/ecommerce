const express = require('express');
const {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
} = require('../controllers/coupon.controller');
const authenticate = require('../middleware/auth.middleware');
const requireAdmin = require('../middleware/admin.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createCouponSchema,
  updateCouponSchema,
  deleteCouponSchema,
  validateCouponSchema,
} = require('../validators/coupon.validator');

const router = express.Router();

router.use(authenticate);

router.post('/validate', validate(validateCouponSchema), validateCoupon);
router.get('/', requireAdmin, listCoupons);
router.post('/', requireAdmin, validate(createCouponSchema), createCoupon);
router.patch('/:id', requireAdmin, validate(updateCouponSchema), updateCoupon);
router.delete('/:id', requireAdmin, validate(deleteCouponSchema), deleteCoupon);

module.exports = router;
