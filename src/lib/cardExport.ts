import { loadWorkerUrl } from './backendPublisher'
import { formatBirthday, isBirthdayToday } from './birthdays'
import { formatJoinDate, formatNumber, memberDisplayName } from './calculations'
import { prospectInitials, resolveDiscordAvatar } from './discordAvatar'
import { thoriumStreak } from './streaks'
import type { ComputedMember, Member, SeasonArchive } from './types'

const CARD_HEIGHT = 600
const CARD_WIDTH = Math.round((CARD_HEIGHT * 2.5) / 3.5)
const FRAME_COUNT = 24
const FRAME_DELAY = 80
const MAX_GIF_BYTES = 3_000_000

export function cardFileName(discordName: string, extension: 'gif' | 'png'): string {
  const safe = discordName.trim().replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '') || 'player'
  return `CHOZEN-${safe}-card.${extension}`
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load image'))
    image.src = src
  })
}

async function loadExportImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null
  try {
    return await loadImage(src)
  } catch {
    if (!/^https?:\/\//i.test(src)) return null
    try {
      const workerUrl = await loadWorkerUrl()
      if (!workerUrl) return null
      return await loadImage(`${workerUrl.replace(/\/$/, '')}/api/image-proxy?url=${encodeURIComponent(src)}`)
    } catch {
      return null
    }
  }
}

function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / image.width, height / image.height)
  const drawWidth = image.width * scale
  const drawHeight = image.height * scale
  context.save()
  context.beginPath()
  context.rect(x, y, width, height)
  context.clip()
  context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight)
  context.restore()
}

function drawHexGrid(context: CanvasRenderingContext2D, width: number, height: number) {
  context.save()
  context.strokeStyle = 'rgba(26, 51, 56, 0.9)'
  context.lineWidth = 1
  const size = 16
  for (let row = -1; row < height / (size * 1.5) + 1; row += 1) {
    for (let col = -1; col < width / (size * 1.75) + 1; col += 1) {
      const cx = col * size * 1.75 + (row % 2 === 0 ? 0 : size * 0.87)
      const cy = row * size * 1.5
      context.beginPath()
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 180) * (60 * i - 30)
        const px = cx + size * Math.cos(angle)
        const py = cy + size * Math.sin(angle)
        if (i === 0) context.moveTo(px, py)
        else context.lineTo(px, py)
      }
      context.closePath()
      context.stroke()
    }
  }
  context.restore()
}

