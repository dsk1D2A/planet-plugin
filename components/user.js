/**
 * 星布谷地插件 - 用户 Cookie 解析
 *
 * 优先复用 genshin 插件维护的米游社 Cookie 数据（NoteUser / MysUser），
 * 这样和 #绑定cookie、#刷新ck 保持同一份数据源；
 * 若 genshin 插件不存在，则退化为直接读取 Yunzai 的 sqlite 数据库。
 */
import path from 'node:path'
import { log } from './util.js'

const MEM_TTL = 5 * 60 * 1000
const memCache = new Map()

let NoteUserPromise = null
function getNoteUser () {
  if (!NoteUserPromise) {
    const url = new URL('../../genshin/model/mys/NoteUser.js', import.meta.url)
    NoteUserPromise = import(url.href).then(mod => mod.default).catch(err => {
      log('warn', '[星布谷地] 未能加载 genshin NoteUser，将使用 sqlite 直读：', err?.message || err)
      NoteUserPromise = null
      return null
    })
  }
  return NoteUserPromise
}

function normalizeCookies (ltuids, ck) {
  if (!ck) return null
  const match = String(ck).match(/(?:ltuid_v2|account_id_v2|stuid)=(\d+)/)
  const ltuid = String(ltuids || (match ? match[1] : '') || '')
  if (!ltuid || !ck) return null
  return { ltuid, ck: String(ck) }
}

/** 读取 sqlite 中的绑定（兜底方案），Node >= 22 内置 node:sqlite */
let DatabaseSync = null
try {
  ({ DatabaseSync } = await import('node:sqlite'))
} catch {}
let sqliteDB = null
let sqliteFailed = false
function getSqliteDB () {
  if (sqliteDB || sqliteFailed) return sqliteDB
  if (!DatabaseSync) {
    sqliteFailed = true
    return null
  }
  try {
    const dbFile = path.join(process.cwd(), 'data', 'db', 'data.db')
    sqliteDB = new DatabaseSync(dbFile, { readOnly: true })
    return sqliteDB
  } catch (err) {
    sqliteFailed = true
    log('warn', '[星布谷地] sqlite 打开失败：', err?.message || err)
    return null
  }
}

async function readFromSqlite (qq) {
  const db = getSqliteDB()
  if (!db) return []
  try {
    const user = db.prepare('SELECT ltuids FROM Users WHERE id = ?').get(String(qq))
    if (!user || !user.ltuids) return []
    const result = []
    const mysStmt = db.prepare('SELECT ck FROM MysUsers WHERE ltuid = ?')
    for (const ltuid of String(user.ltuids).split(',').map(i => i.trim()).filter(Boolean)) {
      const row = mysStmt.get(ltuid)
      const item = normalizeCookies(ltuid, row?.ck)
      if (item) result.push(item)
    }
    return result
  } catch (err) {
    log('warn', '[星布谷地] sqlite 读取绑定失败：', err?.message || err)
    return []
  }
}

/**
 * 获取某个 QQ 绑定的米游社 Cookie 列表
 * @param {number|string} qq
 * @param {{ force?: boolean }} options
 * @returns {Promise<Array<{ltuid: string, ck: string}>>}
 */
export async function getUserCookies (qq, options = {}) {
  const key = String(qq)
  if (!key || key === 'undefined' || key === 'null') return []
  const cached = memCache.get(key)
  if (!options.force && cached && Date.now() - cached.at < MEM_TTL) return cached.list

  let list = []
  try {
    const NoteUser = await getNoteUser()
    if (NoteUser) {
      const user = await NoteUser.create(Number(key) || key)
      for (const [ltuid, mys] of Object.entries(user?.mysUsers || {})) {
        const item = normalizeCookies(ltuid, mys?.ck)
        if (item) list.push(item)
      }
    }
  } catch (err) {
    log('warn', `[星布谷地] NoteUser 读取 ${key} 失败：`, err?.message || err)
  }

  if (!list.length) list = await readFromSqlite(key)

  // 去重
  const seen = new Set()
  list = list.filter(item => {
    if (seen.has(item.ltuid)) return false
    seen.add(item.ltuid)
    return true
  })

  memCache.set(key, { at: Date.now(), list })
  return list
}

export function clearUserCache (qq) {
  if (qq === undefined) memCache.clear()
  else memCache.delete(String(qq))
}
