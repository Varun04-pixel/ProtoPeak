# ▲ ProtoPeak

![App Screenshot](./assets/protopeak.png)

A full-stack prototype discovery and proof-of-work ecosystem connecting student startup builders with early-stage investors and partner companies.

## 👤 Team Members

* **Sadhana**
* **Shrusti**
* **Syed Zaki**
* **Varun**

## Key Features

* **Role-Based Access Control (RBAC):** Supports **Startup**, **Investor**, and **Company** accounts with strict permissions (`403` guards on restricted write endpoints and 1:1 startup ownership per startup account).
* **Discover Portal:** Filter prototypes by keyword, sector, and stage, with a full-detail modal displaying team rosters and lead roles.
* **Community Feed:** Publish **Milestone**, **Hiring**, and **Prototype Update** posts with startup search, filter pills, likes, and role-badged comments.
* **AI Assistant Widget:** Built-in `ChatWidget` backed by `/api/ai/chat` using an OpenAI-compatible chat completions endpoint (configured for Groq).

## 🛠️ Tech Stack

* **Frontend:** React, Vite, Tailwind CSS
* **Backend:** Node.js, Express, JWT (`jsonwebtoken`), `bcryptjs`, `express-rate-limit`
* **Database:** MongoDB & Mongoose (with sparse unique indexes for multi-role accounts)
* **Deployment:** Vercel (Frontend SPA) & Render (Backend API)

## ⚙️ Installation & Setup (Local)

```bash
# 1. Clone the repository
git clone [https://github.com/Varun04-pixel/ProtoPeak.git](https://github.com/Varun04-pixel/ProtoPeak.git)
cd ProtoPeak

# 2. Backend setup
cd server
npm install

# Create a .env file inside server/ and add:
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_jwt_secret
AI_API_KEY=your_groq_api_key
AI_BASE_URL=[https://api.groq.com/openai/v1/chat/completions](https://api.groq.com/openai/v1/chat/completions)
AI_MODEL=openai/gpt-oss-20b

# Start backend
nodemon server.js

# 3. Frontend setup (in a new terminal)
cd client
npm install

# Start frontend
npm run dev

# 4. Open the app
# Frontend -> http://localhost:5173
# Backend  -> http://localhost:5000