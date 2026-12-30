import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { loadWorkerUrl } from './backendPublisher'
import { isBirthdayToday } from './birthdays'
import { formatNumber } from './calculations'
import { CARD_HEIGHT, CARD_IMAGE_MAX_RATIO, CARD_WIDTH, cardBirthdayText, cardDiscordLine, cardJoinedLine, cardPilotLine, cardPilotPlaceholder, cardStreakBadge, cardTagName } from './cardLayout'
import { mainMember } from './alts'
import { prospectInitials, resolveDiscordAvatar } from './discordAvatar'
import { thoriumStreak } from './streaks'
import { findTitle } from './titles'
import type { ComputedMember, Member, SeasonArchive } from './types'

const FRAME_COUNT = 24
const FRAME_DELAY = 80
const MAX_GIF_BYTES = 3_000_000

export function cardFileName(discordName: string, extension: 'gif' | 'png'): string {
  const safe = discordName.trim().replace(/[^\w.-]+/g, '_').replace(/^_+|_+$/g, '') || 'player'
  return `CHOZEN-${safe}-card.${extension}`
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load image'))
    image.src = src
  })
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  try {
    const response = await fetch(src, { mode: 'cors', credentials: 'omit' })
    if (!response.ok) throw new Error('Could not load image')
    const blob = await response.blob()
    const objectUrl = URL.createObjectURL(blob)
    try {
      return await loadImageElement(objectUrl)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  } catch {
    return loadImageElement(src)
  }
}

async function loadExportImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null
  const absolute = src.startsWith('/') ? new URL(src, window.location.origin).href : src
  try {
    return await loadImage(absolute)
  } catch {
    if (!/^https?:\/\//i.test(absolute)) return null
    try {
      const workerUrl = await loadWorkerUrl()
      if (!workerUrl) return null
      return await loadImage(`${workerUrl.replace(/\/$/, '')}/api/image-proxy?url=${encodeURIComponent(absolute)}`)
    } catch {
      return null
    }
  }
}

function drawCover(context: CanvasRenderingContext2D, image: HTMLImageElement, x: number, y: number, width: number, height: number) {
  const sourceRatio = image.width / image.height
  const targetRatio = width / height
  let sourceX = 0
  let sourceY = 0
  let sourceW = image.width
  let sourceH = image.height
  if (sourceRatio > targetRatio) {
    sourceW = image.height * targetRatio
    sourceX = (image.width - sourceW) / 2
  } else if (sourceRatio < targetRatio) {
    sourceH = image.width / targetRatio
    sourceY = (image.height - sourceH) / 2
  }
  context.save()
  context.beginPath()
  context.rect(x, y, width, height)
  context.clip()
  context.drawImage(image, sourceX, sourceY, sourceW, sourceH, x, y, width, height)
  context.restore()
}

