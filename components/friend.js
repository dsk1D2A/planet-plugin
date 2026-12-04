/**
 * 星布谷地插件 - 友邻数据
 *
 * 数据文件：plugins/planet-plugin/data/friends.json
 * 内容：友邻来源、喜爱礼物（含攻略图高亮）、好感词条、反感词条、官方头像
 * 说明：替换数据文件后无需重启（按修改时间自动重载）。
 */
import fs from 'node:fs'
import { log } from './util.js'
import { normalizeText } from './recipe.js'

const DATA_FILE = new URL('../data/friends.json', import.meta.url)

/** 查询时可省略的后缀（「云果喜好」「云果的礼物」等） */
const QUERY_SUFFIXES = [
  '的喜好', '的爱好', '喜欢什么', '喜欢的东西', '讨厌什么', '不喜欢什么',
  '喜好', '爱好', '喜欢', '讨厌', '反感', '送礼', '礼物', '怎么送', '送什么',
]

let cache = { mtimeMs: 0, data: null }

function emptyData () {
  return {
    title: '星布谷地 · 友邻手册',
    source: '',
    version: '',
    updatedAt: '',
    desc: '',
    notes: [],
    groups: [],
    friends: [],
  }
}

/** 读取数据文件（带 mtime 缓存，改文件后自动生效） */
export function loadFriendData () {
  try {
    const stat = fs.statSync(DATA_FILE)
    if (cache.data && stat.mtimeMs === cache.mtimeMs) return cache.data
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    const data = normalizeData(raw)
    cache = { mtimeMs: stat.mtimeMs, data }
    return data
  } catch (err) {
    log('error', '[星布谷地] 友邻数据读取失败：', err?.message || err)
    return emptyData()
  }
}

/** 补齐派生字段，保证手工更新数据文件时也足够健壮 */
function normalizeData (raw = {}) {
  const base = emptyData()
  const groups = (Array.isArray(raw.groups) ? raw.groups : []).map((g, index) => ({
    id: String(g.id || `group${index}`),
    name: String(g.name || '未分类'),
    desc: String(g.desc || ''),
    color: g.color || '#6f9fd8',
    bg: g.bg || 'linear-gradient(135deg, #eef4fb 0%, #dfeaf6 60%, #cfdff0 100%)',
  }))
  const groupMap = new Map(groups.map(g => [g.id, g]))

  const friends = (Array.isArray(raw.friends) ? raw.friends : []).map((f, index) => {
    const name = String(f.name || '').trim()
    const group = groupMap.get(f.group) || groups[0] || { id: 'default', name: '未分类', desc: '', color: '#6f9fd8', bg: '' }
    const gifts = (Array.isArray(f.gifts) ? f.gifts : [])
      .map((g, gi) => {
        const item = typeof g === 'string' ? { name: g } : (g || {})
        return {
          name: String(item.name || '').trim(),
          hot: !!item.hot,
          index: gi,
          tag: String(item.tag || '').trim(),
        }
      })
      .filter(g => g.name)
    const aliases = [...new Set((Array.isArray(f.aliases) ? f.aliases : [])
      .map(a => String(a || '').trim())
      .filter(a => a && a !== name && a.toLowerCase() !== name.toLowerCase()))]
    return {
      ...f,
      index,
      name,
      id: String(f.id || name || `friend${index}`),
      en: String(f.en || '').trim(),
      aliases,
      group: group.id,
      groupName: group.name,
      groupDesc: group.desc,
      groupColor: group.color,
      groupBg: group.bg,
      icon: typeof f.icon === 'string' ? f.icon : '',
      gifts,
      giftsCount: gifts.length,
      hotGifts: gifts.filter(g => g.hot),
      likes: (Array.isArray(f.likes) ? f.likes : []).map(String).filter(Boolean),
      dislikes: (Array.isArray(f.dislikes) ? f.dislikes : []).map(String).filter(Boolean),
      initial: name.slice(0, 1),
    }
  })

  return {
    ...base,
    ...raw,
    groups,
    friends,
    updatedText: raw.version ? `数据版本 ${raw.version}` : '',
  }
}

