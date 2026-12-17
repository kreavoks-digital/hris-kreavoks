// Kompresi gambar catatan sebelum disimpan sebagai base64.
// Gambar besar di-resize (sisi terpanjang maks 1600px) dan di-encode ulang
// WebP/JPEG kualitas ~0,8 supaya catatan tidak makan ruang.
// GIF (animasi) dan SVG dilewati apa adanya. Hasil tidak pernah lebih
// besar dari aslinya: kalau kompres tidak mengecilkan, pakai aslinya.

const MAX_DIMENSION = 1600
const QUALITY = 0.82
const SMALL_FILE_BYTES = 300 * 1024

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number }> {
  if ('createImageBitmap' in window) {
    try {
      const bitmap = await createImageBitmap(file)
      return { source: bitmap, width: bitmap.width, height: bitmap.height }
    } catch {
      // jatuh ke <img> di bawah
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = url
    })
    return { source: img, width: img.naturalWidth, height: img.naturalHeight }
  } finally {
    URL.revokeObjectURL(url)
  }
}

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  try {
    const step = Math.max(1, Math.floor(Math.min(width, height) / 64))
    const data = ctx.getImageData(0, 0, width, height).data
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (data[(y * width + x) * 4 + 3] < 250) return true
      }
    }
  } catch {
    return true
  }
  return false
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return readAsDataUrl(file)
  }

  let decoded: { source: CanvasImageSource; width: number; height: number }
  try {
    decoded = await decode(file)
  } catch {
    return readAsDataUrl(file)
  }

  const { source, width, height } = decoded
  const scale = Math.min(1, MAX_DIMENSION / Math.max(width, height))

  // Sudah kecil dan ringan: jangan disentuh.
  if (scale === 1 && file.size <= SMALL_FILE_BYTES) {
    return readAsDataUrl(file)
  }

  const targetW = Math.max(1, Math.round(width * scale))
  const targetH = Math.max(1, Math.round(height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = targetW
  canvas.height = targetH
  const ctx = canvas.getContext('2d')
  if (!ctx) return readAsDataUrl(file)
  ctx.drawImage(source, 0, 0, targetW, targetH)
  if ('close' in source) (source as ImageBitmap).close()

  const transparent = file.type === 'image/png' && hasTransparency(ctx, targetW, targetH)

  // WebP mendukung transparansi dan paling kecil; JPEG cadangan bila
  // browser tidak mendukung encode WebP. PNG transparan yang gagal WebP
  // tetap PNG supaya transparansinya tidak rusak.
  let compressed = canvas.toDataURL('image/webp', QUALITY)
  if (!compressed.startsWith('data:image/webp')) {
    compressed = transparent ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', QUALITY)
  }

  // Jangan pernah menyimpan yang lebih besar dari aslinya (kecuali memang
  // di-resize, hasil resize hampir selalu jauh lebih kecil).
  if (scale === 1) {
    const original = await readAsDataUrl(file)
    return compressed.length < original.length ? compressed : original
  }
  return compressed
}
