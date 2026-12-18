# HOUSE OF BORE
## Project Master Milestone & Development Progress Document

| Field | Details |
| :--- | :--- |
| **Project** | House Of Bore E-commerce Platform |
| **Document** | Master Project Milestone Tracker |
| **Version** | 1.0 |
| **Last Updated** | 18 December 2026 |
| **Development Status** | Backend foundation in progress |
| **Target Launch** | 2 January 2027 |
| **Technology** | React, Node.js, Express, PostgreSQL and Prisma |

---

## 1. PROJECT OVERVIEW

House Of Bore is an e-commerce platform designed to sell clothing, shoes, wearables, and accessories for men and women.

The platform will provide customers with a responsive online shopping experience and administrators with tools to manage products, inventory, orders, payments, and deliveries.

The system is being developed as two independent applications:
1. **Backend:** Node.js, Express, and PostgreSQL.
2. **Frontend:** React and Vite.

The backend uses Prisma ORM with JavaScript ES Modules.

### Repository Structure
- `house-of-bore-backend`
- `house-of-bore-frontend`

These will be maintained as separate GitHub repositories.

---

## 2. CONFIRMED PROJECT REQUIREMENTS

### 2.1 Customer Functionality
- Browse products without authentication.
- Browse product categories.
- View product details and available variants.
- Add products to a shopping cart.
- Maintain a guest shopping cart.
- Register and log in using email and password.
- Authenticate using Google.
- Email verification for email/password accounts.
- Both authentication methods access the same customer account.
- Merge guest cart into customer cart after authentication.
- Checkout only when authenticated.
- Select a delivery address.
- Pay using M-Pesa.
- View order history and order details.

### 2.2 Administrator Functionality
- Separate administrator authentication.
- Manage products and categories.
- Manage product variants.
- Manage inventory.
- Manage customer orders.
- Update order fulfilment statuses.
- Manage delivery zones and delivery charges.
- Track deliveries.
- Record Cash on Delivery payments.
- Manage store information and contact details.

### 2.3 Additional Functionality
- WhatsApp inquiry integration.
- Existing brand identity and logo retained.
- Mobile-first responsive storefront.
- Future support for additional payment methods.

### 2.4 Outstanding Client Dependencies
- M-Pesa production credentials and business setup.
- Confirmed delivery locations and fees.
- WhatsApp business number.
- Product catalogue, descriptions, and images.
- Store contact information.
- Hosting and domain configuration.
- Final pickup decision.

---

## 3. TECHNOLOGY STACK

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React |
| **Frontend tooling** | Vite |
| **Backend runtime** | Node.js |
| **Backend framework** | Express.js |
| **Language** | JavaScript ES Modules |
| **Database** | PostgreSQL |
| **ORM** | Prisma 7 |
| **PostgreSQL driver** | `pg` |
| **Prisma adapter** | `@prisma/adapter-pg` |
| **Authentication** | To be implemented |
| **Email** | To be implemented |
| **Google authentication** | To be implemented |
| **Payments** | M-Pesa Daraja |
| **Version control** | Git |
| **Remote repository** | GitHub |

### Development Environment
- **Operating system:** Windows 10.
- **Editor:** Visual Studio Code.
- **Node.js:** `24.14.0`.
- **npm:** `11.9.0`.
- **PostgreSQL:** Installed and configured.
- **Prisma:** `7.10.1`, as shown in the database connection error.
- **GitHub backend repository:** Created and successfully pushed.

---

## 4. DATABASE DESIGN

The database design was completed before implementation. It uses UUID primary keys, PostgreSQL `ENUM` types, `JSONB` for flexible data, `NUMERIC(12,2)` for financial values, and `TIMESTAMPTZ` for timestamps.

### 4.1 Database Entities
The current schema contains **21 models**.

