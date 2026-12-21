# OyeLeLo — E-commerce Frontend

A React + Vite storefront for the Minimal E-commerce Backend MVP.

## Features

- **Storefront**: Searchable, category-filtered, paginated product catalog (`GET /api/products`)
- **Product Details**: Full product view with stock badges and quantity selector (`GET /api/products/:id`)
- **Slide-over Shopping Bag**: Live cart drawer with quantity controls, item removal, and clear bag (`GET/POST/PATCH/DELETE /api/cart`)
- **Checkout & Orders**: Shipping address checkout (`POST /api/orders`) and order history (`GET /api/orders/my`)
- **Authentication**: Customer registration, JWT login, and session hydration (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`)
- **Admin Studio**: Create, edit, and soft-delete products, plus order status transitions (`CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`)

## Setup & Running

1. Install dependencies:
```bash
npm install
```

2. Configure environment (optional, defaults to `http://localhost:5000`):
```bash
cp .env.example .env
```

3. Start the backend server in `../backend` (`npm run dev`), then start the frontend on port `3000`:
```bash
npm run dev
```

Open `http://localhost:3000` in your browser.
