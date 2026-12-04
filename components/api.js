/**
 * 星布谷地插件 - 米游社接口
 *
 * 数据来源：
 *  - 米游社游戏名片  https://api-takumi-record.mihoyo.com/game_record/card/wapi/getGameRecordCard
 *  - 星布谷地名片页 https://api-takumi.mihoyo.com/event/game_record_hyg/api/hyg/{index,role/basicInfo}
 *
 * 说明：星布谷地名片接口只需要米游社 Cookie，不需要 authkey / DS 签名校验。
 * 这里仍然按米游社惯例带上 DS，避免后续接口策略调整。
 */
import crypto from 'node:crypto'

const UA = 'Mozilla/5.0 (Linux; Android 13; XQ-BC52 Build/61.2.A.0.472A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/111.0.5563.116 Mobile Safari/537.36 miHoYoBBS/2.118.1'
const DS_SALT = 'xV8v4Qu54lUKrEYFZkJhB8cuOh9Asafs'
const RECORD_HOST = 'https://api-takumi-record.mihoyo.com'
const TAKUMI_HOST = 'https://api-takumi.mihoyo.com'
const HYG_BASE = `${TAKUMI_HOST}/event/game_record_hyg`
const HYG_GAME_ID = 10

/** 区服显示名（米游社名片里的 region） */
const REGION_NAMES = {
  prod_gf_cn: '露卡之心',
  prod_qd_cn: '露卡之心 · B服',
  prod_gf_us: '美服',
  prod_gf_eu: '欧服',
  prod_gf_jp: '亚服',
  prod_gf_sg: '港澳台服',
  cn_gf01: '官服',
  cn_qd01: 'B服',
}

export class PlanetError extends Error {
  constructor (message, extra = {}) {
    super(message)
    this.name = 'PlanetError'
    Object.assign(this, extra)
  }
}

function md5 (text) {
  return crypto.createHash('md5').update(String(text)).digest('hex')
}

export function createDS (query = '', body = '') {
  const t = Math.round(Date.now() / 1000)
  const r = Math.floor(Math.random() * 900000 + 100000)
  let raw = `salt=${DS_SALT}&t=${t}&r=${r}`
  if (body) raw += `&b=${body}`
  raw += `&q=${query}`
  return `${t},${r},${md5(raw)}`
}

export function regionName (region) {
  return REGION_NAMES[region] || region || '未知区服'
}

function buildHeaders (cookie, query = '') {
  const headers = {
    Cookie: cookie,
    'User-Agent': UA,
    Referer: 'https://act.mihoyo.com/',
    Origin: 'https://act.mihoyo.com',
    Accept: 'application/json, text/plain, */*',
    'x-rpc-language': 'zh-cn',
    'x-rpc-app_version': '2.118.1',
    'x-rpc-client_type': '5',
    'x-rpc-device_id': 'cb1987c5-e39a-ede3-8138-fe3f50cbb8c3',
    'x-rpc-device_model': 'XQ-BC52',
    'x-rpc-device_name': 'Sony XQ-BC52',
    'x-rpc-sys_version': '13',
    'x-rpc-platform': '5',
    DS: createDS(query),
  }
  return headers
}

async function requestJSON (url, { cookie = '', query = '', retry = 1, timeout = 15000 } = {}) {
  let lastError
  for (let attempt = 0; attempt <= retry; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)
    try {
      const res = await fetch(url, { headers: buildHeaders(cookie, query), signal: controller.signal })
      clearTimeout(timer)
      const text = await res.text()
      let data
      try {
        data = JSON.parse(text)
      } catch {
        throw new PlanetError('米游社接口返回异常，请稍后重试', { url, raw: text.slice(0, 200) })
      }
      return data
    } catch (err) {
      clearTimeout(timer)
      lastError = err
      if (err?.name === 'AbortError') {
        lastError = new PlanetError('米游社接口请求超时，请稍后重试', { url })
      }
      if (attempt < retry) await new Promise(resolve => setTimeout(resolve, 400 + attempt * 500))
    }
  }
  if (lastError instanceof PlanetError) throw lastError
  throw new PlanetError(`米游社接口请求失败：${lastError?.message || '网络错误'}`, { url })
}

/** 组装米游社业务错误提示 */
function checkRetcode (data, options = {}) {
  const retcode = Number(data?.retcode)
  if (retcode === 0) return data
  const message = data?.message || data?.data?.message || `接口异常(retcode=${retcode})`
  if (retcode === -100 || retcode === 10001 || retcode === 10103) {
    throw new PlanetError('米游社登录状态已失效，请重新绑定 Cookie', { retcode, login: true })
  }
  if (retcode === -502) {
    throw new PlanetError('米游社接口暂时不可用，请稍后重试', { retcode, retryable: true })
  }
  throw new PlanetError(message, { retcode, ...options })
}

/**
 * 获取米游社游戏名片列表
 * @param {string} cookie 米游社 Cookie
 * @param {string|number} ltuid 米游社账号 ID
 */
export async function getGameRecordCard (cookie, ltuid) {
  const query = `uid=${ltuid}`
  const url = `${RECORD_HOST}/game_record/card/wapi/getGameRecordCard?${query}`
  const data = await requestJSON(url, { cookie, query, retry: 1 })
  return checkRetcode(data)
}

/** 从名片列表里找出星布谷地角色 */
export function pickPlanetRole (card) {
  const list = card?.data?.list || []
  const item = list.find(entry => Number(entry.game_id) === HYG_GAME_ID)
  if (!item || !item.has_role || !item.game_role_id) return null
  return {
    uid: String(item.game_role_id),
    nickname: item.nickname || '',
    level: item.level,
    region: item.region || 'prod_gf_cn',
    regionName: item.region_name || regionName(item.region),
    logo: item.logo || '',
    background: item.background_image_v2 || '',
    backgroundColor: item.background_color || '',
    data: Array.isArray(item.data) ? item.data : [],
    card: item,
  }
}

/**
 * 获取星布谷地星球基础信息（role/basicInfo）
 */
export async function getHygRoleInfo (cookie, uid, region = 'prod_gf_cn') {
  const query = `uid=${uid}&region=${region}`
  const url = `${HYG_BASE}/api/hyg/role/basicInfo?${query}`
  const data = await requestJSON(url, { cookie, query })
  return checkRetcode(data, { uid, region })
}

/**
 * 获取星布谷地星球名片数据（index）
 * 包含：入住友邻、万象收藏、背景等
 */
export async function getHygIndex (cookie, uid, region = 'prod_gf_cn') {
  const query = `uid=${uid}&region=${region}`
  const url = `${HYG_BASE}/api/hyg/index?${query}`
  const data = await requestJSON(url, { cookie, query })
  return checkRetcode(data, { uid, region })
}

/**
 * 同时拉取星布谷地角色信息与星球名片
 * @returns {{roleInfo: object, index: object}}
 */
export async function getHygPlanetData (cookie, uid, region = 'prod_gf_cn') {
  const [roleRet, indexRet] = await Promise.all([
    getHygRoleInfo(cookie, uid, region),
    getHygIndex(cookie, uid, region),
  ])
  const roleInfo = roleRet?.data
  const index = indexRet?.data
  if (!roleInfo) throw new PlanetError('未获取到星球角色信息，请稍后重试')
  return { roleInfo, index: index || {} }
}

export { HYG_GAME_ID }
