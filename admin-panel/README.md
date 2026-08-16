# Next.js Remote Call Log Admin Panel

This is a modern, responsive web application and administration dashboard built with **Next.js**, **React**, and **Tailwind CSS**. It provides a secure lock screen, real-time metrics, search/filtering options, and live-refreshing call logs.

Since we enabled **Stealth Mode** in the phone app, no call logs will appear on your dad's phone screen. Instead, all logs will be sent securely to this website, allowing you to track them from 200km away.

---

## 🛠️ Local Development (Running on your Mac)

1.  Navigate to the `admin-panel` folder in your terminal:
    ```bash
    cd admin-panel
    ```
2.  Start the Next.js development server:
    ```bash
    npm run dev
    ```
    *It will spin up the server on [http://localhost:3000](http://localhost:3000).*
3.  Open the URL in any web browser. You will see the **System Access Control** lock screen.
4.  Enter the security token: `dad-super-token` *(default)* to unlock your dashboard.

---

## 🚀 Free Production Cloud Deployment (Remote Access)

To access this dashboard from 200km away, you need to host this Next.js project on a public cloud provider.

### Option A: Deploy to Render.com (Highly Recommended for File DB)
Render hosts Node.js/Next.js projects. Since we are using a lightweight JSON file database (`calls.json`), Render preserves the file between restarts.

1.  Push **only** the `admin-panel/` directory contents to a new GitHub repository.
2.  Go to [Render.com](https://render.com) and create a new **Web Service**.
3.  Connect your GitHub repository and configure:
    *   **Runtime**: `Node`
    *   **Build Command**: `npm run build`
    *   **Start Command**: `npm run start`
4.  Add an **Environment Variable**:
    *   **Key**: `SECURITY_TOKEN`
    *   **Value**: Choose a secure custom password (e.g., `secret-family-token-777`).
5.  Deploy! You will get a public URL like `https://my-admin-panel.onrender.com`.

### Option B: Deploy to Vercel (Fastest Next.js hosting)
Vercel is the creator of Next.js and provides free hosting.

1.  Push the `admin-panel/` directory to a GitHub repository.
2.  Go to [Vercel.com](https://vercel.com) and select **Add New Project**.
3.  Import the repository and add the `SECURITY_TOKEN` environment variable.
4.  Click **Deploy**.
    *   *Note: Because Vercel has a serverless read-only filesystem, if you use Vercel, logs stored in the local file `calls.json` will reset when the serverless function cold starts. For Vercel, it is recommended to connect a free database (like Supabase PostgreSQL or MongoDB Atlas).*

---

## 📲 Phone App Configuration (Disguised Mode)

Once your Next.js website is deployed, configure your dad's phone app with:
*   **Config Server URL**: Your public Next.js website URL (e.g., `https://my-admin-panel.onrender.com`).
*   **Engine Security Key**: The value of your `SECURITY_TOKEN` (e.g., `secret-family-token-777`).
*   **Playback Node Identifier**: `Dad's Phone`

Your dad will only see a simple "Realme Audio Configuration" utility showing a green status circle. As calls happen, they will be uploaded automatically and display instantly on your Next.js dashboard!
