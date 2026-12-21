const express = require('express');
const {
  createOrder,
  getMyOrders,
  listAllOrders,
  getOrderById,
  cancelMyOrder,
  updateOrderStatus,
} = require('../controllers/order.controller');
const authenticate = require('../middleware/auth.middleware');
const requireAdmin = require('../middleware/admin.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createOrderSchema,
  listAllOrdersSchema,
  getOrderSchema,
  updateOrderStatusSchema,
} = require('../validators/order.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requireAdmin, validate(listAllOrdersSchema), listAllOrders);
router.post('/', validate(createOrderSchema), createOrder);
router.get('/my', getMyOrders);
router.get('/:id', validate(getOrderSchema), getOrderById);
router.patch('/:id/cancel', validate(getOrderSchema), cancelMyOrder);
router.patch('/:id/status', requireAdmin, validate(updateOrderStatusSchema), updateOrderStatus);

module.exports = router;