| No. | Entity | Purpose |
| :--- | :--- | :--- |
| 1 | `Customer` | Customer accounts |
| 2 | `CustomerAuthentication` | Email and Google authentication identities |
| 3 | `CustomerAddress` | Customer delivery addresses |
| 4 | `EmailVerificationToken` | Email verification |
| 5 | `Admin` | Separate administrator accounts |
| 6 | `Category` | Product categories and hierarchy |
| 7 | `Product` | Product catalogue |
| 8 | `ProductVariant` | Size, colour, and other product variations |
| 9 | `ProductImage` | Product images |
| 10 | `Inventory` | Available stock |
| 11 | `InventoryMovement` | Stock movement history |
| 12 | `Cart` | Customer and guest carts |
| 13 | `CartItem` | Products in carts |
| 14 | `Order` | Customer orders |
| 15 | `OrderItem` | Historical purchased product information |
| 16 | `OrderStatusHistory` | Order status changes |
| 17 | `DeliveryZone` | Delivery locations and fees |
| 18 | `Delivery` | Delivery tracking |
| 19 | `Payment` | Payment attempts and transactions |
| 20 | `PaymentEvent` | Payment callback event tracking |
| 21 | `StoreSetting` | Store configuration |

### 4.2 Important Database Decisions

#### Authentication
- Customer authentication is separate from administrator authentication.
- Email/password and Google authentication share the same customer account.
- Account linking must be securely verified.

#### Product Variants
- Flexible `JSONB` attributes.
- Each variant has a unique SKU.
- Variants have independent inventory records.
- Product images belong to products.

#### Inventory
- Stock is deducted only after successful payment confirmation.
- No stock reservation.
- Adding products to a cart does not reserve stock.
- Starting M-Pesa checkout does not reserve stock.
- Failed payments do not affect inventory.
- Cash on Delivery stock is deducted only after the administrator confirms receipt of payment.
- Database transactions and row locking will prevent overselling.

#### Orders
- Orders preserve product and price snapshots.
- Delivery address is snapshotted.
- Delivery fee is snapshotted.
- Order status and payment status are separate.
- Customers cannot cancel their own orders.
- Administrators manage cancellations with reasons.

#### Payments
- Multiple payment attempts can belong to one order.
- M-Pesa callback events are tracked.
- Duplicate callbacks must not result in duplicate payments or stock deductions.

#### Delivery
- Delivery charges vary by location.
- One delivery record per order in the MVP.
- Delivery zone changes must not alter historical order charges.

---

## 5. DEVELOPMENT MILESTONES

### MILESTONE 1 — Requirements and project planning
**Status:** `COMPLETED`

**Activities:**
- Client requirements gathering.
- Functional requirements definition.
- Non-functional requirements identification.
- Technology selection.
- Project architecture planning.
- Outstanding client dependencies identification.

**Deliverable:**
- House Of Bore Software Requirements Specification (SRS), version 1.0.

### MILESTONE 2 — Database design
**Status:** `COMPLETED`

**Activities:**
- Entity identification.
- Relationship design.
- Authentication architecture.
- Product and variant modelling.
- Inventory design.
- Cart and checkout design.
- Order management design.
- Delivery design.
- Payment architecture.

**Deliverable:**
- House Of Bore Data Dictionary, version 1.0.

### MILESTONE 3 — Backend project initialization
**Status:** `COMPLETED`

**Activities:**
- Node.js project initialized.
- npm configured.
- JavaScript ES Modules enabled.
- Express installed.
- Environment configuration initialized.
- Prisma 7 installed.
- PostgreSQL adapter configured.

**Packages installed:**
- `express`
- `dotenv`
- `cors`
- `helmet`
- `@prisma/client`
- `@prisma/adapter-pg`
- `pg`
- `prisma`

### MILESTONE 4 — Prisma schema implementation
**Status:** `COMPLETED`

**Activities:**
- Customer and administrator models.
- Authentication models.
- Category and product models.
- Flexible product variants.
- Product images.
- Inventory and inventory movements.
- Guest and customer carts.
- Orders and order items.
- Order status history.
- Delivery zones and deliveries.
- Payments and callback events.
- Store settings.

