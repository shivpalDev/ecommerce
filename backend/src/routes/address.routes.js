const express = require('express');
const {
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} = require('../controllers/address.controller');
const authenticate = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const {
  createAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
} = require('../validators/address.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', listAddresses);
router.post('/', validate(createAddressSchema), createAddress);
router.patch('/:id', validate(updateAddressSchema), updateAddress);
router.delete('/:id', validate(addressIdParamSchema), deleteAddress);

module.exports = router;
