require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const SECURITY_TOKEN = process.env.SECURITY_TOKEN || 'dad-super-token';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/callLogs';

// Connect to MongoDB
mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas successfully.'))
  .catch((err) => console.error('❌ MongoDB connection error:', err.message));

// Define CallLog Schema & Model
const callLogSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // same as call_id
  device_id: { type: String, default: 'unknown' },
  number: { type: String, required: true },
  name: { type: String, default: 'unknown' },
  type: { type: String, required: true }, // INCOMING, OUTGOING, MISSED, REJECTED
  timestamp: { type: Number, required: true },
  duration: { type: Number, default: 0 },
  created_at: { type: Date, default: Date.now }
});

const CallLog = mongoose.model('CallLog', callLogSchema);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Middleware for bearer token authentication
const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ success: false, error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
  if (token !== SECURITY_TOKEN) {
    return res.status(403).json({ success: false, error: 'Forbidden: Invalid token' });
  }

  next();
};

// API Endpoint to upload call logs (invoked by Android app)
app.post('/api/call-logs', authenticate, async (req, res) => {
  const { device_id, call_id, number, name, type, timestamp, duration } = req.body;

  if (!call_id || !number || !type || !timestamp) {
    return res.status(400).json({ success: false, error: 'Missing required parameters' });
  }

  try {
    await CallLog.findOneAndUpdate(
      { _id: call_id },
      {
        _id: call_id,
        device_id: device_id || 'unknown',
        number,
        name: name || 'unknown',
        type,
        timestamp,
        duration: duration || 0
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`[API] Intercepted call logged: ID=${call_id}, Name=${name}, Num=${number}, Type=${type}`);
    res.json({ success: true, message: 'Call log saved successfully' });
  } catch (err) {
    console.error('Database insert error:', err.message);
    res.status(500).json({ success: false, error: 'Database insertion failed' });
  }
});

// API Endpoint for the dashboard to fetch logs
app.get('/api/logs', async (req, res) => {
  // Simple check for dashboard access via token
  const token = req.query.token;
  if (token !== SECURITY_TOKEN) {
    return res.status(403).json({ success: false, error: 'Invalid security token' });
  }

  try {
    const logs = await CallLog.find().sort({ timestamp: -1 }).limit(100).lean();
    // Map _id to id for frontend compatibility
    const formattedLogs = logs.map(log => ({
      id: log._id,
      device_id: log.device_id,
      number: log.number,
      name: log.name,
      type: log.type,
      timestamp: log.timestamp,
      duration: log.duration,
      created_at: log.created_at
    }));
    res.json({ success: true, logs: formattedLogs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Web Dashboard Route
app.get('/', (req, res) => {
  const token = req.query.token || '';
  
  if (token !== SECURITY_TOKEN) {
    // Render a simple lock screen if token is missing/wrong
    return res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Access Locked - Call Monitor</title>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body class="bg-gray-900 text-white flex items-center justify-center h-screen">
        <div class="bg-gray-800 p-8 rounded-lg shadow-lg max-w-sm w-full border border-gray-700">
          <h1 class="text-2xl font-bold text-center mb-6">🔑 System Locked</h1>
          <form method="GET" action="/">
            <label class="block text-gray-400 text-sm mb-2" for="token">Security Token</label>
            <input class="w-full p-3 rounded bg-gray-900 border border-gray-700 text-white focus:outline-none focus:border-blue-500 mb-4" 
                   type="password" name="token" id="token" placeholder="Enter security token" required>
            <button class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold p-3 rounded transition duration-250" type="submit">Unlock Dashboard</button>
          </form>
          ${token ? '<p class="text-red-500 text-sm text-center mt-4">Invalid token. Please try again.</p>' : ''}
        </div>
      </body>
      </html>
    `);
  }

  // Render the beautiful HTML/Tailwind CSS dashboard
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Call Log Monitor Dashboard</title>
      <script src="https://cdn.tailwindcss.com"></script>
      <script>
        const token = "${token}";
        async function fetchLogs() {
          try {
            const res = await fetch(\`/api/logs?token=\${token}\`);
            const data = await res.json();
            if (data.success) {
              renderLogs(data.logs);
            }
          } catch (err) {
            console.error('Error fetching logs:', err);
          }
        }

        function renderLogs(logs) {
          const tbody = document.getElementById('logs-tbody');
          const totalCallsEl = document.getElementById('stat-total');
          const incomingEl = document.getElementById('stat-incoming');
          const outgoingEl = document.getElementById('stat-outgoing');
          const missedEl = document.getElementById('stat-missed');

          if (logs.length === 0) {
            tbody.innerHTML = \`
              <tr>
                <td colspan="6" class="text-center p-8 text-gray-500">
                  No call logs intercepted yet.
                </td>
              </tr>
            \`;
            return;
          }

          let incoming = 0, outgoing = 0, missed = 0;
          tbody.innerHTML = logs.map(log => {
            if (log.type === 'INCOMING') incoming++;
            else if (log.type === 'OUTGOING') outgoing++;
            else missed++;

            const date = new Date(log.timestamp).toLocaleString();
            const durationText = log.duration === 0 ? 'Missed / Rejected' : \`\${Math.floor(log.duration / 60)}m \${log.duration % 60}s\`;
            
            let badgeColor = 'bg-gray-100 text-gray-800';
            if (log.type === 'INCOMING') badgeColor = 'bg-green-900 text-green-200';
            else if (log.type === 'OUTGOING') badgeColor = 'bg-blue-900 text-blue-200';
            else if (log.type === 'MISSED') badgeColor = 'bg-red-900 text-red-200';
            else if (log.type === 'REJECTED') badgeColor = 'bg-pink-900 text-pink-200';

            const hasName = log.name && log.name !== 'unknown';
            const displayTitle = hasName ? log.name : log.number;
            const displaySub = hasName ? \`<div class="text-xs text-gray-500 mt-0.5">\${escapeHtml(log.number)}</div>\` : '';

            return \`
              <tr class="border-b border-gray-800 hover:bg-gray-800 transition duration-150">
                <td class="px-6 py-4 font-medium text-white">
                  <div>\${escapeHtml(displayTitle)}</div>
                  \${displaySub}
                </td>
                <td class="px-6 py-4">
                  <span class="px-2.5 py-1 rounded-full text-xs font-semibold \${badgeColor}">
                    \${log.type}
                  </span>
                </td>
                <td class="px-6 py-4 text-gray-300">\${durationText}</td>
                <td class="px-6 py-4 text-gray-300">\${date}</td>
                <td class="px-6 py-4 text-gray-300">\${escapeHtml(log.device_id)}</td>
                <td class="px-6 py-4 text-gray-500 text-xs">\${escapeHtml(log.id)}</td>
              </tr>
            \`;
          }).join('');

          totalCallsEl.innerText = logs.length;
          incomingEl.innerText = incoming;
          outgoingEl.innerText = outgoing;
          missedEl.innerText = logs.length - incoming - outgoing;
        }

        function escapeHtml(str) {
          return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
        }

        // Auto refresh every 5 seconds
        setInterval(fetchLogs, 5000);
        window.onload = fetchLogs;
      </script>
    </head>
    <body class="bg-gray-950 text-white min-h-screen">
      <nav class="bg-gray-900 border-b border-gray-800 p-4 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto flex justify-between items-center">
          <span class="text-xl font-bold tracking-wider flex items-center gap-2">
            📡 Call Log Monitor Portal
          </span>
          <span class="text-xs text-gray-400 bg-gray-800 px-3 py-1.5 rounded-full border border-gray-700">
            Secure Mode
          </span>
        </div>
      </nav>

      <main class="max-w-7xl mx-auto p-6">
        <!-- Stats Row -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <div class="bg-gray-900 p-6 rounded-xl border border-gray-800 shadow-md">
            <p class="text-gray-400 text-sm font-semibold mb-1">Total Intercepted</p>
            <h3 class="text-3xl font-bold" id="stat-total">-</h3>
          </div>
          <div class="bg-gray-900 p-6 rounded-xl border border-gray-800 shadow-md">
            <p class="text-green-400 text-sm font-semibold mb-1">Incoming</p>
            <h3 class="text-3xl font-bold text-green-400" id="stat-incoming">-</h3>
          </div>
          <div class="bg-gray-900 p-6 rounded-xl border border-gray-800 shadow-md">
            <p class="text-blue-400 text-sm font-semibold mb-1">Outgoing</p>
            <h3 class="text-3xl font-bold text-blue-400" id="stat-outgoing">-</h3>
          </div>
          <div class="bg-gray-900 p-6 rounded-xl border border-gray-800 shadow-md">
            <p class="text-red-400 text-sm font-semibold mb-1">Missed/Other</p>
            <h3 class="text-3xl font-bold text-red-400" id="stat-missed">-</h3>
          </div>
        </div>

        <!-- Logs Table Card -->
        <div class="bg-gray-900 rounded-xl border border-gray-800 shadow-lg overflow-hidden">
          <div class="p-6 border-b border-gray-800 flex justify-between items-center">
            <h2 class="text-lg font-bold">Intercepted Calls Logs</h2>
            <div class="flex items-center gap-2 text-xs text-gray-400">
              <div class="w-2.5 h-2.5 bg-blue-500 rounded-full animate-pulse"></div>
              Live auto-sync active
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-gray-900/50 border-b border-gray-800 text-gray-400 text-xs uppercase font-bold">
                  <th class="px-6 py-4">Phone Number / Contact</th>
                  <th class="px-6 py-4">Type</th>
                  <th class="px-6 py-4">Duration</th>
                  <th class="px-6 py-4">Date & Time</th>
                  <th class="px-6 py-4">Device</th>
                  <th class="px-6 py-4">Call ID</th>
                </tr>
              </thead>
              <tbody id="logs-tbody">
                <tr>
                  <td colspan="6" class="text-center p-8">
                    <div class="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </body>
    </html>
  `);
});

app.listen(PORT, () => {
  console.log(`🚀 Production Call Log Monitor running on port ${PORT}`);
  console.log(`🔑 Security Token is: ${SECURITY_TOKEN}`);
});
