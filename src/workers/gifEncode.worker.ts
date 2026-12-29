import { applyPalette, GIFEncoder, quantize } from 'gifenc'

const workerSelf = self as unknown as {
  onmessage: ((event: MessageEvent<{ frames: ArrayBuffer[]; width: number; height: number; delay: number }>) => void) | null
  postMessage: (message: Uint8Array, transfer: Transferable[]) => void
}

workerSelf.onmessage = (event) => {
  const { frames, width, height, delay } = event.data
  const gif = GIFEncoder()
  for (const frame of frames) {
    const data = new Uint8ClampedArray(frame)
    const palette = quantize(data, 256)
    const index = applyPalette(data, palette)
    gif.writeFrame(index, width, height, { palette, delay, repeat: 0 })
  }
  gif.finish()
  const bytes = gif.bytes()
  workerSelf.postMessage(bytes, [bytes.buffer])
}
