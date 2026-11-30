import { NextResponse } from 'next/server'
import { getAward } from '@/lib/awards'

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const award = getAward(slug)
  if (!award) return NextResponse.json({ error: '수상 내역을 찾을 수 없습니다.' }, { status: 404 })
  return NextResponse.json({ award })
}