**Verification:**
- Prisma formatting completed.
- Prisma schema validation succeeded.
- Prisma Client generation completed.

### MILESTONE 5 — PostgreSQL database creation
**Status:** `COMPLETED, SUBJECT TO FINAL RUNTIME VERIFICATION`

**Activities:**
- PostgreSQL database configured.
- Initial Prisma migration created and applied.
- Custom SQL migration created and applied.
- Migration status checked.

**Additional database constraints:**
- Non-negative available stock.
- Positive cart item quantities.
- Positive inventory movement quantities.
- Cart ownership validation.
- One active customer cart.
- One primary image per product.
- Case-insensitive customer email uniqueness.
- Singleton store settings.

> **Important implementation note:** The singleton store settings record must use the designated fixed UUID.

### MILESTONE 6 — Git and GitHub setup
**Status:** `COMPLETED`

**Activities:**
- Git initialized.
- Main branch created.
- `.gitignore` configured.
- GitHub remote connected.
- Initial project commit created.
- Initial push succeeded.

**Repository:** `house-of-bore-backend`

**Git practices going forward:**
- Meaningful commit messages.
- Never commit `.env`.
- Never commit `node_modules`.
- Keep Prisma schema and migrations under version control.
- Review staged changes before pushing.

### MILESTONE 7 — Express backend foundation
**Status:** `COMPLETED`

**Implemented files:**
```text
src/
├── config/
│   └── prisma.js
├── middleware/
│   ├── error.middleware.js
│   └── not-found.middleware.js
├── routes/
│   └── health.routes.js
├── app.js
└── server.js
```

**Activities:**
- Prisma PostgreSQL adapter configured.
- Express application initialized.
- Helmet security middleware added.
- CORS configured.
- JSON request parsing configured.
- Health endpoint implemented.
- Error handling middleware implemented.
- 404 middleware implemented.
- Server startup configuration implemented.

---

## 6. REMAINING DEVELOPMENT ROADMAP

The following milestones are planned and not yet completed.

### MILESTONE 8 — Backend standards and architecture
- Standard API response format.
- Centralized error handling.
- Request validation.
- Configuration management.
- Logging.
- Route organization.
- Service and controller architecture.

### MILESTONE 9 — Customer authentication
- Customer registration.
- Password hashing.
- Customer login.
- Logout.
- Authentication middleware.
- Email verification.
- Google Sign-In.
- Secure account linking.
- Guest cart merging.
- Password reset.

### MILESTONE 10 — Administrator authentication and authorization
- Separate administrator login.
- Password hashing.
- Administrator authentication middleware.
- Role and permission checks.
- Protected administrator routes.

### MILESTONE 11 — Product catalogue API
- Category management.
- Product creation and updating.
- Product activation and deactivation.
- Product variants.
- Product images.
- Product filtering.
- Search and pagination.
- Public product endpoints.

### MILESTONE 12 — Inventory management
- Inventory creation.
- Stock receiving.
- Stock adjustment.
- Inventory movement history.
- Stock availability checks.
- Transaction-safe stock deduction.

### MILESTONE 13 — Shopping cart
- Guest cart.
- Customer cart.
- Add item.
- Update quantity.
- Remove item.
- Calculate cart totals.
- Merge guest cart after authentication.
- Validate stock availability.

### MILESTONE 14 — Checkout and order management
- Authenticated checkout.
- Delivery address selection.
- Delivery zone identification.
- Delivery fee calculation.
- Backend price verification.
- Order creation.
- Order item snapshots.
- Order status history.
- Administrative order management.

### MILESTONE 15 — Payment integration
- M-Pesa Daraja sandbox setup.
- STK Push.
- Payment attempts.
- Callback endpoint.
- Callback validation.
- Idempotency.
- Payment reconciliation where required.
- Transaction-safe stock deduction.
- Cash on Delivery payment confirmation.

### MILESTONE 16 — Delivery management
- Delivery tracking.
- Delivery status updates.
- Tracking number management.
- Delivery administration.

