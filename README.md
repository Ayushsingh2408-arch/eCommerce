# NovaCart — E-Commerce Shopping System

A complete, responsive web application implementing the **E-Commerce Shopping System Software Requirements Specification (SRS v1.1)**, engineered for **zero-configuration static deployment on GitHub Pages**.

> **Note on the SRS PDF:** Page 1 of the provided PDF carries a template cover sheet titled *"ATM SYSTEM"*, while Sections 1–5 (Pages 3–14) define the **E-Commerce Shopping System** requirements. This application implements every functional and non-functional requirement in Sections 3.2, 3.3, 3.4, and 4 of that specification.

---

## Implemented SRS Features

| SRS Section | Feature | Implementation |
| --- | --- | --- |
| **3.2.1** | Greetings & Home Page | Personalized hero greeting, category cards, featured & available catalogue, graceful error/retry view |
| **3.2.2** | User Registration | Validated registration form (name, email, 10-digit mobile, password), duplicate detection, simulated OTP verification (`482910`) |
| **3.2.3** | User Authentication | Customer & Admin sign-in via email or mobile + SHA-256 hashed password verification (`Web Crypto API`) |
| **3.2.4** | Product Browsing & Search | Keyword search, category filters, price cap, in-stock filter, sorting, and clear no-results state |
| **3.2.5** | Product Details | Name, image, description, price/MRP savings, SKU, brand, live stock count, unavailable product handling |
| **3.2.6** | Shopping Cart Management | Add, remove, update quantities, live subtotal/shipping/total math, stock limits, guest-to-user cart merge |
| **3.2.7** | Checkout & Order Placement | Contact & delivery address validation, stock verification, idempotent order creation, printable invoice |
| **3.2.8 / 4.4** | Payment Selection & Status | Supports **UPI, Credit Card, Debit Card, Net Banking, COD**; simulates Paid / Pending / Failed states; retry payment; never stores CVV/raw card numbers |
| **3.2.9** | Order History & Tracking | Customer-scoped order list, visual shipment progress stepper, status history log, customer order cancellation (restores stock) |
| **3.2.10** | Admin Product Management | Role-guarded add, edit, activate/deactivate, and delete product operations |
| **3.2.11** | Category & Inventory Management | Create/edit/delete categories (with product-assignment guard), low-stock alerts, inline stock updates |
| **3.2.12** | Admin Order Management | View all orders, filter by status, enforce valid status transitions (`Placed → Confirmed → Packed → Shipped → Out for Delivery → Delivered` or `Cancelled`) |
| **3.2.13** | Logout & Profile | Profile & saved address editor, safe session expiration handling, logout |

---

## Demo Accounts

- **Customer Account:** `ayush@student.edu` (or `9876543210`) / `Customer@123`
- **Administrator Account:** `admin@novacart.in` (or `9999999999`) / `Admin@123`

*(One-click demo fill buttons are also provided on the Sign In page.)*

---

## Local Development & Testing

```bash
npm install
npm run dev      # Start local dev server
npm test -- --run # Run Vitest unit tests
npm run build    # Build production bundle into ./dist
```

---

## Easy Deployment on GitHub Pages

This project uses `HashRouter` and relative asset paths (`base: './'` in `vite.config.js`), so it works out of the box on any `https://<username>.github.io/<repo-name>/` URL without custom server routing.

### Automatic Deployment via GitHub Actions (Recommended)

A ready-to-use workflow is included at `.github/workflows/deploy.yml`:

1. Create a new repository on GitHub (e.g. `ecommerce-shopping-system`).
2. Push this project to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: NovaCart E-Commerce Shopping System"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. In your GitHub repository, open **Settings → Pages**.
4. Under **Build and deployment → Source**, choose **GitHub Actions**.
5. GitHub Actions will automatically run tests, build `./dist`, and publish your site to `https://<your-username>.github.io/<your-repo>/`.
