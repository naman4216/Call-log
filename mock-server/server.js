const http = require('http');

const PORT = 3000;

const server = http.createServer((req, res) => {
  // Handle CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/api/call-logs' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    
    req.on('end', () => {
      try {
        const authHeader = req.headers['authorization'] || 'None';
        const payload = JSON.parse(body);

        console.log('\n========================================');
        console.log('📬 [Mock Server] Received Call Log Entry:');
        console.log(`🔒 Authorization: ${authHeader}`);
        console.log(`📱 Device ID:     ${payload.device_id}`);
        console.log(`🆔 Call ID:       ${payload.call_id}`);
        console.log(`👤 Name:          ${payload.name || 'unknown'}`);
        console.log(`📞 Number:        ${payload.number}`);
        console.log(`📊 Type:          ${payload.type}`);
        console.log(`⏱️ Duration:      ${payload.duration} seconds`);
        console.log(`📅 Timestamp:     ${new Date(payload.timestamp).toLocaleString()}`);
        console.log('========================================\n');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Call log recorded successfully' }));
      } catch (err) {
        console.error('❌ [Mock Server] Failed to parse request body:', err.message);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Invalid JSON body' }));
      }
    });
  } else if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', message: 'Mock server is running' }));
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: 'Not Found' }));
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Mock Call Log server running on http://localhost:${PORT}`);
  console.log(`👉 API Endpoint: POST http://localhost:${PORT}/api/call-logs`);
  console.log(`👉 Health Check: GET http://localhost:${PORT}/health`);
  console.log('👉 Press Ctrl+C to stop');
});
