import { NextResponse } from 'next/server';
import barometre from '@/content/barometre.json';

export function GET() {
    return NextResponse.json(barometre, { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600' } });
}
