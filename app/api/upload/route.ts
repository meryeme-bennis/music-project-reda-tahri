import { put } from '@vercel/blob'
import { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const filename = searchParams.get('filename')

  if (!filename) {
    return new Response('Filename is required', { status: 400 })
  }

  const blob = await put(filename, request.body!, {
    access: 'public',
  })

  return Response.json(blob)
}