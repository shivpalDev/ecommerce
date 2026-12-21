# Minimal E-commerce Backend MVP

A production-minded RESTful e-commerce backend built with **Node.js**, **Express.js**, **PostgreSQL**, and **Prisma ORM** (CommonJS).

## Features

- **Authentication & Authorization**: JWT-based authentication, `bcryptjs` password hashing, role-based access control (`USER` and `ADMIN`), protected admin routes.
- **Product Catalog**: Public paginated listing with search and category filtering, soft-delete (`isActive: false`), and admin CRUD.
- **Shopping Cart**: Per-user persistent cart with stock validation and quantity management.
- **Order Processing**: Server-side price & total calculation, PostgreSQL transactions with atomic stock decrement to prevent overselling, order ownership checks, and admin status transitions with automatic stock restoration on cancellation.
- **Security & Reliability**: Helmet security headers, environment-configured CORS, rate limiting, Zod request validation, and centralized Prisma/Express error handling.

## Tech Stack

- **Runtime**: Node.js (LTS), CommonJS
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma (`@prisma/client`)
- **Auth**: `jsonwebtoken`, `bcryptjs`
- **Validation**: `zod`
- **Security**: `helmet`, `cors`, `express-rate-limit`
- **Testing**: `jest`, `supertest`

## Installation

```bash
cd ecommerce-backend
npm install
```

## PostgreSQL Setup

1. Ensure PostgreSQL is installed and running locally.
2. Create the database:

```sql
CREATE DATABASE ecommerce_db;
```

## Environment Setup

Copy `.env.example` to `.env` and update the values with your local configuration:

```bash
cp .env.example .env
```

Required variables in `.env`:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:password@localhost:5432/ecommerce_db?schema=public"
JWT_SECRET="replace_with_long_random_secret"
JWT_EXPIRES_IN="1d"
CLIENT_ORIGIN="http://localhost:3000"

# Used by npm run db:seed
ADMIN_NAME="Store Admin"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="replace_with_strong_admin_password"
```

## Prisma Commands

Validate schema and generate Prisma Client:

```bash
npm run db:generate
```

Run database migrations:

```bash
npm run db:migrate
```

Open Prisma Studio (optional GUI):

```bash
npm run db:studio
```

## Admin Seed

Seed the initial admin account using the credentials configured in `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`):

```bash
npm run db:seed
```

Public registration (`POST /api/auth/register`) always creates `USER` accounts and never allows `ADMIN` registration.

## Running the Project

Development mode (with Nodemon):

```bash
npm run dev
```

Production mode:

```bash
npm start
```

Health check:

```
GET /health
```

Swagger API documentation:

- Interactive UI: `GET /api-docs`
- OpenAPI JSON spec: `GET /api-docs.json`

## Authentication

Protected endpoints require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

## API Endpoints

All responses follow a consistent format:

- **Success**: `{ "success": true, "message": "...", "data": { ... } }`
- **Error**: `{ "success": false, "message": "...", "errors": [] }`

### Auth

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register a new customer (`USER`) |
| POST | `/api/auth/login` | Public | Authenticate and receive JWT |
| GET | `/api/auth/me` | Authenticated | Get current user profile |

### Products

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/products` | Public | List active products (`page`, `limit`, `search`, `category`) |
| GET | `/api/products/:id` | Public | Get active product details |
| POST | `/api/products` | Admin | Create a product (`price` in integer paise) |
| PATCH | `/api/products/:id` | Admin | Update a product |
| DELETE | `/api/products/:id` | Admin | Soft-delete a product (`isActive = false`) |

### Cart

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/cart` | Authenticated | Get current user's cart with product details |
| POST | `/api/cart/items` | Authenticated | Add item `{ productId, quantity }` |
| PATCH | `/api/cart/items/:productId` | Authenticated | Update item `{ quantity }` |
| DELETE | `/api/cart/items/:productId` | Authenticated | Remove item from cart |
| DELETE | `/api/cart` | Authenticated | Clear entire cart |

### Orders

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/orders` | Authenticated | Place order from cart with shipping address |
| GET | `/api/orders/my` | Authenticated | List current user's orders |
| GET | `/api/orders/:id` | Owner or Admin | Get order details |
| PATCH | `/api/orders/:id/status` | Admin | Update order status (`PENDING` -> `CONFIRMED` -> `SHIPPED` -> `DELIVERED`, or `CANCELLED`) |

## Running Tests

```bash
npm test
```
