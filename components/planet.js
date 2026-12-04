/**
 * 星布谷地插件 - 业务层
 *
 * 负责 Cookie -> 星球角色 -> 名片数据的解析与缓存，
 * 以及群友 UID 列表的聚合。
 */
import {
  getGameRecordCard,
  pickPlanetRole,
  getHygRoleInfo,
  getHygPlanetData,
  regionName,
  PlanetError,
} from './api.js'
import { getUserCookies } from './user.js'
import { imageToDataUri } from './image.js'
import { cacheGet, cacheSet } from './cache.js'
import Config from './config.js'
import { fmtNum, fmtPercent, formatTime, log, mapLimit, cut } from './util.js'

const ROLE_CACHE = 'planet-plugin:cache:role:'
const PANEL_CACHE = 'planet-plugin:cache:panel:'
const GROUP_CACHE = 'planet-plugin:cache:group:'
const GALAXY_CACHE = 'planet-plugin:cache:galaxy:'

/** 开局星系：galaxy_type 1=禾夏（绿色水乡），2=塔法（金色草原） */
export const GALAXY_META = {
  1: { label: '禾夏', className: 'hexia' },
  2: { label: '塔法', className: 'tafa' },
}

/** 万象收藏分类：名称/图标/颜色取米游社官方名片页 */
export const CATEGORY_META = {
  1: { name: '生物', icon: 'cat-bio.png', color: '#4FAE8B', soft: 'rgba(79,174,139,.14)' },
  2: { name: '植物', icon: 'cat-plant.png', color: '#79A83F', soft: 'rgba(121,168,63,.14)' },
  3: { name: '菜肴', icon: 'cat-food.png', color: '#C98E2C', soft: 'rgba(201,142,44,.14)' },
  4: { name: '家具', icon: 'cat-furniture.png', color: '#B27433', soft: 'rgba(178,116,51,.14)' },
  5: { name: '服饰', icon: 'cat-clothes.png', color: '#B87E5C', soft: 'rgba(184,126,92,.14)' },
  6: { name: '杂物', icon: 'cat-misc.png', color: '#6D83A3', soft: 'rgba(109,131,163,.14)' },
}

/** 从名片 data 数组里取指定名称的统计值 */
function statValue (planet, name) {
  const list = planet?.data || []
  const item = list.find(entry => entry?.name === name)
  return item?.value ?? ''
}

function toNumber (value, fallback = 0) {
  if (value === undefined || value === null || value === '') return fallback
  const num = Number(String(value).replace(/[,%\s]/g, ''))
  return Number.isFinite(num) ? num : fallback
}

/** 名片统计值 -> 数字，缺失时返回 null（用于区分“0”和“没有数据”） */
function statNumber (planet, name) {
  const raw = statValue(planet, name)
  if (raw === undefined || raw === null || String(raw).trim() === '') return null
  const num = Number(String(raw).replace(/[,%\s]/g, ''))
  return Number.isFinite(num) ? num : null
}

/**
 * 获取某米游社账号的星布谷地角色（带缓存）
 * @returns {Promise<{ltuid, card, planet}|null>}
 */
export async function getPlanetRoleByLtuid (ltuid, ck, options = {}) {
  if (!ltuid || !ck) return null
  const key = `${ROLE_CACHE}${ltuid}`
  if (!options.force) {
    const cached = await cacheGet(key)
    if (cached) return cached.empty ? null : cached
  }
  try {
    const card = await getGameRecordCard(ck, ltuid)
    const planet = pickPlanetRole(card)
    const result = planet ? { ltuid: String(ltuid), planet } : null
    await cacheSet(key, result || { empty: true, at: Date.now() }, planet ? Config.get('roleCacheTTL') : 120)
    return result
  } catch (err) {
    log('debug', `[星布谷地] 读取 ltuid:${ltuid} 游戏名片失败：`, err?.message || err)
    throw err
  }
}

/**
 * 获取星球名片数据（role/basicInfo + index，带缓存）
 */
export async function getPlanetPanelData (uid, region, ck, options = {}) {
  const key = `${PANEL_CACHE}${uid}:${region}`
  if (!options.force) {
    const cached = await cacheGet(key)
    if (cached) return { ...cached, cached: true }
  }
  const { roleInfo, index } = await getHygPlanetData(ck, uid, region)
  const result = { roleInfo, index, at: Date.now() }
  await cacheSet(key, result, Config.get('panelCacheTTL'))
  return { ...result, cached: false }
}

