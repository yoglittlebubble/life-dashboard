/**
 * 图片压缩：最长边 1080px，WebP q0.82。
 * 单张约 100~300KB，保证一年天天配图也只占 ~100MB。
 */
export async function compressImage(file, maxEdge = 1080, quality = 0.82) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)

  const canvas = new OffscreenCanvas(w, h)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  bitmap.close()

  return canvas.convertToBlob({ type: 'image/webp', quality })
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
