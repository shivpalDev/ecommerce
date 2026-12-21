const PORT = Number(process.env.PORT) || 5000;

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Minimal E-commerce Backend MVP API',
    version: '1.0.0',
    description:
      'RESTful E-commerce Backend API built with Node.js, Express.js, PostgreSQL, and Prisma ORM. All monetary values (price, unitPrice, totalAmount) are represented in integer paise.',
  },
  servers: [
    {
      url: process.env.API_URL || `http://localhost:${PORT}`,
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Health', description: 'Service health check' },
    { name: 'Auth', description: 'Customer & Admin authentication' },
    { name: 'Products', description: 'Product catalog, reviews, and admin management' },
    { name: 'Cart', description: 'Authenticated user shopping cart' },
    { name: 'Wishlist', description: 'Customer saved wishlist items' },
    { name: 'Addresses', description: 'Customer saved shipping addresses' },
    { name: 'Coupons', description: 'Promo codes & discount validation' },
    { name: 'Orders', description: 'Order placement, self-cancellation, and status management' },
    { name: 'Admin', description: 'Admin sales and inventory analytics' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT token from POST /api/auth/login',
      },
    },
    schemas: {
      ErrorDetail: {
        type: 'object',
        properties: {
          field: { type: 'string', example: 'body.email' },
          message: { type: 'string', example: 'Invalid email address' },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Something went wrong' },
          errors: {
            type: 'array',
            items: { $ref: '#/components/schemas/ErrorDetail' },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Alice Customer' },
          email: { type: 'string', format: 'email', example: 'alice@example.com' },
          role: { type: 'string', enum: ['USER', 'ADMIN'], example: 'USER' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Mechanical Keyboard' },
          description: { type: 'string', example: 'Tactile wireless mechanical keyboard' },
          price: { type: 'integer', description: 'Price in paise', example: 499900 },
          imageUrl: { type: 'string', format: 'uri', nullable: true, example: 'https://example.com/keyboard.jpg' },
          stock: { type: 'integer', example: 25 },
          category: { type: 'string', example: 'Electronics' },
          isActive: { type: 'boolean', example: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          total: { type: 'integer', example: 42 },
          totalPages: { type: 'integer', example: 5 },
        },
      },
      CartItem: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          cartId: { type: 'string', format: 'uuid' },
          productId: { type: 'string', format: 'uuid' },
          quantity: { type: 'integer', example: 2 },
          product: { $ref: '#/components/schemas/Product' },
        },
      },
      Cart: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/CartItem' },
          },
          totalAmount: { type: 'integer', description: 'Total in paise', example: 999800 },
          totalItems: { type: 'integer', example: 2 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      OrderItem: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          orderId: { type: 'string', format: 'uuid' },
          productId: { type: 'string', format: 'uuid' },
          productName: { type: 'string', example: 'Mechanical Keyboard' },
          unitPrice: { type: 'integer', description: 'Snapshot unit price in paise', example: 499900 },
          quantity: { type: 'integer', example: 2 },
        },
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          totalAmount: { type: 'integer', description: 'Total in paise', example: 999800 },
          status: {
            type: 'string',
            enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
            example: 'PENDING',
          },
          shippingName: { type: 'string', example: 'Alice Customer' },
          shippingPhone: { type: 'string', example: '9876543210' },
          addressLine: { type: 'string', example: '42 MG Road' },
          city: { type: 'string', example: 'Bengaluru' },
          state: { type: 'string', example: 'Karnataka' },
          postalCode: { type: 'string', example: '560001' },
          country: { type: 'string', example: 'India' },
          items: {
            type: 'array',
            items: { $ref: '#/components/schemas/OrderItem' },
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          200: {
            description: 'Service is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Service is healthy' },
                    data: {
                      type: 'object',
                      properties: {
                        status: { type: 'string', example: 'ok' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 100, example: 'Alice Customer' },
                  email: { type: 'string', format: 'email', example: 'alice@example.com' },
                  password: { type: 'string', minLength: 8, maxLength: 128, example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'User registered successfully' },
                    data: {
                      type: 'object',
                      properties: { user: { $ref: '#/components/schemas/User' } },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Validation failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          409: { description: 'Email already registered', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and receive a JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'alice@example.com' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Login successful' },
                    data: {
                      type: 'object',
                      properties: {
                        token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
                        user: { $ref: '#/components/schemas/User' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Validation failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Invalid credentials', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get currently authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Authenticated user retrieved',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Authenticated user retrieved' },
                    data: {
                      type: 'object',
                      properties: { user: { $ref: '#/components/schemas/User' } },
                    },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'List active products with pagination, search, and category filter',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Case-insensitive product name search' },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Case-insensitive exact category filter' },
          { name: 'minPrice', in: 'query', schema: { type: 'integer', minimum: 0 }, description: 'Minimum price in paise' },
          { name: 'maxPrice', in: 'query', schema: { type: 'integer', minimum: 0 }, description: 'Maximum price in paise' },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'price_asc', 'price_desc'], default: 'newest' } },
        ],
        responses: {
          200: {
            description: 'Products retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Products retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: {
                        products: {
                          type: 'array',
                          items: { $ref: '#/components/schemas/Product' },
                        },
                        pagination: { $ref: '#/components/schemas/Pagination' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Invalid query parameters', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Create a new product (ADMIN only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'description', 'price', 'category'],
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 150, example: 'Mechanical Keyboard' },
                  description: { type: 'string', minLength: 5, maxLength: 2000, example: 'Tactile wireless mechanical keyboard' },
                  price: { type: 'integer', minimum: 1, description: 'Price in paise', example: 499900 },
                  imageUrl: { type: 'string', format: 'uri', nullable: true, example: 'https://example.com/keyboard.jpg' },
                  stock: { type: 'integer', minimum: 0, default: 0, example: 25 },
                  category: { type: 'string', minLength: 2, maxLength: 100, example: 'Electronics' },
                  isActive: { type: 'boolean', default: true },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Product created successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Product created successfully' },
                    data: {
                      type: 'object',
                      properties: { product: { $ref: '#/components/schemas/Product' } },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Validation failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          403: { description: 'Forbidden (Admin only)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/products/upload': {
      post: {
        tags: ['Products'],
        summary: 'Upload product image to Cloudinary (ADMIN only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['image'],
                properties: {
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Image uploaded successfully, returns imageUrl' },
          400: { description: 'Invalid file type or size > 5MB' },
          401: { description: 'Unauthorized' },
          403: { description: 'Forbidden (Admin only)' },
        },
      },
    },
    '/api/products/{id}': {
      get: {
        tags: ['Products'],
        summary: 'Get active product details by ID',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: {
            description: 'Product retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Product retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: { product: { $ref: '#/components/schemas/Product' } },
                    },
                  },
                },
              },
            },
          },
          404: { description: 'Product not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      patch: {
        tags: ['Products'],
        summary: 'Update a product (ADMIN only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 150 },
                  description: { type: 'string', minLength: 5, maxLength: 2000 },
                  price: { type: 'integer', minimum: 1 },
                  imageUrl: { type: 'string', format: 'uri', nullable: true },
                  stock: { type: 'integer', minimum: 0 },
                  category: { type: 'string', minLength: 2, maxLength: 100 },
                  isActive: { type: 'boolean' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Product updated successfully' },
          400: { description: 'Validation failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          403: { description: 'Forbidden (Admin only)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Product not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Soft-delete a product by setting isActive to false (ADMIN only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: { description: 'Product deactivated successfully' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          403: { description: 'Forbidden (Admin only)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Product not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/cart': {
      get: {
        tags: ['Cart'],
        summary: "Get authenticated user's cart",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Cart retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Cart retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: { cart: { $ref: '#/components/schemas/Cart' } },
                    },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      delete: {
        tags: ['Cart'],
        summary: 'Clear entire cart',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Cart cleared successfully' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/cart/items': {
      post: {
        tags: ['Cart'],
        summary: 'Add product to cart',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['productId', 'quantity'],
                properties: {
                  productId: { type: 'string', format: 'uuid' },
                  quantity: { type: 'integer', minimum: 1, maximum: 100, example: 2 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Item added to cart' },
          400: { description: 'Insufficient stock or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Product not found or unavailable', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/cart/items/{productId}': {
      patch: {
        tags: ['Cart'],
        summary: 'Update quantity of a cart item',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'productId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['quantity'],
                properties: {
                  quantity: { type: 'integer', minimum: 1, maximum: 100, example: 3 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Cart item updated' },
          400: { description: 'Insufficient stock or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Item or product not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
      delete: {
        tags: ['Cart'],
        summary: 'Remove an item from the cart',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'productId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: { description: 'Item removed from cart' },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Item not found in cart', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/orders': {
      post: {
        tags: ['Orders'],
        summary: "Create an order from authenticated user's cart",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: [
                  'shippingName',
                  'shippingPhone',
                  'addressLine',
                  'city',
                  'state',
                  'postalCode',
                  'country',
                ],
                properties: {
                  shippingName: { type: 'string', minLength: 2, maxLength: 100, example: 'Alice Customer' },
                  shippingPhone: { type: 'string', minLength: 7, maxLength: 20, example: '9876543210' },
                  addressLine: { type: 'string', minLength: 5, maxLength: 255, example: '42 MG Road' },
                  city: { type: 'string', minLength: 2, maxLength: 100, example: 'Bengaluru' },
                  state: { type: 'string', minLength: 2, maxLength: 100, example: 'Karnataka' },
                  postalCode: { type: 'string', minLength: 3, maxLength: 20, example: '560001' },
                  country: { type: 'string', minLength: 2, maxLength: 100, example: 'India' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'Order placed successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Order placed successfully' },
                    data: {
                      type: 'object',
                      properties: { order: { $ref: '#/components/schemas/Order' } },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Empty cart, insufficient stock, or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/orders/my': {
      get: {
        tags: ['Orders'],
        summary: "Get authenticated user's orders",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Orders retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Orders retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: {
                        orders: {
                          type: 'array',
                          items: { $ref: '#/components/schemas/Order' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/orders/{id}': {
      get: {
        tags: ['Orders'],
        summary: 'Get order details (Order owner or ADMIN only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          200: {
            description: 'Order retrieved successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'Order retrieved successfully' },
                    data: {
                      type: 'object',
                      properties: { order: { $ref: '#/components/schemas/Order' } },
                    },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          403: { description: 'Forbidden (not owner or admin)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Order not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/orders/{id}/status': {
      patch: {
        tags: ['Orders'],
        summary: 'Update order status (ADMIN only). Restores stock when cancelled.',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
                    example: 'CONFIRMED',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Order status updated successfully' },
          400: { description: 'Invalid status transition or validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          401: { description: 'Unauthorized', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          403: { description: 'Forbidden (Admin only)', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          404: { description: 'Order not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'List all orders with pagination and status filter (ADMIN only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] } },
        ],
        responses: { 200: { description: 'All orders retrieved' }, 403: { description: 'Forbidden' } },
      },
    },
    '/api/orders/{id}/cancel': {
      patch: {
        tags: ['Orders'],
        summary: 'Self-cancel a PENDING order (Owner only) and restore stock',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Order cancelled' }, 400: { description: 'Only PENDING orders can be cancelled' } },
      },
    },
    '/api/products/{id}/reviews': {
      get: {
        tags: ['Products'],
        summary: 'List product reviews and average rating',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Reviews retrieved' } },
      },
      post: {
        tags: ['Products'],
        summary: 'Create or update a verified-purchase review',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rating', 'comment'],
                properties: {
                  rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                  comment: { type: 'string', minLength: 3, maxLength: 1000 },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Review saved' }, 403: { description: 'Verified purchase required' } },
      },
    },
    '/api/wishlist': {
      get: { tags: ['Wishlist'], summary: 'Get saved wishlist items', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Wishlist retrieved' } } },
      post: {
        tags: ['Wishlist'],
        summary: 'Add product to wishlist',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['productId'], properties: { productId: { type: 'string', format: 'uuid' } } } } } },
        responses: { 201: { description: 'Added to wishlist' } },
      },
    },
    '/api/wishlist/{productId}': {
      delete: {
        tags: ['Wishlist'],
        summary: 'Remove product from wishlist',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'productId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { 200: { description: 'Removed from wishlist' } },
      },
    },
    '/api/addresses': {
      get: { tags: ['Addresses'], summary: 'List saved shipping addresses', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Addresses retrieved' } } },
      post: { tags: ['Addresses'], summary: 'Create a saved shipping address', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Address saved' } } },
    },
    '/api/addresses/{id}': {
      patch: { tags: ['Addresses'], summary: 'Update saved address', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Address updated' } } },
      delete: { tags: ['Addresses'], summary: 'Delete saved address', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Address deleted' } } },
    },
    '/api/coupons/validate': {
      post: {
        tags: ['Coupons'],
        summary: 'Validate a promo code against cart or subtotal',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['code'], properties: { code: { type: 'string', example: 'SAVE10' }, subtotal: { type: 'integer' } } } } } },
        responses: { 200: { description: 'Coupon is valid' }, 400: { description: 'Invalid or expired coupon' } },
      },
    },
    '/api/coupons': {
      get: { tags: ['Coupons'], summary: 'List all coupons (ADMIN only)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Coupons retrieved' } } },
      post: { tags: ['Coupons'], summary: 'Create a promo coupon (ADMIN only)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Coupon created' } } },
    },
    '/api/coupons/{id}': {
      patch: { tags: ['Coupons'], summary: 'Update coupon (ADMIN only)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Coupon updated' } } },
      delete: { tags: ['Coupons'], summary: 'Delete coupon (ADMIN only)', security: [{ bearerAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { 200: { description: 'Coupon deleted' } } },
    },
    '/api/admin/analytics': {
      get: { tags: ['Admin'], summary: 'Sales, revenue, top products & low-stock analytics (ADMIN only)', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Analytics retrieved' } } },
    },
  },
};

module.exports = swaggerSpec;
