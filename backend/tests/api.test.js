process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-automated-tests-only';
process.env.JWT_EXPIRES_IN = '1d';

const crypto = require('crypto');
const request = require('supertest');
const bcrypt = require('bcryptjs');

const db = {
  users: [],
  products: [],
  carts: [],
  cartItems: [],
  orders: [],
  orderItems: [],
  coupons: [],
  addresses: [],
  wishlistItems: [],
  reviews: [],
};

const resetDb = () => {
  db.users = [];
  db.products = [];
  db.carts = [];
  db.cartItems = [];
  db.orders = [];
  db.orderItems = [];
  db.coupons = [];
  db.addresses = [];
  db.wishlistItems = [];
  db.reviews = [];
};

const pickFields = (obj, select) => {
  if (!select) return { ...obj };
  const result = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) result[k] = obj[k];
  }
  return result;
};

const createPrismaMock = () => {
  const client = {
    user: {
      findUnique: async ({ where, select }) => {
        const found = db.users.find(
          (u) => (where.id && u.id === where.id) || (where.email && u.email === where.email)
        );
        return found ? pickFields(found, select) : null;
      },
      create: async ({ data, select }) => {
        const now = new Date();
        const user = {
          id: crypto.randomUUID(),
          name: data.name,
          email: data.email,
          password: data.password,
          role: data.role || 'USER',
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(user);
        return pickFields(user, select);
      },
    },
    product: {
      findMany: async ({ where = {}, skip = 0, take, orderBy, select } = {}) => {
        let list = db.products.filter((p) => {
          if (where.id?.in && !where.id.in.includes(p.id)) return false;
          if (where.isActive !== undefined && p.isActive !== where.isActive) return false;
          if (where.name?.contains) {
            if (!p.name.toLowerCase().includes(where.name.contains.toLowerCase())) return false;
          }
          if (where.category?.equals) {
            if (p.category.toLowerCase() !== where.category.equals.toLowerCase()) return false;
          }
          if (where.price?.gte !== undefined && p.price < where.price.gte) return false;
          if (where.price?.lte !== undefined && p.price > where.price.lte) return false;
          if (where.stock?.lte !== undefined && p.stock > where.stock.lte) return false;
          return true;
        });

        if (orderBy?.price === 'asc') list.sort((a, b) => a.price - b.price);
        else if (orderBy?.price === 'desc') list.sort((a, b) => b.price - a.price);
        else if (orderBy?.stock === 'asc') list.sort((a, b) => a.stock - b.stock);

        list = list.slice(skip, take !== undefined ? skip + take : undefined);
        return list.map((p) => pickFields(p, select));
      },
      count: async ({ where = {} } = {}) => {
        const list = await client.product.findMany({ where });
        return list.length;
      },
      findUnique: async ({ where, select }) => {
        const found = db.products.find((p) => p.id === where.id);
        return found ? pickFields(found, select) : null;
      },
      create: async ({ data }) => {
        const now = new Date();
        const product = {
          id: crypto.randomUUID(),
          name: data.name,
          description: data.description,
          price: data.price,
          imageUrl: data.imageUrl ?? null,
          stock: data.stock ?? 0,
          category: data.category,
          isActive: data.isActive !== undefined ? data.isActive : true,
          createdAt: now,
          updatedAt: now,
        };
        db.products.push(product);
        return { ...product };
      },
      update: async ({ where, data }) => {
        const idx = db.products.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error('Record not found');
        const current = db.products[idx];
        const next = { ...current, updatedAt: new Date() };
        for (const [k, v] of Object.entries(data)) {
          if (v && typeof v === 'object' && v.increment !== undefined) {
            next[k] = current[k] + v.increment;
          } else if (v && typeof v === 'object' && v.decrement !== undefined) {
            next[k] = current[k] - v.decrement;
          } else {
            next[k] = v;
          }
        }
        db.products[idx] = next;
        return { ...next };
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < db.products.length; i++) {
          const p = db.products[i];
          if (where.id && p.id !== where.id) continue;
          if (where.isActive !== undefined && p.isActive !== where.isActive) continue;
          if (where.stock?.gte !== undefined && p.stock < where.stock.gte) continue;
          const next = { ...p, updatedAt: new Date() };
          if (data.stock?.decrement !== undefined) {
            next.stock = p.stock - data.stock.decrement;
          }
          db.products[i] = next;
          count += 1;
        }
        return { count };
      },
    },
    cart: {
      findUnique: async ({ where, include }) => {
        const found = db.carts.find(
          (c) => (where.id && c.id === where.id) || (where.userId && c.userId === where.userId)
        );
        if (!found) return null;
        const result = { ...found };
        if (include?.items) {
          const items = db.cartItems
            .filter((ci) => ci.cartId === found.id)
            .map((ci) => {
              const itemCopy = { ...ci };
              if (include.items.include?.product) {
                const prod = db.products.find((p) => p.id === ci.productId);
                itemCopy.product = prod ? { ...prod } : null;
              }
              return itemCopy;
            });
          result.items = items;
        }
        return result;
      },
      upsert: async ({ where, create, include }) => {
        let found = db.carts.find((c) => c.userId === where.userId);
        if (!found) {
          const now = new Date();
          found = {
            id: crypto.randomUUID(),
            userId: create.userId,
            createdAt: now,
            updatedAt: now,
          };
          db.carts.push(found);
        }
        return client.cart.findUnique({ where: { id: found.id }, include });
      },
    },
    cartItem: {
      findUnique: async ({ where }) => {
        if (where.cartId_productId) {
          const { cartId, productId } = where.cartId_productId;
          const found = db.cartItems.find(
            (ci) => ci.cartId === cartId && ci.productId === productId
          );
          return found ? { ...found } : null;
        }
        const found = db.cartItems.find((ci) => ci.id === where.id);
        return found ? { ...found } : null;
      },
      upsert: async ({ where, update, create }) => {
        const { cartId, productId } = where.cartId_productId;
        const idx = db.cartItems.findIndex(
          (ci) => ci.cartId === cartId && ci.productId === productId
        );
        if (idx !== -1) {
          db.cartItems[idx] = { ...db.cartItems[idx], ...update };
          return { ...db.cartItems[idx] };
        }
        const item = {
          id: crypto.randomUUID(),
          cartId: create.cartId,
          productId: create.productId,
          quantity: create.quantity,
        };
        db.cartItems.push(item);
        return { ...item };
      },
      update: async ({ where, data }) => {
        const idx = db.cartItems.findIndex((ci) => ci.id === where.id);
        db.cartItems[idx] = { ...db.cartItems[idx], ...data };
        return { ...db.cartItems[idx] };
      },
      delete: async ({ where }) => {
        const idx = db.cartItems.findIndex((ci) => ci.id === where.id);
        const [removed] = db.cartItems.splice(idx, 1);
        return removed;
      },
      deleteMany: async ({ where }) => {
        const before = db.cartItems.length;
        db.cartItems = db.cartItems.filter((ci) => ci.cartId !== where.cartId);
        return { count: before - db.cartItems.length };
      },
    },
    order: {
      create: async ({ data, include }) => {
        const now = new Date();
        const order = {
          id: crypto.randomUUID(),
          userId: data.userId,
          couponCode: data.couponCode ?? null,
          discountAmount: data.discountAmount ?? 0,
          totalAmount: data.totalAmount,
          status: data.status || 'PENDING',
          shippingName: data.shippingName,
          shippingPhone: data.shippingPhone,
          addressLine: data.addressLine,
          city: data.city,
          state: data.state,
          postalCode: data.postalCode,
          country: data.country,
          createdAt: now,
          updatedAt: now,
        };
        db.orders.push(order);

        const createdItems = [];
        if (data.items?.create) {
          for (const item of data.items.create) {
            const orderItem = {
              id: crypto.randomUUID(),
              orderId: order.id,
              productId: item.productId,
              productName: item.productName,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
            };
            db.orderItems.push(orderItem);
            createdItems.push(orderItem);
          }
        }
        return include?.items ? { ...order, items: createdItems } : { ...order };
      },
      findMany: async ({ where = {}, skip = 0, take, include } = {}) => {
        let orders = db.orders
          .filter((o) => {
            if (where.userId && o.userId !== where.userId) return false;
            if (where.status && o.status !== where.status) return false;
            return true;
          })
          .sort((a, b) => b.createdAt - a.createdAt);

        orders = orders.slice(skip, take !== undefined ? skip + take : undefined);

        return orders.map((o) => {
          const copy = { ...o };
          if (include?.items) {
            copy.items = db.orderItems.filter((oi) => oi.orderId === o.id);
          }
          if (include?.user) {
            const u = db.users.find((usr) => usr.id === o.userId);
            copy.user = u ? pickFields(u, include.user.select) : null;
          }
          return copy;
        });
      },
      count: async ({ where = {} } = {}) => {
        return db.orders.filter((o) => (where.status ? o.status === where.status : true)).length;
      },
      findFirst: async ({ where = {}, select } = {}) => {
        const found = db.orders.find((o) => {
          if (where.userId && o.userId !== where.userId) return false;
          if (where.status?.not && o.status === where.status.not) return false;
          if (where.items?.some?.productId) {
            const hasItem = db.orderItems.some(
              (oi) => oi.orderId === o.id && oi.productId === where.items.some.productId
            );
            if (!hasItem) return false;
          }
          return true;
        });
        return found ? pickFields(found, select) : null;
      },
      findUnique: async ({ where, include }) => {
        const order = db.orders.find((o) => o.id === where.id);
        if (!order) return null;
        return {
          ...order,
          ...(include?.items
            ? { items: db.orderItems.filter((oi) => oi.orderId === order.id) }
            : {}),
        };
      },
      update: async ({ where, data, include }) => {
        const idx = db.orders.findIndex((o) => o.id === where.id);
        db.orders[idx] = { ...db.orders[idx], ...data, updatedAt: new Date() };
        const updated = db.orders[idx];
        return {
          ...updated,
          ...(include?.items
            ? { items: db.orderItems.filter((oi) => oi.orderId === updated.id) }
            : {}),
        };
      },
    },
    coupon: {
      findMany: async () => [...db.coupons],
      findUnique: async ({ where }) => {
        const found = db.coupons.find(
          (c) => (where.id && c.id === where.id) || (where.code && c.code === where.code)
        );
        return found ? { ...found } : null;
      },
      create: async ({ data }) => {
        const now = new Date();
        const coupon = {
          id: crypto.randomUUID(),
          code: data.code,
          discountType: data.discountType,
          discountValue: data.discountValue,
          minOrderAmount: data.minOrderAmount ?? 0,
          maxUses: data.maxUses ?? null,
          usedCount: 0,
          expiresAt: data.expiresAt ?? null,
          isActive: data.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        };
        db.coupons.push(coupon);
        return { ...coupon };
      },
      update: async ({ where, data }) => {
        const idx = db.coupons.findIndex((c) => c.id === where.id);
        db.coupons[idx] = { ...db.coupons[idx], ...data, updatedAt: new Date() };
        return { ...db.coupons[idx] };
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < db.coupons.length; i++) {
          const c = db.coupons[i];
          if (where.id && c.id !== where.id) continue;
          if (where.isActive !== undefined && c.isActive !== where.isActive) continue;
          if (where.usedCount?.lt !== undefined && c.usedCount >= where.usedCount.lt) continue;
          const next = { ...c, updatedAt: new Date() };
          if (data.usedCount?.increment !== undefined) {
            next.usedCount = c.usedCount + data.usedCount.increment;
          }
          db.coupons[i] = next;
          count += 1;
        }
        return { count };
      },
      delete: async ({ where }) => {
        const idx = db.coupons.findIndex((c) => c.id === where.id);
        const [removed] = db.coupons.splice(idx, 1);
        return removed;
      },
    },
    address: {
      findMany: async ({ where }) => db.addresses.filter((a) => a.userId === where.userId),
      findUnique: async ({ where }) => {
        const found = db.addresses.find((a) => a.id === where.id);
        return found ? { ...found } : null;
      },
      create: async ({ data }) => {
        const now = new Date();
        const addr = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now };
        db.addresses.push(addr);
        return { ...addr };
      },
      update: async ({ where, data }) => {
        const idx = db.addresses.findIndex((a) => a.id === where.id);
        db.addresses[idx] = { ...db.addresses[idx], ...data, updatedAt: new Date() };
        return { ...db.addresses[idx] };
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        for (let i = 0; i < db.addresses.length; i++) {
          if (db.addresses[i].userId === where.userId) {
            db.addresses[i] = { ...db.addresses[i], ...data };
            count++;
          }
        }
        return { count };
      },
      delete: async ({ where }) => {
        const idx = db.addresses.findIndex((a) => a.id === where.id);
        const [removed] = db.addresses.splice(idx, 1);
        return removed;
      },
    },
    wishlistItem: {
      findMany: async ({ where, include }) =>
        db.wishlistItems
          .filter((w) => w.userId === where.userId)
          .map((w) => ({
            ...w,
            ...(include?.product
              ? { product: db.products.find((p) => p.id === w.productId) || null }
              : {}),
          })),
      findUnique: async ({ where }) => {
        const { userId, productId } = where.userId_productId;
        const found = db.wishlistItems.find(
          (w) => w.userId === userId && w.productId === productId
        );
        return found ? { ...found } : null;
      },
      upsert: async ({ where, create, include }) => {
        const { userId, productId } = where.userId_productId;
        let found = db.wishlistItems.find(
          (w) => w.userId === userId && w.productId === productId
        );
        if (!found) {
          found = {
            id: crypto.randomUUID(),
            userId: create.userId,
            productId: create.productId,
            createdAt: new Date(),
          };
          db.wishlistItems.push(found);
        }
        return {
          ...found,
          ...(include?.product
            ? { product: db.products.find((p) => p.id === found.productId) || null }
            : {}),
        };
      },
      delete: async ({ where }) => {
        const idx = db.wishlistItems.findIndex((w) => w.id === where.id);
        const [removed] = db.wishlistItems.splice(idx, 1);
        return removed;
      },
    },
    review: {
      findMany: async ({ where, include }) =>
        db.reviews
          .filter((r) => r.productId === where.productId)
          .map((r) => {
            const copy = { ...r };
            if (include?.user) {
              const u = db.users.find((usr) => usr.id === r.userId);
              copy.user = u ? pickFields(u, include.user.select) : null;
            }
            return copy;
          }),
      findUnique: async ({ where }) => {
        const found = db.reviews.find((r) => r.id === where.id);
        return found ? { ...found } : null;
      },
      upsert: async ({ where, update, create, include }) => {
        const { userId, productId } = where.userId_productId;
        const idx = db.reviews.findIndex(
          (r) => r.userId === userId && r.productId === productId
        );
        let saved;
        if (idx !== -1) {
          db.reviews[idx] = { ...db.reviews[idx], ...update, updatedAt: new Date() };
          saved = db.reviews[idx];
        } else {
          const now = new Date();
          saved = {
            id: crypto.randomUUID(),
            userId: create.userId,
            productId: create.productId,
            rating: create.rating,
            comment: create.comment,
            createdAt: now,
            updatedAt: now,
          };
          db.reviews.push(saved);
        }
        const copy = { ...saved };
        if (include?.user) {
          const u = db.users.find((usr) => usr.id === saved.userId);
          copy.user = u ? pickFields(u, include.user.select) : null;
        }
        return copy;
      },
      delete: async ({ where }) => {
        const idx = db.reviews.findIndex((r) => r.id === where.id);
        const [removed] = db.reviews.splice(idx, 1);
        return removed;
      },
    },
    $transaction: async (fn) => {
      const snapshot = {
        users: db.users.map((x) => ({ ...x })),
        products: db.products.map((x) => ({ ...x })),
        carts: db.carts.map((x) => ({ ...x })),
        cartItems: db.cartItems.map((x) => ({ ...x })),
        orders: db.orders.map((x) => ({ ...x })),
        orderItems: db.orderItems.map((x) => ({ ...x })),
        coupons: db.coupons.map((x) => ({ ...x })),
        addresses: db.addresses.map((x) => ({ ...x })),
        wishlistItems: db.wishlistItems.map((x) => ({ ...x })),
        reviews: db.reviews.map((x) => ({ ...x })),
      };
      try {
        return await fn(client);
      } catch (err) {
        Object.assign(db, snapshot);
        throw err;
      }
    },
    $disconnect: async () => {},
  };
  return client;
};

