/**
 * 图片压缩：最长边 1080px，WebP q0.82。
 * 单张约 100~300KB，保证一年天天配图也只占 ~100MB。
 *
 * 能力检测与回退：
 *  - 无 createImageBitmap / OffscreenCanvas.convertToBlob（旧 iOS WKWebView）→ HTMLCanvasElement + toBlob
 *  - WebP 编码不支持 → JPEG
 */
export async function compressImage(file, maxEdge = 1080, quality = 0.82) {
  const { width, height, draw, release } = await loadSource(file)
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))

  const canvas = makeCanvas(w, h)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(draw, 0, 0, w, h)
  release()

  return encode(canvas, quality)
}

async function loadSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      return {
        width: bitmap.width,
        height: bitmap.height,
        draw: bitmap,
        release: () => bitmap.close?.(),
      }
    } catch {
      // 继续走 <img> 回退
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('图片解码失败'))
      el.src = url
    })
    return {
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      draw: img,
      release: () => URL.revokeObjectURL(url),
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas === 'function') {
    try {
      return new OffscreenCanvas(w, h)
    } catch {
      // 继续走 DOM canvas
    }
  }
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas
}

async function encode(canvas, quality) {
  if (typeof canvas.convertToBlob === 'function') {
    try {
      return await canvas.convertToBlob({ type: 'image/webp', quality })
    } catch {
      // 旧实现可能不支持 webp 编码，退回 JPEG
      try {
        return await canvas.convertToBlob({ type: 'image/jpeg', quality })
      } catch {
        // 继续走 toBlob
      }
    }
  }
  const toBlob = (type) =>
    new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('图片编码失败'))),
        type,
        quality,
      )
    })
  try {
    return await toBlob('image/webp')
  } catch {
    return toBlob('image/jpeg')
  }
}

/** Blob -> dataURL（备份导出用）。用 arrayBuffer 而非 FileReader，浏览器/Node 通用。 */
export async function blobToDataURL(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer())
  let binary = ''
  const CHUNK = 0x8000
  for (let i = 0; i < buf.length; i += CHUNK) {
    binary += String.fromCharCode(...buf.subarray(i, i + CHUNK))
  }
  const mime = blob.type || 'application/octet-stream'
  return `data:${mime};base64,${btoa(binary)}`
}

/** dataURL -> Blob（备份导入用） */
export async function dataURLToBlob(dataURL) {
  const res = await fetch(dataURL)
  return res.blob()
}
