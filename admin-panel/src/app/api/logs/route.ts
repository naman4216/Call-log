import { NextRequest, NextResponse } from 'next/server';
import { getCalls } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');
    const systemToken = process.env.SECURITY_TOKEN || 'dad-super-token';

    if (!token || token !== systemToken) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Invalid token' }, { status: 401 });
    }

    const logs = getCalls();
    return NextResponse.json({ success: true, logs });
  } catch (err: any) {
    console.error('API Error fetching logs:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}
