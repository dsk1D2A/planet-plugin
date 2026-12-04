/**
 * 星布谷地插件 - 图片缓存
 *
 * 头像、友邻图标来自米游社 CDN，渲染时转成 data URI，
 * 避免 puppeteer 因网络波动导致截图空白；同时做磁盘缓存。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { md5, log } from './util.js'

const ROOT = path.dirname(fileURLToPath(new URL('../package.json', import.meta.url)))
const CACHE_DIR = path.join(ROOT, 'data', 'cache', 'img')
const memCache = new Map()
const MEM_TTL = 30 * 60 * 1000

function ensureDir () {
  try { fs.mkdirSync(CACHE_DIR, { recursive: true }) } catch {}
}

function extFromContentType (type = '') {
  if (/webp/i.test(type)) return '.webp'
  if (/jpe?g/i.test(type)) return '.jpg'
  if (/gif/i.test(type)) return '.gif'
  if (/svg/i.test(type)) return '.svg'
  return '.png'
}

/**
 * 把网络图片转换为 data URI
 * @param {string} url
 * @returns {Promise<string>} 失败时返回空字符串
 */
export async function imageToDataUri (url) {
  if (!url || typeof url !== 'string' || !/^https?:\/\//i.test(url)) return ''
  const key = md5(url)
  const cachedMem = memCache.get(key)
  if (cachedMem && Date.now() - cachedMem.at < MEM_TTL) return cachedMem.value

  ensureDir()
  const candidates = ['.png', '.webp', '.jpg', '.gif', '.svg']
  for (const ext of candidates) {
    const file = path.join(CACHE_DIR, key + ext)
    if (!fs.existsSync(file)) continue
    try {
      const buf = fs.readFileSync(file)
      const mime = ext === '.jpg' ? 'image/jpeg' : `image/${ext.slice(1)}`
      const value = `data:${mime};base64,${buf.toString('base64')}`
      memCache.set(key, { at: Date.now(), value })
      return value
    } catch {}
  }

  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13; XQ-BC52) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/111.0.0.0 Mobile Safari/537.36 miHoYoBBS/2.118.1',
        Referer: 'https://act.mihoyo.com/',
      },
    })
    clearTimeout(timer)
    if (!res.ok) return ''
    const type = res.headers.get('content-type') || ''
    const buf = Buffer.from(await res.arrayBuffer())
    if (!buf.length) return ''
    const ext = extFromContentType(type)
    try { fs.writeFileSync(path.join(CACHE_DIR, key + ext), buf) } catch {}
    const mime = ext === '.jpg' ? 'image/jpeg' : `image/${ext.slice(1)}`
    const value = `data:${mime};base64,${buf.toString('base64')}`
    memCache.set(key, { at: Date.now(), value })
    return value
  } catch (err) {
    log('debug', '[星布谷地] 图片下载失败：', url, err?.message || err)
    return ''
  }
}

/** 批量转换 */
export async function imagesToDataUri (urls = []) {
  const list = await Promise.all(urls.map(url => imageToDataUri(url)))
  return list
}
