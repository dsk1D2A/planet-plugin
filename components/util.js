/**
 * 星布谷地插件 - 通用工具
 */
import crypto from 'node:crypto'

export const PLUGIN_KEY = 'planet-plugin'
export const PLUGIN_NAME = '星布谷地'

export function md5 (text) {
  return crypto.createHash('md5').update(String(text)).digest('hex')
}

export function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export function log (level, ...args) {
  const logger = globalThis.logger
  if (logger && typeof logger[level] === 'function') {
    try {
      logger[level](...args)
      return
    } catch {}
  }
  const fallback = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log
  fallback(...args)
}

/** 千分位 */
export function fmtNum (value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value ?? 0)
  return num.toLocaleString('zh-CN')
}

/** 百分比，保留一位小数（percent 形如 4.2） */
export function fmtPercent (percent, digits = 1) {
  const num = Number(percent)
  if (!Number.isFinite(num)) return '0%'
  const fixed = Number(num.toFixed(digits))
  return `${fixed}%`
}

/** 截断文本，按字符数 */
export function cut (text, len = 12) {
  const str = String(text ?? '')
  return str.length > len ? `${str.slice(0, len - 1)}…` : str
}

export function escapeHtml (text) {
  return String(text ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]))
}

/** 简单并发池：限制同时执行的任务数 */
export async function mapLimit (list, limit, handler) {
  const items = Array.isArray(list) ? list : []
  const results = new Array(items.length)
  let cursor = 0
  const workers = new Array(Math.max(1, Math.min(limit, items.length))).fill(0).map(async () => {
    while (cursor < items.length) {
      const index = cursor++
      try {
        results[index] = await handler(items[index], index)
      } catch (err) {
        results[index] = undefined
      }
    }
  })
  await Promise.all(workers)
  return results
}

export function formatTime (date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** 毫秒时间戳 -> 简短时间（用于显示数据更新时间） */
export function timeAgo (timestamp) {
  const diff = Math.max(0, Date.now() - Number(timestamp || 0))
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 60 * 60 * 1000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / 3600000)}小时前`
  return `${Math.floor(diff / 86400000)}天前`
}