/**
 * 获取星球所属星系（禾夏 / 塔法），带缓存
 * role/basicInfo 里的 galaxy_type：1=禾夏，2=塔法，0=未选择
 * @returns {Promise<{galaxyName, galaxyType, landName, treeLevel, loginDays, online, nickname}|null>}
 */
export async function getPlanetGalaxy (uid, region, ck, options = {}) {
  if (!uid || !ck) return null
  const key = `${GALAXY_CACHE}${uid}:${region}`
  if (!options.force) {
    const cached = await cacheGet(key)
    if (cached) return cached
  }
  try {
    const ret = await getHygRoleInfo(ck, uid, region)
    const info = ret?.data || {}
    const galaxyType = toNumber(info.galaxy_type)
    const galaxyName = info.galaxy_name || (galaxyType === 1 ? '禾夏' : galaxyType === 2 ? '塔法' : '')
    const result = {
      galaxyName,
      galaxyType,
      landName: info.main_land_name || '',
      treeLevel: toNumber(info.planet_tree_level),
      loginDays: toNumber(info.cumulative_login_days),
      online: !!info.is_online,
      nickname: info.nickname || '',
    }
    if (galaxyName) await cacheSet(key, result, Config.get('roleCacheTTL'))
    return result
  } catch (err) {
    log('debug', `[星布谷地] 读取 UID:${uid} 星系信息失败：`, err?.message || err)
    return null
  }
}

/**
 * 解析当前用户（或指定 UID）的星球名片
 * @param {object} e Yunzai 事件
 * @param {{ uid?: string, region?: string, force?: boolean }} options
 */
export async function resolvePlanet (e, options = {}) {
  const cookies = await getUserCookies(e.user_id)
  if (!cookies.length) {
    throw new PlanetError('还没有绑定米游社 Cookie，请先发送 #绑定cookie 再试~', { needCookie: true })
  }
  const force = !!options.force

  // 指定 UID：使用自己的 Cookie 查询任意公开名片
  if (options.uid) {
    const uid = String(options.uid)
    const region = options.region || 'prod_gf_cn'
    const panel = await getPlanetPanelData(uid, region, cookies[0].ck, { force })
    return {
      ...panel,
      ltuid: cookies[0].ltuid,
      ck: cookies[0].ck,
      planet: {
        uid,
        nickname: panel.roleInfo?.nickname || '',
        region,
        regionName: regionName(region),
        data: [],
      },
      isSelf: String(uid) === String(await selfPlanetUid(cookies, force)),
    }
  }

  // 未指定 UID：从绑定 Cookie 里找自己的星布谷地角色
  let lastError = null
  for (const cookie of cookies) {
    try {
      const role = await getPlanetRoleByLtuid(cookie.ltuid, cookie.ck, { force })
      if (!role?.planet) continue
      const panel = await getPlanetPanelData(role.planet.uid, role.planet.region, cookie.ck, { force })
      return {
        ...panel,
        ltuid: cookie.ltuid,
        ck: cookie.ck,
        planet: { ...role.planet, ...(panel.roleInfo || {}) },
        isSelf: true,
      }
    } catch (err) {
      lastError = err
      if (err?.login) break
    }
  }
  if (lastError?.login) throw lastError
  throw new PlanetError('没有在米游社找到你的星布谷地角色\n可能还没有创建角色，或 Cookie 已失效（可发送 #刷新ck）', { noRole: true })
}

async function selfPlanetUid (cookies, force) {
  for (const cookie of cookies) {
    try {
      const role = await getPlanetRoleByLtuid(cookie.ltuid, cookie.ck, { force })
      if (role?.planet?.uid) return role.planet.uid
    } catch {}
  }
  return ''
}

/**
 * 组装面板模板数据
 */
