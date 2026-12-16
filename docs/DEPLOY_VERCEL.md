# Deploying MATCH THE CUP – RACE ARENA (MongoDB + Vercel)

## 1. Set Up MongoDB Atlas
1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Copy your connection string (`MONGODB_URI`).

## 2. Deploy the Node.js + Socket.IO + MongoDB Backend
Deploy the `server/` folder to a Node hosting provider that supports WebSockets (such as **Render**, **Railway**, or **Fly.io**):
- **Root Directory**: `server`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**:
  - `PORT=4000` (or provider default)
  - `MONGODB_URI=your_mongodb_atlas_connection_string`
  - `JWT_SECRET=a_long_random_secret_string`
  - `CLIENT_ORIGIN=https://your-vercel-app.vercel.app`

## 3. Deploy the React Frontend to Vercel
1. Run `npx vercel login` and `npx vercel --prod` (or import the repo in Vercel).
2. In **Vercel Project → Settings → Environment Variables**, add:
   - `VITE_API_URL=https://your-backend-url.onrender.com`
3. Redeploy (`npx vercel --prod`) so the frontend connects to your live MongoDB backend.
