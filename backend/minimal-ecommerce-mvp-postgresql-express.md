# Minimal E-commerce Backend MVP

## Node.js + Express.js + PostgreSQL + Prisma

A practical MVP specification for building a minimal e-commerce REST
API.

## 1. Goal

Build a backend where: - Customers can register and log in. - Anyone can
browse active products. - Admins can create, update, and delete
products. - Logged-in customers can manage a cart. - Customers can place
orders and view their own order history. - Admins can update order
statuses.

### Out of scope for this MVP

-   Payment gateway integration
-   Coupons and discounts
-   Reviews and ratings
-   Wishlist
-   Shipping-provider integration
-   Returns and refunds
-   Multi-vendor support

For this first version, orders are created with `PENDING` status and
payment is not collected online. Do not mark an order as paid without a
verified payment integration.

## 2. Tech stack

  Technology             Purpose
  ---------------------- -----------------------------
  Node.js LTS            Runtime
  Express.js             REST API
  PostgreSQL             Relational database
  Prisma ORM             Schema, migrations, queries
  JWT (`jsonwebtoken`)   Authentication
  `bcryptjs`             Password hashing
  `zod`                  Request validation
  `dotenv`               Environment variables
  `helmet`               Security headers
  `cors`                 Cross-origin access
  `express-rate-limit`   Rate limiting
  `nodemon`              Development server

Use a currently supported Node.js LTS release and compatible package
versions.

## 3. Project structure

``` text
ecommerce-backend/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── config/
│   │   └── prisma.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── admin.middleware.js
│   │   ├── validate.middleware.js
│   │   └── error.middleware.js
│   ├── validators/
│   │   ├── auth.validator.js
│   │   ├── product.validator.js
│   │   └── order.validator.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── product.controller.js
│   │   ├── cart.controller.js
│   │   └── order.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── product.routes.js
│   │   ├── cart.routes.js
│   │   └── order.routes.js
│   ├── app.js
│   └── server.js
├── .env
├── .env.example
├── .gitignore
└── package.json
```

## 4. Initialize the project

``` bash
mkdir ecommerce-backend
cd ecommerce-backend
npm init -y

npm install express @prisma/client prisma dotenv bcryptjs jsonwebtoken zod cors helmet express-rate-limit
npm install --save-dev nodemon
```

Initialize Prisma for PostgreSQL:

``` bash
npx prisma init --datasource-provider postgresql
```

Add scripts to `package.json`:

``` json
{
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:generate": "prisma generate",
    "db:studio": "prisma studio"
  }
}
```

## 5. PostgreSQL database setup

Create a database:

``` sql
CREATE DATABASE ecommerce_db;
```

Set `.env`:

``` env
PORT=5000
NODE_ENV=development

DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/ecommerce_db?schema=public"

JWT_SECRET="replace_with_a_long_random_secret"
JWT_EXPIRES_IN="1d"

CLIENT_ORIGIN="http://localhost:3000"
```

Create `.env.example` with placeholder values. Add `.env` to
`.gitignore`; never commit real credentials.

## 6. Prisma database schema

Replace the contents of `prisma/schema.prisma` with:

``` prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  USER
  ADMIN
}

enum OrderStatus {
  PENDING
  CONFIRMED
  SHIPPED
  DELIVERED
  CANCELLED
}

model User {
  id        String   @id @default(uuid()) @db.Uuid
  name      String
  email     String   @unique
  password  String
  role      UserRole @default(USER)
  cart      Cart?
  orders    Order[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Product {
  id          String      @id @default(uuid()) @db.Uuid
  name        String
  description String?
  price       Int         // Price in paise; e.g. ₹499.00 = 49900
  imageUrl    String?
  stock       Int         @default(0)
  category    String?
  isActive    Boolean     @default(true)
  cartItems   CartItem[]
  orderItems  OrderItem[]
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt

  @@index([category])
  @@index([isActive])
}

model Cart {
  id        String     @id @default(uuid()) @db.Uuid
  userId    String     @unique @db.Uuid
  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items     CartItem[]
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model CartItem {
  id        String  @id @default(uuid()) @db.Uuid
  cartId    String  @db.Uuid
  productId String  @db.Uuid
  quantity  Int
  cart      Cart    @relation(fields: [cartId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id])

  @@unique([cartId, productId])
}

model Order {
  id              String      @id @default(uuid()) @db.Uuid
  userId          String      @db.Uuid
  user            User        @relation(fields: [userId], references: [id])
  totalAmount     Int         // Paise
  status          OrderStatus @default(PENDING)
  shippingName    String
  shippingPhone   String
  addressLine     String
  city            String
  state           String
  postalCode      String
  country         String      @default("India")
  items           OrderItem[]
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  @@index([userId, createdAt])
}

model OrderItem {
  id             String  @id @default(uuid()) @db.Uuid
  orderId        String  @db.Uuid
  productId      String  @db.Uuid
  productName    String  // Product name snapshot
  unitPrice      Int     // Paise; price snapshot
  quantity       Int
  order          Order   @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product        Product @relation(fields: [productId], references: [id])
}
```

