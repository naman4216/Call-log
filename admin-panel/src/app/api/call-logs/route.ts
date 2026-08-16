import { NextRequest, NextResponse } from 'next/server';
import { saveCall } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const systemToken = process.env.SECURITY_TOKEN || 'dad-super-token';

    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Missing token' }, { status: 401 });
    }

    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
    if (token !== systemToken) {
      return NextResponse.json({ success: false, error: 'Forbidden: Invalid token' }, { status: 403 });
    }

    const body = await req.json();
    const { device_id, call_id, number, name, type, timestamp, duration } = body;

    if (!call_id || !number || !type || !timestamp) {
      return NextResponse.json({ success: false, error: 'Missing required parameters' }, { status: 400 });
    }

    saveCall({
      id: call_id,
      device_id,
      number,
      name,
      type,
      timestamp,
      duration,
    });

    console.log(`[API] Saved call log: ID=${call_id}, Name=${name}, Number=${number}, Type=${type}`);
    return NextResponse.json({ success: true, message: 'Call log saved successfully' });
  } catch (err: any) {
    console.error('API Error saving call log:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

// Allow CORS preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
