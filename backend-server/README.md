# Production Call Log Backend & Web Dashboard

This folder contains a complete, deployable Node.js backend server and a beautiful web dashboard. This allows your dad's phone (located anywhere in the world) to upload call logs, and allows you (from 200km away) to securely monitor and track them in real-time in any web browser.

---

## 📡 Remote Monitoring Architecture

```text
Dad's Phone (200km away)
      │
      ├── Intercepts phone call
      ├── Stores in local SQLite cache (failsafe)
      └── POST https://your-server.onrender.com/api/call-logs
                    │ (Bearer Token Authentication)
                    ▼
          Public Cloud Backend (Render.com)
                    │
                    ├── Saves call in production SQLite DB
                    ▼
          Web Dashboard Portal (Accessible anywhere)
              URL: https://your-server.onrender.com/?token=your-secret-token
```

---

## 🚀 Easy 5-Minute Deployment Guide (Free Hosting)

You can host this backend server completely for free on **Render** (or Fly.io, Heroku, etc.).

### Step 1: Push the Backend to GitHub
1. Create a new repository on your GitHub account (e.g., `call-log-backend`).
2. Initialize and push **only** the contents of this `backend-server/` directory (the `package.json` and `server.js`) to that repository.
   ```bash
   cd backend-server
   git init
   git remote add origin <your-github-repo-url>
   git branch -M main
   git add .
   git commit -m "initial commit"
   git push -u origin main
   ```

### Step 2: Deploy on Render
1. Go to [Render.com](https://render.com) and sign up for a free account.
2. In the Render Dashboard, click **New +** and select **Web Service**.
3. Connect your GitHub account and select your `call-log-backend` repository.
4. Configure the settings:
   * **Name**: `my-call-log-portal` (or any name you prefer).
   * **Runtime**: `Node`.
   * **Build Command**: `npm install`.
   * **Start Command**: `npm start`.
   * **Instance Type**: `Free`.
5. Scroll down and click **Advanced**, then add the following **Environment Variable**:
   * **Key**: `SECURITY_TOKEN`
   * **Value**: Choose a secure secret key (e.g., `dad-super-token-123`). This keeps the database secure.
6. Click **Deploy Web Service**.

Once deployed, Render will provide you with a public HTTPS URL, for example:
`https://my-call-log-portal.onrender.com`

---

## ⚙️ How to Configure and Track

### Step 1: Configure your Dad's Phone
1. Install the built Android app on your dad's phone.
2. Open the app and enter the following settings:
   * **API Server Base URL**: Enter your public Render URL (e.g., `https://my-call-log-portal.onrender.com`).
   * **Security Bearer Token**: Enter the exact `SECURITY_TOKEN` value you set in Step 2 (e.g., `dad-super-token-123`).
   * **Device Identifier Name**: `Dad's Phone`.
3. Tap **Save Settings**.
4. Tap **Start Monitoring** and ensure permissions are granted. The phone is now active and ready to upload logs in real-time, even when offline (WorkManager will sync them once the internet is restored).

### Step 2: How you Track the Data (200km away)
1. On your own phone, tablet, or computer, open any web browser (Safari, Chrome, etc.).
2. Go to your Render URL and append your token as a query parameter:
   `https://my-call-log-portal.onrender.com/?token=dad-super-token-123`
3. **The dashboard is unlocked!** You will see:
   * A metrics bar showing total calls, incoming, outgoing, and missed call counts.
   * A clean, structured, and searchable table listing all intercepted calls.
   * A flashing **Live auto-sync active** indicator that queries new logs in the background every 5 seconds so you never need to manually refresh the page.