function drawCardFrame(input: {
  context: CanvasRenderingContext2D
  member: ComputedMember
  archives: SeasonArchive[]
  seasonTarget: number
  photo: HTMLImageElement | null
  logo: HTMLImageElement | null
  coin: HTMLImageElement | null
  pulse: number
}) {
  const { context, member, archives, seasonTarget, photo, logo, coin, pulse } = input
  const width = CARD_WIDTH
  const height = CARD_HEIGHT
  const glow = 0.45 + pulse * 0.4
  context.clearRect(0, 0, width, height)
  context.fillStyle = '#050608'
  context.fillRect(0, 0, width, height)

  context.save()
  context.shadowColor = `rgba(224, 16, 42, ${glow})`
  context.shadowBlur = 18 + pulse * 10
  context.fillStyle = '#0b0d11'
  context.strokeStyle = '#e0102a'
  context.lineWidth = 6
  roundRect(context, 10, 10, width - 20, height - 20, 18)
  context.fill()
  context.stroke()
  context.restore()

  context.save()
  roundRect(context, 16, 16, width - 32, height - 32, 14)
  context.clip()
  context.fillStyle = '#0b0d11'
  context.fillRect(16, 16, width - 32, height - 32)
  drawHexGrid(context, width, height)
  context.restore()

  context.strokeStyle = 'rgba(140, 12, 28, 0.95)'
  context.lineWidth = 1.5
  roundRect(context, 18, 18, width - 36, height - 36, 14)
  context.stroke()

  const topY = 28
  if (logo) {
    context.save()
    roundRect(context, 28, topY, 52, 52, 8)
    context.clip()
    context.drawImage(logo, 28, topY, 52, 52)
    context.restore()
    context.strokeStyle = '#e0102a'
    context.lineWidth = 2
    roundRect(context, 28, topY, 52, 52, 8)
    context.stroke()
  }

  const name = member.discordName || memberDisplayName(member)
  context.fillStyle = '#ffffff'
  context.font = '800 22px Orbitron, Rajdhani, sans-serif'
  const shownName = isBirthdayToday(member.birthday) ? `${name} 🥳🎂` : name
  context.fillText(fitText(context, shownName, width - 180), 90, topY + 24)
  context.fillStyle = '#ff6b6b'
  context.font = '800 13px Rajdhani, sans-serif'
  context.fillText((member.rank || 'MEMBER').toUpperCase(), 90, topY + 44)

  const streak = thoriumStreak(member, seasonTarget, archives)
  context.fillStyle = streak > 0 ? '#3a0d14' : '#1a0c0e'
  context.strokeStyle = streak > 0 ? '#e0102a' : '#7f1220'
  context.lineWidth = 2
  roundRect(context, width - 92, topY + 8, 58, 36, 18)
  context.fill()
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = '800 16px Rajdhani, sans-serif'
  context.fillText(`🔥 ${streak}`, width - 84, topY + 32)

  context.strokeStyle = '#e0102a'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(28, 92)
  context.lineTo(width - 28, 92)
  context.stroke()
  context.strokeStyle = '#ff5a1f'
  context.beginPath()
  context.moveTo(28, 96)
  context.lineTo(width * 0.55, 96)
  context.stroke()

  const photoX = 28
  const photoY = 110
  const photoW = width - 56
  const photoH = 230
  context.fillStyle = '#10161c'
  context.fillRect(photoX, photoY, photoW, photoH)
  if (photo) drawCover(context, photo, photoX, photoY, photoW, photoH)
  else {
    context.fillStyle = '#ffffff'
    context.font = '800 42px Rajdhani, sans-serif'
    context.textAlign = 'center'
    context.fillText(prospectInitials(member), photoX + photoW / 2, photoY + photoH / 2 + 12)
    context.textAlign = 'left'
  }

  const shaft = context.createLinearGradient(photoX, 0, photoX + photoW, 0)
  shaft.addColorStop(0, `rgba(224, 16, 42, ${0.18 + pulse * 0.16})`)
  shaft.addColorStop(0.18, 'rgba(224, 16, 42, 0)')
  shaft.addColorStop(0.82, 'rgba(224, 16, 42, 0)')
  shaft.addColorStop(1, `rgba(224, 16, 42, ${0.18 + pulse * 0.16})`)
  context.fillStyle = shaft
  context.fillRect(photoX, photoY, photoW, photoH)

  const bloom = context.createRadialGradient(width / 2, photoY + photoH - 8, 8, width / 2, photoY + photoH - 8, 90 + pulse * 16)
  bloom.addColorStop(0, `rgba(255, 70, 70, ${0.45 + pulse * 0.25})`)
  bloom.addColorStop(1, 'rgba(224, 16, 42, 0)')
  context.fillStyle = bloom
  context.fillRect(photoX, photoY, photoW, photoH)

  context.save()
  context.translate(width / 2, photoY + photoH - 18)
  context.scale(1, 0.28)
  for (const [radius, alpha] of [
    [78 + pulse * 6, 0.95],
    [58, 0.75],
    [38, 0.9],
  ] as const) {
    context.beginPath()
    context.strokeStyle = `rgba(255, 110, 110, ${alpha})`
    context.lineWidth = 3
    context.shadowColor = '#e0102a'
    context.shadowBlur = 10 + pulse * 8
    context.arc(0, 0, radius, 0, Math.PI * 2)
    context.stroke()
  }
  context.restore()

  context.strokeStyle = '#8f1222'
  context.lineWidth = 2
  context.strokeRect(photoX, photoY, photoW, photoH)

  const stats = [
    ['TROPHIES', `🏆 ${formatNumber(member.trophies)}`],
    ['THORIUM', formatNumber(member.thoriumContributed)],
    ['DAYS IN CLAN', `${member.daysInClan} ${member.tenureBadge}`],
    ['JOIN DATE', formatJoinDate(member.joinDate)],
    ['BIRTHDAY', member.birthday ? `🎂 ${formatBirthday(member.birthday)}` : 'none'],
    ['PILOT ID', member.pilotId || 'none'],
  ]
  const boxX = 28
  const boxY = 354
  const boxW = width - 56
  context.fillStyle = 'rgba(8, 10, 14, 0.92)'
  context.strokeStyle = '#7a1220'
  context.strokeRect(boxX, boxY, boxW, 168)
  context.fillRect(boxX, boxY, boxW, 168)
  stats.forEach((stat, index) => {
    const col = index % 2
    const row = Math.floor(index / 2)
    const x = boxX + 10 + col * (boxW / 2)
    const y = boxY + 12 + row * 52
    context.fillStyle = '#12151b'
    context.fillRect(x, y, boxW / 2 - 16, 46)
    context.fillStyle = '#e0102a'
    context.fillRect(x, y, 3, 46)
    context.fillStyle = '#ff8a8a'
    context.font = '800 11px Rajdhani, sans-serif'
    context.fillText(stat[0], x + 10, y + 16)
    context.fillStyle = member.thoriumTone === 'green' && stat[0] === 'THORIUM' ? '#4ade80' : member.thoriumTone === 'yellow' && stat[0] === 'THORIUM' ? '#facc15' : member.thoriumTone === 'red' && stat[0] === 'THORIUM' ? '#f87171' : '#ffffff'
    context.font = '800 16px Rajdhani, sans-serif'
    if (stat[0] === 'THORIUM' && coin) {
      context.drawImage(coin, x + 10, y + 22, 16, 16)
      context.fillText(stat[1], x + 30, y + 36)
    } else {
      context.fillText(stat[1], x + 10, y + 36)
    }
  })

  context.fillStyle = '#f1d4d4'
  context.font = 'italic 15px Rajdhani, sans-serif'
  const notes = member.notes || 'No notes yet.'
  wrapText(context, notes, 32, 548, width - 64, 18)
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  context.beginPath()
  context.moveTo(x + radius, y)
  context.arcTo(x + width, y, x + width, y + height, radius)
  context.arcTo(x + width, y + height, x, y + height, radius)
  context.arcTo(x, y + height, x, y, radius)
  context.arcTo(x, y, x + width, y, radius)
  context.closePath()
}

