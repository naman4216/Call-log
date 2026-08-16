import fs from 'fs';
import path from 'path';

export interface CallLog {
  id: string;
  device_id: string;
  number: string;
  name: string;
  type: string;
  timestamp: number;
  duration: number;
  created_at: string;
}

const dbDir = path.join(process.cwd(), 'data');
const dbFile = path.join(dbDir, 'calls.json');

// Ensure database file and directory exist
function initDb() {
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  if (!fs.existsSync(dbFile)) {
    fs.writeFileSync(dbFile, JSON.stringify([]));
  }
}

export function getCalls(): CallLog[] {
  initDb();
  try {
    const data = fs.readFileSync(dbFile, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading calls.json database:', err);
    return [];
  }
}

export function saveCall(call: Omit<CallLog, 'created_at'>): void {
  initDb();
  const calls = getCalls();
  
  const newCall: CallLog = {
    id: call.id,
    device_id: call.device_id || 'unknown',
    number: call.number,
    name: call.name || 'unknown',
    type: call.type,
    timestamp: Number(call.timestamp),
    duration: Number(call.duration),
    created_at: new Date().toISOString(),
  };

  const index = calls.findIndex((c) => c.id === call.id);
  if (index !== -1) {
    calls[index] = newCall;
  } else {
    calls.push(newCall);
  }

  // Sort calls descending by timestamp (newest first)
  calls.sort((a, b) => b.timestamp - a.timestamp);

  try {
    fs.writeFileSync(dbFile, JSON.stringify(calls, null, 2));
  } catch (err) {
    console.error('Error writing calls.json database:', err);
  }
}
