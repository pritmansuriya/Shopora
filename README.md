# 🛍️ Shopora – MERN Stack E-Commerce Platform

Shopora is a modern, full-stack e-commerce platform built using the MERN stack (MongoDB, Express.js, React.js, and Node.js). It provides a seamless online shopping experience for customers and a powerful admin dashboard for managing products, customers, orders, and store operations.

## 🌐 Live Demo

- **Customer Website:** https://shopora-user.vercel.app/
- **Admin Panel:** https://shopora-admin-fuyhcd4w9-prit23.vercel.app
- **Backend API:** https://shopora-api-g3bn.onrender.com

## ✨ Features

### 👤 Customer Website
- User registration and secure login.
- Browse and search products.
- Product categories and product details.
- Shopping cart management.
- Wishlist functionality.
- Product reviews and 1–5 star ratings.
- Product review photo uploads.
- Verified purchase badges.
- User profile management.
- Secure checkout process.
- Coupon and discount functionality.
- Cash on Delivery (COD) payment option.
- Order placement and order history.
- Order tracking with status timeline.
- Order notifications.
- Responsive and modern user interface.

### 🔐 Admin Dashboard
- Separate admin authentication.
- Admin dashboard with store statistics.
- Product management (Create, Read, Update, Delete).
- Product image uploads using Cloudinary.
- Product category and inventory management.
- New arrivals management.
- Customer management.
- Order management.
- Update order statuses.
- Revenue and sales monitoring.
- Coupon management.
- Product review moderation.
- Admin notifications.
- Store settings management.

### 🔒 Security
- JWT-based authentication.
- Separate User and Admin authentication.
- HTTP-only authentication cookies.
- Password hashing using bcrypt.
- Protected API routes.
- Role-based access control.
- CORS configuration.
- Helmet security middleware.
- Express rate limiting.
- Input validation using Zod.

## 🛠️ Tech Stack

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- Axios
- React Router DOM
- React Hot Toast

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- Bcrypt.js
- Multer
- Cloudinary
- Cookie Parser
- Helmet
- Zod

### Deployment
- Vercel – Frontend and Admin Panel
- Render – Backend API
- MongoDB Atlas – Database

## 📁 Project Structure

```text
Shopora/
│
├── user/                    # Customer Frontend
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── api.js
│   │   └── App.jsx
│   └── package.json
│
├── admin/                   # Admin Dashboard
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── api.js
│   │   └── App.jsx
│   └── package.json
│
└── server/                  # Backend API
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    ├── uploads/
    ├── server.js
    └── package.json
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Shopora
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the server folder:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_jwt_secret
USER_JWT_SECRET=your_user_jwt_secret
ADMIN_JWT_SECRET=your_admin_jwt_secret

CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

```

Add any other environment variables required by your email, payment, or application configuration.

Start the backend:

```bash
npm run dev
```

Backend runs at:

```text
http://localhost:5000
```

### 3. Customer Frontend Setup

Open another terminal:

```bash
cd user
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the customer website:

```bash
npm run dev
```

Customer website runs at:

```text
http://localhost:5173
```

### 4. Admin Panel Setup

Open another terminal:

```bash
cd admin
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the admin panel:

```bash
npm run dev
```

Admin panel runs at:

```text
http://localhost:5174
```

## 🔑 Authentication

Shopora provides two separate authentication systems:

**Customer Authentication**
- Customer registration and login.
- Secure JWT authentication.
- HTTP-only cookies.
- Protected customer routes.

**Admin Authentication**
- Separate admin login.
- Role-based authorization.
- Protected admin dashboard.
- Secure admin session management.

Admin accounts should be created securely with a hashed password and the appropriate admin role.

## 🛒 Order Management

Shopora provides a complete order management workflow:

1. Customer adds products to the cart.
2. Customer applies an available coupon.
3. Customer enters delivery details.
4. Customer selects a payment method.
5. Order is created and inventory is updated.
6. Customer receives an order notification.
7. Admin manages and updates order status.
8. Customer tracks order progress.

Order statuses include:
- Pending
- Confirmed
- Shipped
- Delivered
- Cancelled

## 🚀 Deployment

### Frontend Deployment
Deploy the `user` and `admin` folders separately using Vercel.

Configure:

```env
VITE_API_URL=https://your-backend-url.onrender.com/api
```

### Backend Deployment
Deploy the `server` folder using Render.

Configure production environment variables, including:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=your_production_mongodb_uri
CLIENT_URL=your_user_frontend_url
ADMIN_URL=your_admin_frontend_url
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=Shopora <orders@your-verified-domain.com>
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Configure CORS to allow both deployed frontend origins and enable credentials.
Verify the sender domain in Resend before using it for customer order emails.

For cross-site authentication cookies in production, use:
- `httpOnly: true`
- `secure: true`
- `sameSite: "none"`

## 🔐 Environment Variable Security

- Never upload `.env` files to GitHub.
- Never expose JWT secrets or database credentials.
- Keep production credentials inside Render and Vercel environment settings.
- Use `.env.example` to document required variables without including real secrets.

## 📌 Future Enhancements

- Online payments integration.
- Advanced product filtering and sorting.
- Sales analytics and reports.
- Product recommendations.
- Advanced inventory management.
- Improved shipping integration.

## 👨‍💻 Developer

**Prit Mansuriya**

Full Stack Web Developer

- GitHub: https://github.com/pritmansuriya
- Portfolio: https://prit-portfolio-gray.vercel.app

## 📄 License

This project is developed for learning and portfolio purposes.

---

⭐ If you like this project, consider giving it a star on GitHub!

**Shopora – Your Shopping, Simplified.**
