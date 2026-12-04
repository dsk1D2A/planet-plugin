/**
 * 星布谷地插件 - 缓存
 * 优先使用 Yunzai 的全局 redis，不可用时退化为进程内存缓存。
 */
const mem = new Map()

function getRedis () {
  const redis = globalThis.redis
  if (redis && typeof redis.get === 'function' && (redis.isOpen === undefined || redis.isOpen)) return redis
  return null
}

function memGet (key) {
  const item = mem.get(key)
  if (!item) return null
  if (item.expire && item.expire < Date.now()) {
    mem.delete(key)
    return null
  }
  return item.value
}

function memSet (key, value, ttl) {
  mem.set(key, { value, expire: ttl > 0 ? Date.now() + ttl * 1000 : 0 })
}

export async function cacheGet (key) {
  const redis = getRedis()
  if (redis) {
    try {
      const value = await redis.get(key)
      if (value !== null && value !== undefined) return JSON.parse(value)
    } catch {}
  }
  return memGet(key)
}

export async function cacheSet (key, value, ttl = 300) {
  memSet(key, value, ttl)
  const redis = getRedis()
  if (redis && ttl > 0) {
    try {
      await redis.setEx(key, ttl, JSON.stringify(value))
    } catch {}
  }
}

export async function cacheDel (key) {
  mem.delete(key)
  const redis = getRedis()
  if (redis) {
    try { await redis.del(key) } catch {}
  }
}

export function memoryGet (key) {
  return memGet(key)
}

export function memorySet (key, value, ttl = 300) {
  memSet(key, value, ttl)
}