export async function buildPanelData ({ planet, roleInfo, index = {}, updatedAt = Date.now(), isSelf = true }) {
  const [avatar, neighborIcons] = await Promise.all([
    imageToDataUri(roleInfo?.avatar),
    Promise.all((index?.npc_list || []).map(item => imageToDataUri(item?.icon))),
  ])

  const codex = index?.codex || {}
  const totalProgress = codex?.total_progress || {}
  const percent = toNumber(totalProgress.percent ?? statValue(planet, '万象收藏完成度'))
  const collected = toNumber(totalProgress.cur)
  const total = toNumber(totalProgress.total)
  const codexScore = toNumber(codex?.codex_score)
  const categoryList = (Array.isArray(codex?.list) ? codex.list : [])
    .map(item => {
      const meta = CATEGORY_META[Number(item?.id)] || {}
      const cur = toNumber(item?.cur)
      const catTotal = toNumber(item?.total)
      return {
        id: Number(item?.id) || 0,
        name: meta.name || item?.name || '未知',
        icon: meta.icon || '',
        color: meta.color || '#B27433',
        soft: meta.soft || 'rgba(178,116,51,.14)',
        cur,
        total: catTotal,
        curText: fmtNum(cur),
        totalText: fmtNum(catTotal),
        percent: catTotal > 0 ? Math.min(100, (cur / catTotal) * 100) : 0,
        percentText: catTotal > 0 ? `${((cur / catTotal) * 100).toFixed(1)}%` : '0%',
      }
    })
    .sort((a, b) => a.id - b.id)

  const neighbors = (index?.npc_list || []).map((item, i) => ({
    id: item?.id,
    name: item?.name_mi18n || '神秘友邻',
    icon: neighborIcons[i] || '',
    favorLevel: toNumber(item?.favor_level),
    favorText: item?.favor_level !== undefined ? `牵绊 Lv.${toNumber(item?.favor_level)}` : '已入住',
  }))

  const cardDays = statNumber(planet, '入住天数')
  const cardFriends = statNumber(planet, '相识友邻数')
  const days = cardDays !== null ? cardDays : toNumber(roleInfo?.cumulative_login_days)
  const friendCount = cardFriends !== null ? cardFriends : neighbors.length
  const houseScoreRaw = String(statValue(planet, '房屋评分') ?? '').trim()
  const houseScore = houseScoreRaw && houseScoreRaw !== '0' ? houseScoreRaw : '-'
  const treeLevel = toNumber(roleInfo?.planet_tree_level)
  const galaxyName = roleInfo?.galaxy_name || '未知星系'
  const landName = roleInfo?.main_land_name || ''
  const planetName = landName ? `${landName}星` : '待命名星球'
  const nick = roleInfo?.nickname || planet?.nickname || '旅行者'

  return {
    updatedAt,
    updatedAtText: formatTime(updatedAt),
    isSelf,
    nickname: nick,
    nicknameShort: cut(nick, 14),
    uid: String(planet?.uid || ''),
    regionName: planet?.regionName || regionName(planet?.region),
    avatar,
    online: !!roleInfo?.is_online,
    galaxyName,
    planetName,
    days,
    daysText: fmtNum(days),
    treeLevel,
    houseScore,
    friendCount,
    friendsText: fmtNum(friendCount),
    neighbors,
    hasNeighbors: neighbors.length > 0,
    neighborCount: neighbors.length,
    codex: {
      percent,
      percentText: fmtPercent(percent),
      collected,
      total,
      collectedText: fmtNum(collected),
      totalText: fmtNum(total),
      score: codexScore,
      scoreText: fmtNum(codexScore),
      list: categoryList,
      tip: percent >= 100 ? '太厉害了！万象收藏已全部点亮！' : '继续探索星海，解锁更多万象收藏吧~',
    },
  }
}

/**
 * 获取群友的星球 UID 列表
 * @param {object} e Yunzai 事件
 * @param {{ force?: boolean }} options
 */
