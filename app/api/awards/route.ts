import { NextResponse } from 'next/server'
import { AWARDS } from '@/lib/awards'

export function GET() {
  return NextResponse.json({ awards: AWARDS })
}
