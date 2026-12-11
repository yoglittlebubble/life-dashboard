/**
 * 生成唯一 id。
 * crypto.randomUUID 需要安全上下文（https 或 localhost），
 * 局域网 http 调试与部分 WebView 下不可用，必须回退，否则新增爱好/附图会直接抛错。
 */
export function uid() {
  const c = typeof crypto !== 'undefined' ? crypto : null
  if (c?.randomUUID) {
    try {
      return c.randomUUID()
    } catch {
      // 继续走回退
    }
  }
  const time = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 10)
  const rand2 = Math.random().toString(36).slice(2, 10)
  return `id-${time}-${rand}${rand2}`
}
