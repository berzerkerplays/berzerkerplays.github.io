import { loadWorkerUrl } from './backendPublisher'
import { isBirthdayToday } from './birthdays'
import { formatNumber } from './calculations'
import { cardBirthdayText, cardHeaderName, cardIngameName, cardNumber, cardStreakLine } from './cardLayout'
import { mainMember } from './alts'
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
  birthday?: ComputedMember['birthday']
  photo: HTMLImageElement | null
  logo: HTMLImageElement | null
  coin: HTMLImageElement | null
  pulse: number
}) {
  const { context, member, archives, seasonTarget, photo, logo, coin, pulse } = input
  const birthday = input.birthday ?? member.birthday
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

  const topY = 26
  const name = cardHeaderName(member)
  context.fillStyle = '#ffffff'
  context.font = '800 20px Orbitron, Rajdhani, sans-serif'
  const shownName = isBirthdayToday(birthday) ? `${name} 🥳🎂` : name
  context.fillText(fitText(context, shownName, width - 168), 28, topY + 24)
  context.fillStyle = '#ff6b6b'
  context.font = '800 12px Rajdhani, sans-serif'
  context.fillText((member.rank || 'MEMBER').toUpperCase(), 28, topY + 42)

  const streak = thoriumStreak(member, seasonTarget, archives)
  context.fillStyle = streak > 0 ? '#3a0d14' : '#1a0c0e'
  context.strokeStyle = streak > 0 ? '#e0102a' : '#7f1220'
  context.lineWidth = 2
  roundRect(context, width - 128, topY + 8, 52, 34, 17)
  context.fill()
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = '800 15px Rajdhani, sans-serif'
  context.fillText(`🔥 ${streak}`, width - 120, topY + 30)

  if (logo) {
    context.save()
    roundRect(context, width - 70, topY, 44, 44, 8)
    context.clip()
    context.drawImage(logo, width - 70, topY, 44, 44)
    context.restore()
    context.strokeStyle = '#e0102a'
    context.lineWidth = 2
    roundRect(context, width - 70, topY, 44, 44, 8)
    context.stroke()
  }

  context.strokeStyle = '#e0102a'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(28, 84)
  context.lineTo(width - 28, 84)
  context.stroke()
  context.strokeStyle = '#ff5a1f'
  context.beginPath()
  context.moveTo(28, 88)
  context.lineTo(width * 0.55, 88)
  context.stroke()

  const photoX = 28
  const photoY = 100
  const photoW = width - 56
  const photoH = 214
  context.fillStyle = '#10161c'
  context.fillRect(photoX, photoY, photoW, photoH)

  context.save()
  context.beginPath()
  context.rect(photoX, photoY, photoW, photoH)
  context.clip()
  const floor = context.createRadialGradient(width / 2, photoY + photoH + 6, 6, width / 2, photoY + photoH + 6, 78 + pulse * 10)
  floor.addColorStop(0, `rgba(255, 70, 70, ${0.28 + pulse * 0.1})`)
  floor.addColorStop(1, 'rgba(224, 16, 42, 0)')
  context.fillStyle = floor
  context.fillRect(photoX, photoY, photoW, photoH)
  context.save()
  context.translate(width / 2, photoY + photoH - 4)
  context.scale(1, 0.26)
  context.beginPath()
  context.strokeStyle = `rgba(255, 110, 110, ${0.28 + pulse * 0.08})`
  context.lineWidth = 2
  context.arc(0, 0, 70, 0, Math.PI * 2)
  context.stroke()
  context.restore()
  if (photo) drawCover(context, photo, photoX, photoY, photoW, photoH)
  else {
    context.fillStyle = '#ffffff'
    context.font = '800 42px Rajdhani, sans-serif'
    context.textAlign = 'center'
    context.fillText(prospectInitials(member), photoX + photoW / 2, photoY + photoH / 2 + 12)
    context.textAlign = 'left'
  }
  const shaft = context.createLinearGradient(photoX, 0, photoX + photoW, 0)
  shaft.addColorStop(0, `rgba(224, 16, 42, ${0.08 + pulse * 0.05})`)
  shaft.addColorStop(0.14, 'rgba(224, 16, 42, 0)')
  shaft.addColorStop(0.86, 'rgba(224, 16, 42, 0)')
  shaft.addColorStop(1, `rgba(224, 16, 42, ${0.08 + pulse * 0.05})`)
  context.fillStyle = shaft
  context.fillRect(photoX, photoY, photoW, photoH)
  const peek = context.createRadialGradient(width / 2, photoY + photoH, 4, width / 2, photoY + photoH, 54)
  peek.addColorStop(0, `rgba(255, 80, 80, ${0.16 + pulse * 0.08})`)
  peek.addColorStop(1, 'rgba(224, 16, 42, 0)')
  context.fillStyle = peek
  context.fillRect(photoX, photoY + photoH - 36, photoW, 36)
  context.restore()

  context.strokeStyle = '#8f1222'
  context.lineWidth = 2
  context.strokeRect(photoX, photoY, photoW, photoH)

  const statsY = 324
  const statsH = 58
  const statsW = width - 56
  context.fillStyle = 'rgba(8, 10, 14, 0.92)'
  context.strokeStyle = '#7a1220'
  context.fillRect(28, statsY, statsW, statsH)
  context.strokeRect(28, statsY, statsW, statsH)
  const columns = [
    { label: 'THORIUM', value: formatNumber(member.thoriumContributed), tone: member.thoriumTone, coin: true },
    { label: 'TROPHIES', value: `🏆 ${formatNumber(member.trophies)}`, tone: 'neutral', coin: false },
    { label: 'DAYS IN CLAN', value: `${member.tenureBadge} ${member.daysInClan}`, tone: 'neutral', coin: false },
  ]
  columns.forEach((column, index) => {
    const x = 28 + index * (statsW / 3)
    if (index > 0) {
      context.strokeStyle = '#e0102a'
      context.beginPath()
      context.moveTo(x, statsY + 8)
      context.lineTo(x, statsY + statsH - 8)
      context.stroke()
    }
    context.fillStyle = '#ff8a8a'
    context.font = '800 10px Rajdhani, sans-serif'
    context.textAlign = 'center'
    context.fillText(column.label, x + statsW / 6, statsY + 18)
    context.fillStyle =
      column.tone === 'green' ? '#4ade80' : column.tone === 'yellow' ? '#facc15' : column.tone === 'red' ? '#f87171' : '#ffffff'
    context.font = '800 16px Rajdhani, sans-serif'
    if (column.coin && coin) {
      const textWidth = context.measureText(column.value).width
      context.drawImage(coin, x + statsW / 6 - textWidth / 2 - 16, statsY + 26, 14, 14)
      context.fillText(column.value, x + statsW / 6 + 6, statsY + 40)
    } else {
      context.fillText(fitText(context, column.value, statsW / 3 - 12), x + statsW / 6, statsY + 40)
    }
  })
  context.textAlign = 'left'

  const abilityY = 392
  const abilityLines = [
    cardStreakLine(streak),
    `BIRTHDAY: ${cardBirthdayText(birthday)}${birthday?.unconfirmed ? ' (confirm date)' : ''}`,
    member.notes ? `NOTES: ${member.notes}` : '',
    (member.thoriumCarryOver ?? 0) > 0 ? `OWES: ${formatNumber(member.thoriumCarryOver ?? 0)} from last season` : '',
  ].filter(Boolean)
  const abilityH = 18 + abilityLines.length * 20
  context.fillStyle = 'rgba(8, 10, 14, 0.92)'
  context.strokeStyle = '#e0102a'
  context.fillRect(28, abilityY, statsW, abilityH)
  context.strokeRect(28, abilityY, statsW, abilityH)
  context.fillStyle = '#ffffff'
  context.font = '800 13px Rajdhani, sans-serif'
  abilityLines.forEach((line, index) => {
    context.fillText(fitText(context, line, statsW - 16), 36, abilityY + 20 + index * 20)
  })

  const footerY = Math.max(abilityY + abilityH + 16, 500)
  context.strokeStyle = '#e0102a'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(28, footerY)
  context.lineTo(width - 28, footerY)
  context.stroke()
  if (logo) {
    context.save()
    context.beginPath()
    context.arc(48, footerY + 28, 18, 0, Math.PI * 2)
    context.clip()
    context.drawImage(logo, 30, footerY + 10, 36, 36)
    context.restore()
    context.strokeStyle = '#e0102a'
    context.lineWidth = 2
    context.beginPath()
    context.arc(48, footerY + 28, 18, 0, Math.PI * 2)
    context.stroke()
  }
  context.strokeStyle = '#e0102a'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(76, footerY + 10)
  context.lineTo(76, footerY + 46)
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = '800 12px Orbitron, Rajdhani, sans-serif'
  context.fillText(fitText(context, `[BERZ] ${cardIngameName(member)}`, width - 160), 86, footerY + 24)
  context.fillStyle = '#ff8a8a'
  context.font = '700 12px Rajdhani, sans-serif'
  context.fillText(`Pilot ID ${member.pilotId || 'none'}`, 86, footerY + 42)
  context.strokeStyle = '#e0102a'
  context.beginPath()
  context.moveTo(width - 78, footerY + 10)
  context.lineTo(width - 78, footerY + 46)
  context.stroke()
  context.fillStyle = '#ffffff'
  context.font = '800 28px Orbitron, Rajdhani, sans-serif'
  context.textAlign = 'right'
  context.fillText(cardNumber(member.order), width - 32, footerY + 40)
  context.textAlign = 'left'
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

function resolvedBirthday(member: ComputedMember, lookupMembers: Member[]) {
  return member.birthday ?? mainMember(lookupMembers, member)?.birthday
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
  drawCardFrame({
    context,
    member: input.member,
    archives: input.archives,
    seasonTarget: input.seasonTarget,
    birthday: resolvedBirthday(input.member, input.lookupMembers),
    ...assets,
    pulse: 0.6,
  })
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
    drawCardFrame({
      context,
      member: input.member,
      archives: input.archives,
      seasonTarget: input.seasonTarget,
      birthday: resolvedBirthday(input.member, input.lookupMembers),
      ...assets,
      pulse,
    })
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
