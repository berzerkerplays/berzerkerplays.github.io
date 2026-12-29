import { loadWorkerUrl } from './backendPublisher'

const MAX_EDGE = 600
const MAX_BYTES = 150_000

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), type, quality))
}

export async function compressCardPhoto(file: File): Promise<{ blob: Blob; extension: 'webp' | 'jpg' }> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare the photo.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  const tryType = async (type: 'image/webp' | 'image/jpeg', extension: 'webp' | 'jpg') => {
    let quality = 0.84
    let blob = await canvasBlob(canvas, type, quality)
    if (!blob || blob.size === 0 || (type === 'image/webp' && blob.type !== 'image/webp')) return null
    while (blob.size > MAX_BYTES && quality > 0.42) {
      quality -= 0.08
      const next = await canvasBlob(canvas, type, quality)
      if (!next) break
      blob = next
    }
    return blob.size <= MAX_BYTES ? { blob, extension } : null
  }

  const webp = await tryType('image/webp', 'webp')
  if (webp) return webp
  const jpeg = await tryType('image/jpeg', 'jpg')
  if (jpeg) return jpeg
  throw new Error('Could not shrink that photo under 150 KB.')
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  let binary = ''
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte)
  })
  return btoa(binary)
}

export async function saveCardPhoto(input: {
  memberId: string
  pilotId: string
  file?: File
  remove?: boolean
}): Promise<string> {
  const workerUrl = await loadWorkerUrl()
  if (!workerUrl) throw new Error('Officer sign-in is not configured.')
  const payload: Record<string, string | boolean> = {
    memberId: input.memberId,
    pilotId: input.pilotId.trim().toUpperCase(),
    remove: Boolean(input.remove),
  }
  if (!input.remove) {
    if (!input.file) throw new Error('Choose a photo first.')
    const compressed = await compressCardPhoto(input.file)
    payload.imageBase64 = await blobToBase64(compressed.blob)
    payload.extension = compressed.extension
    payload.contentType = compressed.blob.type
  }
  const response = await fetch(`${workerUrl.replace(/\/$/, '')}/api/card-photo`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const body = (await response.json().catch(() => ({}))) as { error?: string; cardPhoto?: string }
  if (!response.ok) throw new Error(body.error || 'Could not save the card photo.')
  return body.cardPhoto || ''
}