function drawHoloSheen(context: CanvasRenderingContext2D, width: number, height: number, sweep: number) {
  const travel = width + height
  const origin = -height + sweep * (travel + height)
  const sheen = context.createLinearGradient(origin, 0, origin + width * 0.72, height)
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0)')
  sheen.addColorStop(0.28, 'rgba(255, 70, 170, 0.16)')
  sheen.addColorStop(0.42, 'rgba(80, 220, 255, 0.22)')
  sheen.addColorStop(0.52, 'rgba(255, 230, 90, 0.2)')
  sheen.addColorStop(0.64, 'rgba(170, 90, 255, 0.16)')
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
  context.save()
  context.globalCompositeOperation = 'screen'
  context.fillStyle = sheen
  context.fillRect(0, 0, width, height)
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
  titleIcon: HTMLImageElement | null
  pulse: number
  holoSweep?: number
}) {
  const { context, member, archives, seasonTarget, photo, logo, coin, titleIcon, pulse, holoSweep } = input
  const title = findTitle(member.title)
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
  context.restore()

  context.strokeStyle = 'rgba(140, 12, 28, 0.95)'
  context.lineWidth = 1.5
  roundRect(context, 18, 18, width - 36, height - 36, 14)
  context.stroke()

  const topY = 24
  if (logo) {
    context.save()
    roundRect(context, 28, topY, 42, 42, 8)
    context.clip()
    context.drawImage(logo, 28, topY, 42, 42)
    context.restore()
    context.strokeStyle = '#e0102a'
    context.lineWidth = 2
    roundRect(context, 28, topY, 42, 42, 8)
    context.stroke()
  }

  const name = cardTagName(member)
  context.fillStyle = '#ffffff'
  context.font = '800 20px Rajdhani, sans-serif'
  const shownName = isBirthdayToday(birthday) ? `${name} 🥳🎂` : name
  context.fillText(fitText(context, shownName, width - 118), 80, topY + 18)
  if (title) {
    if (titleIcon) context.drawImage(titleIcon, 80, topY + 24, 18, 18)
    context.fillStyle = '#f5d76e'
    context.font = '800 15px Rajdhani, sans-serif'
    context.fillText(title.name, titleIcon ? 104 : 80, topY + 38)
  }

  const streak = thoriumStreak(member, seasonTarget, archives)

  const headerBottom = title ? 78 : 70
  context.strokeStyle = '#e0102a'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(28, headerBottom)
  context.lineTo(width - 28, headerBottom)
  context.stroke()
  context.strokeStyle = '#ff5a1f'
  context.beginPath()
  context.moveTo(28, headerBottom + 4)
  context.lineTo(width * 0.55, headerBottom + 4)
  context.stroke()

  const photoX = 28
  const photoY = headerBottom + 12
  const photoW = width - 56
  const photoH = Math.floor(height * CARD_IMAGE_MAX_RATIO)
  const statsH = 58
  const statsY = photoY + photoH + 10
  const footerY = height - 62
  const abilityY = statsY + statsH + 10
  const abilityH = footerY - abilityY - 12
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
    const pilotPlaceholder = cardPilotPlaceholder(member)
    context.textAlign = 'center'
    if (pilotPlaceholder) {
      context.fillStyle = '#ff8a8a'
      context.font = '800 16px Rajdhani, sans-serif'
      context.fillText('PILOT ID', photoX + photoW / 2, photoY + photoH / 2 - 12)
      context.fillStyle = '#ffffff'
      context.font = '800 48px Rajdhani, sans-serif'
      context.fillText(pilotPlaceholder, photoX + photoW / 2, photoY + photoH / 2 + 32)
    } else {
      context.fillStyle = '#ffffff'
      context.font = '800 48px Rajdhani, sans-serif'
      context.fillText(prospectInitials(member), photoX + photoW / 2, photoY + photoH / 2 + 14)
    }
    context.textAlign = 'left'
  }
  context.restore()

  context.strokeStyle = '#8f1222'
  context.lineWidth = 2
  context.strokeRect(photoX, photoY, photoW, photoH)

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
    context.font = '800 11px Rajdhani, sans-serif'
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

  const owes = (member.thoriumCarryOver ?? 0) > 0
  const leftLines = [
    `PILOT ID: ${cardPilotLine(member)}`,
    `DISCORD: ${cardDiscordLine(member)}`,
    `BIRTHDAY: ${cardBirthdayText(birthday)}${birthday?.unconfirmed ? ' (confirm date)' : ''}`,
    `NOTES: ${member.notes?.trim() || 'none'}`,
  ]
  const rightLines = [
    `JOINED: ${cardJoinedLine(member)}`,
    owes ? `OWES: ${formatNumber(member.thoriumCarryOver ?? 0)}` : '',
  ].filter(Boolean)
  context.fillStyle = 'rgba(8, 10, 14, 0.92)'
  context.strokeStyle = '#e0102a'
  context.fillRect(28, abilityY, statsW, abilityH)
  context.strokeRect(28, abilityY, statsW, abilityH)
  context.fillStyle = '#ffffff'
  context.font = '800 15px Rajdhani, sans-serif'
  const leftWidth = owes ? statsW / 2 - 18 : statsW - 20
  const lineGap = Math.max(24, abilityH / (leftLines.length + 1))
  leftLines.forEach((line, index) => {
    const maxWidth = index === 0 && !owes ? statsW / 2 - 18 : index === 0 ? leftWidth : statsW - 20
    context.fillText(fitText(context, line, maxWidth), 36, abilityY + lineGap * (index + 1) + 4)
  })
  context.fillText(fitText(context, rightLines[0], statsW / 2 - 16), 28 + statsW / 2, abilityY + lineGap + 4)
  if (rightLines[1]) {
    context.fillText(fitText(context, rightLines[1], statsW / 2 - 16), 28 + statsW / 2, abilityY + lineGap * 3 + 4)
  }
  const badge = cardStreakBadge(streak)
  context.font = '800 15px Rajdhani, sans-serif'
  const badgeW = Math.max(148, context.measureText(badge).width + 28)
  const badgeX = (width - badgeW) / 2
  context.strokeStyle = '#e0102a'
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(32, footerY + 16)
  context.lineTo(badgeX - 12, footerY + 16)
  context.moveTo(badgeX + badgeW + 12, footerY + 16)
  context.lineTo(width - 32, footerY + 16)
  context.stroke()
  context.fillStyle = streak > 0 ? '#3a0d14' : '#1a0c0e'
  context.strokeStyle = '#e0102a'
  context.lineWidth = 1.5
  roundRect(context, badgeX, footerY, badgeW, 32, 16)
  context.fill()
  context.stroke()
  context.fillStyle = '#ffffff'
  context.textAlign = 'center'
  context.fillText(badge, width / 2, footerY + 21)
  context.textAlign = 'left'

  if (typeof holoSweep === 'number') drawHoloSheen(context, width, height, holoSweep)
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
  await Promise.all([
    document.fonts.load('700 14px Rajdhani'),
    document.fonts.load('800 20px Rajdhani'),
    document.fonts.load('800 15px Rajdhani'),
  ])
  const photoSrc = member.cardPhoto || (cardPilotPlaceholder(member) ? '' : await resolveDiscordAvatar(member))
  const title = findTitle(member.title)
  const [photo, logo, coin, titleIcon] = await Promise.all([
    loadExportImage(photoSrc),
    loadExportImage('/img/berzerker-logo.jpg'),
    loadExportImage('/img/thorium-coin.png'),
    title?.icon ? loadExportImage(title.icon) : Promise.resolve(null),
  ])
  return { photo, logo, coin, titleIcon }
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