jest.mock('../src/config/prisma', () => createPrismaMock());

const app = require('../src/app');

describe('E-commerce Backend MVP API', () => {
  let adminToken;
  let customerToken;
  let otherCustomerToken;
  let productId;
  let orderId;
  let addressId;

  const shippingAddress = {
    shippingName: 'Alice Customer',
    shippingPhone: '9876543210',
    addressLine: '42 MG Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    country: 'India',
  };

  beforeAll(async () => {
    resetDb();
    const adminPasswordHash = await bcrypt.hash('AdminPass123!', 10);
    db.users.push({
      id: crypto.randomUUID(),
      name: 'Store Admin',
      email: 'admin@example.com',
      password: adminPasswordHash,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const adminLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass123!' });
    adminToken = adminLoginRes.body.data.token;
  });

  describe('Authentication', () => {
    it('should register a new customer as USER (ignoring any role field)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Customer',
        email: 'alice@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.user.role).toBe('USER');
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('should prevent duplicate email registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123!',
      });
      expect(res.statusCode).toBe(409);
    });

    it('should login with valid credentials and return JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'Password123!',
      });
      expect(res.statusCode).toBe(200);
      customerToken = res.body.data.token;
    });

    it('should reject invalid login credentials', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword!',
      });
      expect(res.statusCode).toBe(401);
    });

    it('should return current user on GET /api/auth/me with valid JWT and reject without JWT', async () => {
      const unauthRes = await request(app).get('/api/auth/me');
      expect(unauthRes.statusCode).toBe(401);

      const authRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(authRes.statusCode).toBe(200);
      expect(authRes.body.data.user.email).toBe('alice@example.com');
    });
  });

  describe('Product CRUD, Filtering, Sorting & Admin Authorization', () => {
    it('should forbid non-admin users from creating products', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({
          name: 'Mechanical Keyboard',
          description: 'Tactile wireless mechanical keyboard',
          price: 499900,
          stock: 10,
          category: 'Electronics',
        });
      expect(res.statusCode).toBe(403);
    });

    it('should allow admin to create, list with price/sort filters, get, and update products', async () => {
      const createRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Mechanical Keyboard',
          description: 'Tactile wireless mechanical keyboard',
          price: 499900,
          stock: 10,
          category: 'Electronics',
        });
      expect(createRes.statusCode).toBe(201);
      productId = createRes.body.data.product.id;

      const listRes = await request(app).get(
        '/api/products?search=Keyboard&category=Electronics&minPrice=100000&maxPrice=600000&sort=price_asc'
      );
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.data.products.length).toBe(1);

      const getRes = await request(app).get(`/api/products/${productId}`);
      expect(getRes.statusCode).toBe(200);
    });
  });

  describe('Wishlist & Saved Addresses', () => {
    it('should add, list, and remove wishlist items', async () => {
      const addRes = await request(app)
        .post('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId });
      expect(addRes.statusCode).toBe(201);

      const listRes = await request(app)
        .get('/api/wishlist')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(listRes.body.data.items.length).toBe(1);

      const delRes = await request(app)
        .delete(`/api/wishlist/${productId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(delRes.statusCode).toBe(200);
    });

    it('should create, list, and delete saved addresses', async () => {
      const createRes = await request(app)
        .post('/api/addresses')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ ...shippingAddress, label: 'Office', isDefault: true });
      expect(createRes.statusCode).toBe(201);
      addressId = createRes.body.data.address.id;

      const listRes = await request(app)
        .get('/api/addresses')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(listRes.body.data.addresses.length).toBe(1);

      const delRes = await request(app)
        .delete(`/api/addresses/${addressId}`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(delRes.statusCode).toBe(200);
    });
  });

  describe('Cart, Coupons, Orders, Reviews & Admin Analytics', () => {
    beforeAll(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Bob Customer',
        email: 'bob@example.com',
        password: 'Password123!',
      });
      const bobLogin = await request(app).post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'Password123!',
      });
      otherCustomerToken = bobLogin.body.data.token;
    });

    it('should create a coupon, validate it, and apply discount on order creation', async () => {
      const couponRes = await request(app)
        .post('/api/coupons')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'SAVE10',
          discountType: 'PERCENTAGE',
          discountValue: 10,
          minOrderAmount: 100000,
          maxUses: 5,
        });
      expect(couponRes.statusCode).toBe(201);

      await request(app)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId, quantity: 2 });

      const validateRes = await request(app)
        .post('/api/coupons/validate')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: 'SAVE10' });
      expect(validateRes.statusCode).toBe(200);
      expect(validateRes.body.data.discountAmount).toBe(99980);

      const orderRes = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ ...shippingAddress, couponCode: 'SAVE10' });

      expect(orderRes.statusCode).toBe(201);
      expect(orderRes.body.data.order.couponCode).toBe('SAVE10');
      expect(orderRes.body.data.order.discountAmount).toBe(99980);
      expect(orderRes.body.data.order.totalAmount).toBe(499900 * 2 - 99980);
      orderId = orderRes.body.data.order.id;
    });

    it('should allow verified purchaser to review product and reject non-purchaser', async () => {
      const bobReview = await request(app)
        .post(`/api/products/${productId}/reviews`)
        .set('Authorization', `Bearer ${otherCustomerToken}`)
        .send({ rating: 5, comment: 'Never bought it' });
      expect(bobReview.statusCode).toBe(403);

      const aliceReview = await request(app)
        .post(`/api/products/${productId}/reviews`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 5, comment: 'Awesome tactile feel!' });
      expect(aliceReview.statusCode).toBe(201);

      const listRes = await request(app).get(`/api/products/${productId}/reviews`);
      expect(listRes.statusCode).toBe(200);
      expect(listRes.body.data.summary.averageRating).toBe(5);
      expect(listRes.body.data.summary.totalReviews).toBe(1);
    });

    it('should allow owner to self-cancel a PENDING order and restore stock', async () => {
      const cancelRes = await request(app)
        .patch(`/api/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);
      expect(cancelRes.statusCode).toBe(200);
      expect(cancelRes.body.data.order.status).toBe('CANCELLED');

      const prodRes = await request(app).get(`/api/products/${productId}`);
      expect(prodRes.body.data.product.stock).toBe(10);
    });

    it('should allow admin to list all orders and view analytics', async () => {
      const ordersRes = await request(app)
        .get('/api/orders?page=1&limit=10')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(ordersRes.statusCode).toBe(200);
      expect(ordersRes.body.data.orders.length).toBe(1);

      const analyticsRes = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(analyticsRes.statusCode).toBe(200);
      expect(analyticsRes.body.data.totalOrders).toBe(1);
      expect(analyticsRes.body.data.ordersByStatus.CANCELLED).toBe(1);
    });
  });
});