Run the first migration:

``` bash
npx prisma migrate dev --name init
npx prisma generate
```

The database now has users, products, carts, cart items, orders, and
order items.

## 7. Prisma client

Create `src/config/prisma.js`:

``` js
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

module.exports = prisma;
```

## 8. API endpoints

Base URL: `/api`

### Authentication

  Method   Endpoint           Access          Description
  -------- ------------------ --------------- -----------------------
  POST     `/auth/register`   Public          Register user
  POST     `/auth/login`      Public          Login and receive JWT
  GET      `/auth/me`         Authenticated   Current user profile

Register request:

``` json
{
  "name": "Aman",
  "email": "aman@example.com",
  "password": "StrongPassword123"
}
```

Login request:

``` json
{
  "email": "aman@example.com",
  "password": "StrongPassword123"
}
```

### Products

  Method   Endpoint          Access   Description
  -------- ----------------- -------- ----------------------
  GET      `/products`       Public   List active products
  GET      `/products/:id`   Public   Product details
  POST     `/products`       Admin    Create product
  PATCH    `/products/:id`   Admin    Update product
  DELETE   `/products/:id`   Admin    Deactivate product

Support `page`, `limit`, `category`, and `search` query parameters.
Validate pagination limits and never expose inactive products through
public listing endpoints.

Create product request:

``` json
{
  "name": "Wireless Mouse",
  "description": "Ergonomic wireless mouse",
  "price": 79900,
  "stock": 50,
  "category": "Electronics",
  "imageUrl": "https://example.com/mouse.jpg"
}
```

`price` is in paise: `79900` means ₹799.00.

### Cart

  Method   Endpoint                   Access          Description
  -------- -------------------------- --------------- -------------------------
  GET      `/cart`                    Authenticated   Get current user's cart
  POST     `/cart/items`              Authenticated   Add product to cart
  PATCH    `/cart/items/:productId`   Authenticated   Update quantity
  DELETE   `/cart/items/:productId`   Authenticated   Remove item
  DELETE   `/cart`                    Authenticated   Clear cart

Add item request:

``` json
{
  "quantity": 2
}
```

Validate that quantity is a positive integer and that the product is
active and has sufficient stock. The cart belongs to the authenticated
user, never to a user ID supplied by the client.

### Orders

  Method   Endpoint               Access           Description
  -------- ---------------------- ---------------- ------------------------
  POST     `/orders`              Authenticated    Create order from cart
  GET      `/orders/my`           Authenticated    Current user's orders
  GET      `/orders/:id`          Owner or Admin   Order details
  PATCH    `/orders/:id/status`   Admin            Update order status

Create order request:

``` json
{
  "shippingName": "Aman Kumar",
  "shippingPhone": "9876543210",
  "addressLine": "12 MG Road",
  "city": "Lucknow",
  "state": "Uttar Pradesh",
  "postalCode": "226001",
  "country": "India"
}
```

Never accept `userId`, `totalAmount`, or product prices from the client.
Read product prices and quantities from the database and calculate the
total on the server.

## 9. Authentication middleware

Create `src/middleware/auth.middleware.js`:

``` js
const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  try {
    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

module.exports = authMiddleware;
```

Create `src/middleware/admin.middleware.js`:

``` js
function adminMiddleware(req, res, next) {
  if (req.user?.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Admin access required"
    });
  }

  next();
}

module.exports = adminMiddleware;
```