export async function getGroupPlanetRows (e, options = {}) {
  const groupId = String(e.group_id || e.group?.group_id || '')
  if (!groupId) throw new PlanetError('这个指令需要在群聊里使用哦~')

  const cfg = Config.all()
  const cacheKey = `${GROUP_CACHE}${groupId}:${cfg.groupMax}`
  if (!options.force) {
    const cached = await cacheGet(cacheKey)
    if (cached) return { ...cached, cached: true }
  }

  const memberMap = await getGroupMemberMap(e)
  if (!memberMap || !memberMap.size) throw new PlanetError('暂时获取不到本群成员列表，请稍后再试~')

  let members = [...memberMap.entries()].map(([userId, info]) => {
    const user = info || {}
    return {
      qq: String(userId),
      name: user.card || user.nickname || `QQ ${userId}`,
      nickname: user.nickname || '',
      role: user.role,
    }
  })

  const selfId = String(e.self_id || '')
  members = members.filter(item => item.qq !== selfId)
  const truncated = members.length > cfg.groupMax
  if (truncated) members = members.slice(0, cfg.groupMax)

  const rows = await mapLimit(members, 8, async member => {
    let cookies = []
    try {
      cookies = await getUserCookies(member.qq)
    } catch (err) {
      log('warn', `[星布谷地] 读取群友 ${member.qq} 绑定失败：`, err?.message || err)
    }
    if (!cookies.length) return null

    let planet = null
    let ltuid = ''
    let cookieUsed = null
    let loginError = false
    for (const cookie of cookies) {
      try {
        const role = await getPlanetRoleByLtuid(cookie.ltuid, cookie.ck, { force: options.force })
        ltuid = cookie.ltuid
        if (role?.planet) {
          planet = role.planet
          cookieUsed = cookie
          break
        }
      } catch (err) {
        if (err?.login) loginError = true
      }
    }

    // 没有创建星球的群友（含 Cookie 失效的）不进列表
    if (!planet) return null

    const galaxy = cookieUsed
      ? await getPlanetGalaxy(planet.uid, planet.region, cookieUsed.ck, { force: options.force })
      : null
    // 有名片角色但还没有选择星系（没真正进游戏）的，同样视为“没玩”，不进列表
    if (galaxy && galaxy.galaxyType === 0) return null
    const galaxyType = galaxy?.galaxyType || 0
    const galaxyMeta = GALAXY_META[galaxyType] || {}
    const galaxyName = galaxy?.galaxyName || galaxyMeta.label || '未知'
    const days = toNumber(statValue(planet, '入住天数')) || toNumber(galaxy?.loginDays)

    return {
      qq: member.qq,
      name: member.name,
      nickname: member.nickname,
      ltuid,
      loginError,
      planetUid: planet.uid,
      gameNickname: planet.nickname || galaxy?.nickname || '',
      region: planet.region || '',
      regionName: planet.regionName || '',
      level: planet.level ?? 0,
      days,
      daysText: `${fmtNum(days)}天`,
      galaxyType,
      galaxyName,
      galaxyLabel: galaxyName,
      galaxyClass: galaxyMeta.className || 'unknown',
      landName: galaxy?.landName || '',
      treeLevel: galaxy?.treeLevel ?? 0,
    }
  })

  const withRole = rows.filter(Boolean)
  // 按星布谷地 UID 从小到大排序（不再按入住天数 / 收藏进度排序）
  withRole.sort((a, b) => {
    const ua = Number(a.planetUid)
    const ub = Number(b.planetUid)
    if (Number.isFinite(ua) && Number.isFinite(ub) && ua !== ub) return ua - ub
    return String(a.planetUid).localeCompare(String(b.planetUid))
  })

  // 列表头像（仅已入住星球的群友需要）
  await mapLimit(withRole, 6, async row => {
    row.avatar = await imageToDataUri(`https://q1.qlogo.cn/g?b=qq&nk=${row.qq}&s=100`)
  })

  const hexiaCount = withRole.filter(row => row.galaxyClass === 'hexia').length
  const tafaCount = withRole.filter(row => row.galaxyClass === 'tafa').length

  const groupName = e.group?.group_name || e.group?.name || `群 ${groupId}`
  const data = {
    groupId,
    groupName,
    updatedAt: Date.now(),
    updatedAtText: formatTime(),
    totalMembers: memberMap.size,
    checkedMembers: members.length,
    truncated,
    withRoleCount: withRole.length,
    hexiaCount,
    tafaCount,
    rows: withRole,
    cached: false,
  }
  await cacheSet(cacheKey, data, cfg.groupCacheTTL)
  return data
}

async function getGroupMemberMap (e) {
  const group = e.group
  if (!group) return null
  try {
    if (typeof group.getMemberMap === 'function') {
      const map = await group.getMemberMap()
      if (map && typeof map.size === 'number') return map
    }
  } catch (err) {
    log('warn', '[星布谷地] getMemberMap 失败，尝试成员数组：', err?.message || err)
  }
  try {
    if (typeof group.getMemberArray === 'function') {
      const array = await group.getMemberArray()
      return new Map((array || []).map(item => [item.user_id, item]))
    }
  } catch (err) {
    log('warn', '[星布谷地] getMemberArray 失败：', err?.message || err)
  }
  try {
    if (typeof group.getMemberList === 'function') {
      const list = await group.getMemberList()
      const map = new Map()
      for (const item of list || []) {
        if (typeof item === 'object' && item?.user_id) map.set(item.user_id, item)
        else map.set(item, { user_id: item })
      }
      return map
    }
  } catch {}
  return null
}

export { regionName }