export function allFriends () {
  return loadFriendData().friends
}

export function allGroups () {
  return loadFriendData().groups
}

export function friendCount () {
  return allFriends().length
}

/** 友邻名称 + 英文名 + 别名（用于正则与匹配） */
export function friendNames (friend) {
  return [friend.name, friend.en, ...(friend.aliases || [])].filter(Boolean)
}

/** 精确匹配：名称 / 英文名 / 别名（忽略空格与标点） */
export function findFriend (query) {
  const key = normalizeText(query)
  if (!key) return null
  return allFriends().find(f => friendNames(f).some(name => normalizeText(name) === key)) || null
}

/** 去掉「喜好 / 礼物 / 讨厌」等后缀 */
export function stripQuerySuffix (query) {
  let key = normalizeText(query)
  for (const suffix of QUERY_SUFFIXES) {
    if (key.length > suffix.length && key.endsWith(suffix)) {
      key = key.slice(0, -suffix.length)
      break
    }
  }
  return key
}

/**
 * 宽松匹配：先去掉后缀精确匹配，再按包含关系找候选
 * @returns {{ friend: object|null, candidates: object[] }}
 */
export function resolveFriend (query) {
  const key = stripQuerySuffix(query)
  if (!key) return { friend: null, candidates: [] }
  const exact = allFriends().find(f => friendNames(f).some(name => normalizeText(name) === key))
  if (exact) return { friend: exact, candidates: [exact] }
  const candidates = allFriends().filter(f => friendNames(f).some(name => {
    const norm = normalizeText(name)
    return norm.includes(key) || (key.length >= 1 && key.includes(norm))
  }))
  return { friend: candidates.length === 1 ? candidates[0] : null, candidates }
}

/** 详情页数据 */
export function buildDetailData (friend, iconUri = '') {
  const data = loadFriendData()
  const f = friend || {}
  return {
    ...f,
    icon: iconUri || '',
    likesCount: f.likes?.length || 0,
    dislikesCount: f.dislikes?.length || 0,
    source: data.source || '',
    title: data.title || '',
    updatedText: data.updatedText || '',
    notes: data.notes || [],
  }
}

/**
 * 列表页数据：按来源分组
 * @param {string} keyword 可选：来源名（初始 / 禾夏 / 塔法 / 冰雪季）或友邻名
 */
export function buildListData (keyword = '') {
  const data = loadFriendData()
  const raw = String(keyword ?? '').trim()
  const key = normalizeText(raw)
  let friends = data.friends
  let filterLabel = ''

  if (key) {
    const group = data.groups.find(g => normalizeText(g.name) === key)
    if (group) {
      friends = friends.filter(f => f.group === group.id)
      filterLabel = group.name
    } else {
      const hit = friends.filter(f => friendNames(f).some(name => normalizeText(name).includes(key)))
      if (hit.length) {
        friends = hit
        filterLabel = `「${raw}」`
      }
    }
  }

  const groups = data.groups
    .map(g => {
      const items = friends
        .filter(f => f.group === g.id)
        .map(f => ({
          id: f.id,
          name: f.name,
          en: f.en,
          aliases: f.aliases,
          initial: f.initial,
          icon: f.icon,
          hotCount: f.hotGifts.length,
          giftsCount: f.giftsCount,
          likeTop: f.likes.slice(0, 3),
        }))
      return { ...g, count: items.length, items }
    })
    .filter(g => g.count > 0)

  return {
    title: data.title || '',
    source: data.source || '',
    updatedText: data.updatedText || '',
    notes: data.notes || [],
    keyword: raw,
    filterLabel,
    total: friends.length,
    allTotal: data.friends.length,
    groups,
  }
}