function fitText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (context.measureText(text).width <= maxWidth) return text
  let next = text
  while (next.length > 1 && context.measureText(`${next}…`).width > maxWidth) next = next.slice(0, -1)
  return `${next}…`
}

function wrapText(context: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(/\s+/)
  let line = ''
  let top = y
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (context.measureText(next).width > maxWidth) {
      context.fillText(line, x, top)
      line = word
      top += lineHeight
      if (top > y + lineHeight) break
    } else line = next
  }
  if (line) context.fillText(line, x, top)
}

async function prepareCardAssets(member: ComputedMember) {
  await document.fonts.ready
  const photoSrc = member.cardPhoto || (await resolveDiscordAvatar(member))
  const [photo, logo, coin] = await Promise.all([
    loadExportImage(photoSrc),
    loadExportImage('/img/berzerker-logo.jpg'),
    loadExportImage('/img/thorium-coin.png'),
  ])
  return { photo, logo, coin }
}

function makeCanvas() {
  const canvas = document.createElement('canvas')
  canvas.width = CARD_WIDTH
  canvas.height = CARD_HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Could not draw the card.')
  return { canvas, context }
}

export async function renderCardPng(input: {
  member: ComputedMember
  lookupMembers: Member[]
  archives: SeasonArchive[]
  seasonTarget: number
}): Promise<Blob> {
  const assets = await prepareCardAssets(input.member)
  const { canvas, context } = makeCanvas()
  drawCardFrame({ context, member: input.member, archives: input.archives, seasonTarget: input.seasonTarget, ...assets, pulse: 0.6 })
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('Could not make the PNG.')
  return blob
}

function encodeGif(frames: ArrayBuffer[], width: number, height: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/gifEncode.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (event: MessageEvent<Uint8Array>) => {
      worker.terminate()
      resolve(event.data)
    }
    worker.onerror = () => {
      worker.terminate()
      reject(new Error('Could not make the GIF.'))
    }
    worker.postMessage({ frames, width, height, delay: FRAME_DELAY }, frames)
  })
}

export async function renderCardGif(input: {
  member: ComputedMember
  lookupMembers: Member[]
  archives: SeasonArchive[]
  seasonTarget: number
}): Promise<Blob> {
  const assets = await prepareCardAssets(input.member)
  const { canvas, context } = makeCanvas()
  const frames: ArrayBuffer[] = []
  for (let index = 0; index < FRAME_COUNT; index += 1) {
    const pulse = (Math.sin((index / FRAME_COUNT) * Math.PI * 2) + 1) / 2
    drawCardFrame({ context, member: input.member, archives: input.archives, seasonTarget: input.seasonTarget, ...assets, pulse })
    frames.push(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer.slice(0))
  }
  let bytes = await encodeGif(frames, canvas.width, canvas.height)
  if (bytes.byteLength > MAX_GIF_BYTES) {
    const reduced = frames.filter((_, index) => index % 2 === 0)
    bytes = await encodeGif(reduced, canvas.width, canvas.height)
  }
  if (bytes.byteLength > MAX_GIF_BYTES) throw new Error('The GIF is too large to share.')
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return new Blob([copy], { type: 'image/gif' })
}

export async function saveOrShareFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type })
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      return
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  if (!ios && 'download' in link) {
    link.href = url
    link.download = filename
    link.click()
  } else {
    window.open(url, '_blank', 'noopener')
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