### MILESTONE 17 — Store settings and notifications
- Store information management.
- Contact details.
- WhatsApp integration.
- Customer order notifications.
- Email notifications.
- Payment notifications.

### MILESTONE 18 — Frontend initialization
- React and Vite setup.
- Mobile-first architecture.
- Existing brand identity.
- Responsive layout.
- API integration.
- Reusable components.
- Routing and state management.

### MILESTONE 19 — Customer storefront
- Home page.
- Product catalogue.
- Category pages.
- Product details.
- Search and filters.
- Shopping cart.
- Customer registration and login.
- Customer account.
- Checkout.
- Order history.

### MILESTONE 20 — Administrator dashboard
- Dashboard overview.
- Product management.
- Category management.
- Inventory management.
- Customer management.
- Order management.
- Payment records.
- Delivery management.
- Store settings.

### MILESTONE 21 — Testing and quality assurance
- Unit tests.
- Integration tests.
- API tests.
- Authentication tests.
- Authorization tests.
- Cart and checkout tests.
- Payment callback tests.
- Inventory concurrency tests.
- Frontend testing.
- Security review.
- Responsive design testing.

### MILESTONE 22 — Deployment and launch
- Production environment configuration.
- Hosting setup.
- Domain configuration.
- HTTPS.
- PostgreSQL production database.
- Production M-Pesa credentials.
- Email service configuration.
- Database backup strategy.
- Logging and monitoring.
- Production testing.
- Client handover.

---

## 7. DEVELOPMENT RULES

The following rules govern the entire project.

1. Implement features incrementally.
2. Understand the database and backend architecture before building dependent frontend features.
3. Use controllers for HTTP handling and services for business logic.
4. Use validation before processing user input.
5. Never trust prices or totals supplied by the frontend.
6. Never expose secrets in source code.
7. Use database transactions for operations involving multiple related records.
8. Prevent duplicate payment processing.
9. Prevent overselling.
10. Never deduct stock before successful payment confirmation.
11. Test API endpoints using Postman before moving to dependent features.
12. Commit and push completed milestones to GitHub.
13. Update this document whenever a milestone is completed.
14. Do not add unnecessary functionality outside agreed requirements without discussing it first.

---

## 8. CURRENT PROJECT POSITION

- **Last completed milestone:** Git and GitHub setup.
- **Current milestone:** Express backend foundation.
- **Current blocking issue:** PostgreSQL connection configuration.
- **Next immediate task:** Resolve the PostgreSQL password/environment configuration issue and verify that the server only starts after a successful database query.
- **Next major development task:** Complete the backend foundation, standardize API responses, and establish the validation architecture.

---

## 9. PROJECT PROGRESS TRACKING

| Area | Current Status |
| :--- | :--- |
| Requirements and SRS | Completed |
| Database design | Completed |
| Prisma schema | Completed |
| PostgreSQL migrations | Applied; runtime verification pending |
| Git and GitHub | Completed |
| Express application | Implemented |
| Database connectivity | Needs fixing |
| Customer authentication | Not started |
| Administrator authentication | Not started |
| Product API | Not started |
| Inventory API | Not started |
| Cart and checkout | Not started |
| Payment integration | Not started |
| Delivery API | Not started |
| React frontend | Not started |
| Administrator dashboard | Not started |
| Testing | Not started |
| Deployment | Not started |

---

## 10. PROJECT HANDOVER / RESUMPTION INSTRUCTIONS

When continuing House Of Bore development:
1. Read this milestone document first.
2. Identify the latest completed milestone.
3. Check the current code and GitHub repository state.
4. Identify outstanding errors before implementing new features.
5. Continue from the next unfinished task.
6. Do not recreate completed work unless a correction is necessary.
7. Update this document after each major milestone.

**Current continuation point:**  
Fix the PostgreSQL connection and finish Milestone 7 before proceeding to API standards and customer authentication.

---

*END OF PROJECT MASTER MILESTONE DOCUMENT*