For sensitive operations, consider loading the user's current role from
the database instead of relying only on a role embedded in a long-lived
token. Keep token expiry short enough for the application's risk level.

## 10. Example authentication controller

Create `src/controllers/auth.controller.js`:

``` js
const prisma = require("../config/prisma");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: user
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() }
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
```

Important: validate request bodies with Zod before these controllers
run. Handle Prisma unique-constraint errors (`P2002`) as conflicts as
well, because checking first does not prevent simultaneous duplicate
registrations. Never allow public registration to set the role.

## 11. Express app setup

Create `src/app.js`:

``` js
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN
}));
app.use(express.json({ limit: "1mb" }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100
}));

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is running"
  });
});

// Mount routers here:
// app.use("/api/auth", authRoutes);
// app.use("/api/products", productRoutes);
// app.use("/api/cart", cartRoutes);
// app.use("/api/orders", orderRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

// Register centralized error middleware after routes.
app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Internal server error"
  });
});

module.exports = app;
```

Create `src/server.js`:

``` js
require("dotenv").config();

const app = require("./app");
const prisma = require("./config/prisma");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await prisma.$connect();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
}

startServer();

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  process.exit(0);
});
```

## 12. Important order creation logic

Order creation is the most important transactional operation in this
MVP.

Implement `POST /api/orders` in this sequence:

1.  Get the authenticated user's cart from PostgreSQL.
2.  Reject an empty cart.
3.  Start a Prisma transaction.
4.  Fetch current product records for all cart items.
5.  Verify every product is active and has sufficient stock.
6.  Calculate the total using integer paise values.
7.  Create the order and order-item snapshots.
8.  Decrement product stock.
9.  Clear the user's cart.
10. Commit the transaction and return the created order.

Use a transaction with suitable isolation and conditional stock updates
to prevent overselling when simultaneous orders compete for the last
units. If any step fails, roll back all related changes.

Snapshot `productName` and `unitPrice` in `OrderItem`; historical orders
should not change when a product is renamed or repriced.

## 13. API response convention

Success:

``` json
{
  "success": true,
  "message": "Products fetched successfully",
  "data": []
}
```

Error:

``` json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

Use HTTP status codes consistently: - `200`: successful request - `201`:
resource created - `400`: invalid request - `401`: authentication
required or invalid - `403`: insufficient permissions - `404`: resource
not found - `409`: conflict, such as duplicate email - `500`: unexpected
server error

Do not expose stack traces, SQL details, secrets, or password hashes in
API responses.

## 14. Implementation checklist

-   [ ] Create Express project.
-   [ ] Install dependencies.
-   [ ] Create PostgreSQL database.
-   [ ] Configure `.env`.
-   [ ] Create Prisma schema.
-   [ ] Run initial migration.
-   [ ] Configure Prisma client.
-   [ ] Implement registration and login.
-   [ ] Implement authentication and admin middleware.
-   [ ] Implement public product listing and details.
-   [ ] Implement admin product CRUD.
-   [ ] Implement cart APIs.
-   [ ] Implement transactional order creation.
-   [ ] Implement order history and admin status update.
-   [ ] Add Zod validation and centralized error handling.
-   [ ] Test endpoints with Postman or Bruno.

## 15. Testing and running

Start development server:

``` bash
npm run dev
```

Health check:

``` http
GET http://localhost:5000/api/health
```

Expected response:

``` json
{
  "success": true,
  "message": "API is running"
}
```

Useful Prisma commands:

``` bash
npx prisma migrate dev --name add_feature
npx prisma generate
npx prisma studio
```

For production deployments, apply committed migrations using:

``` bash
npx prisma migrate deploy
```

## 16. MVP acceptance criteria

The MVP is ready when:

-   A customer can register and log in.
-   A customer can browse active products.
-   An admin can create, edit, and deactivate products.
-   A customer can add, update, and remove cart items.
-   A customer can place an order from the cart.
-   Stock is checked and updated atomically during order creation.
-   A customer can only view their own orders.
-   An admin can update order statuses.
-   Invalid requests and unauthorized operations are rejected.
-   Secrets and sensitive user data are not exposed.

**Build in this order:** database and Prisma → authentication → products
→ cart → orders → validation and tests.