function encodeGifMain(frames: ArrayBuffer[], width: number, height: number): Uint8Array {
  const gif = GIFEncoder()
  for (const frame of frames) {
    const data = new Uint8ClampedArray(frame)
    const palette = quantize(data, 256)
    const index = applyPalette(data, palette)
    gif.writeFrame(index, width, height, { palette, delay: FRAME_DELAY, repeat: 0 })
  }
  gif.finish()
  return gif.bytes()
}

function encodeGifWorker(frames: ArrayBuffer[], width: number, height: number): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('../workers/gifEncode.worker.ts', import.meta.url), { type: 'module' })
    const timer = window.setTimeout(() => {
      worker.terminate()
      reject(new Error('GIF worker timed out'))
    }, 20_000)
    worker.onmessage = (event: MessageEvent<Uint8Array>) => {
      window.clearTimeout(timer)
      worker.terminate()
      resolve(event.data)
    }
    worker.onerror = (event) => {
      window.clearTimeout(timer)
      worker.terminate()
      reject(new Error(event.message || 'Could not make the GIF.'))
    }
    const copies = frames.map((frame) => frame.slice(0))
    worker.postMessage({ frames: copies, width, height, delay: FRAME_DELAY }, copies)
  })
}

async function encodeGif(frames: ArrayBuffer[], width: number, height: number): Promise<Uint8Array> {
  try {
    return await encodeGifWorker(frames, width, height)
  } catch {
    return encodeGifMain(frames, width, height)
  }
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
      holoSweep: index / FRAME_COUNT,
    })
    try {
      frames.push(context.getImageData(0, 0, canvas.width, canvas.height).data.buffer.slice(0))
    } catch {
      throw new Error('Could not read the card image. The photo may be blocked by the browser.')
    }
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

function needsTabFallback(): boolean {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const safari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent)
  return ios || safari
}

export function beginCardFileExport(): Window | null {
  if (!needsTabFallback()) return null
  try {
    return window.open('about:blank', '_blank')
  } catch {
    return null
  }
}

export async function saveOrShareFile(blob: Blob, filename: string, preview?: Window | null): Promise<'shared' | 'downloaded' | 'opened'> {
  const file = new File([blob], filename, { type: blob.type })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename })
      preview?.close()
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        preview?.close()
        return 'shared'
      }
    }
  }
  const url = URL.createObjectURL(blob)
  if (preview && !preview.closed) {
    preview.location.href = url
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    return 'opened'
  }
  const link = document.createElement('a')
  if (!needsTabFallback() && 'download' in link) {
    link.href = url
    link.download = filename
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
    return 'downloaded'
  }
  const opened = window.open(url, '_blank')
  if (!opened) {
    link.href = url
    link.target = '_blank'
    link.rel = 'noopener'
    link.click()
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return 'opened'
}
