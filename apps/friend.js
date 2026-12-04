/**
 * 星布谷地 - 友邻手册
 *
 * 指令：
 *   ^友邻 / ^友邻列表            查看全部友邻（按来源：初始 / 禾夏 / 塔法 / 冰雪季）
 *   ^友邻 禾夏                   只看某个来源的友邻
 *   ^云果                        查看友邻详情（^ 为星布谷地专用前缀）
 *   云果喜好 / ^云果喜好         同上，可省略 ^，带「喜好 / 礼物 / 喜欢什么」等后缀即可
 *
 * 友邻数据：plugins/planet-plugin/data/friends.json（替换文件后自动生效）
 */
import plugin from '../../../lib/plugins/plugin.js'
import Config from '../components/config.js'
import { imageToDataUri } from '../components/image.js'
import {
  allFriends,
  buildDetailData,
  buildListData,
  findFriend,
  friendNames,
  resolveFriend,
  stripQuerySuffix,
} from '../components/friend.js'
import { escapeReg } from '../components/recipe.js'
import { log } from '../components/util.js'

export class PlanetFriend extends plugin {
  constructor () {
    const names = allFriends()
      .flatMap(friendNames)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map(escapeReg)
    const nameAlt = names.length ? names.join('|') : '\\u0000'
    // 「云果喜好」「云果的礼物」这类写法可以省略 ^
    const SUFFIX = '(?:的)?\\s*(?:喜好|爱好|喜欢什么|喜欢的东西|喜欢|讨厌什么|讨厌|反感|送礼|礼物|怎么送|送什么)'
    super({
      name: '星布谷地·友邻',
      dsc: '星布谷地友邻手册：喜爱礼物、好感词条与反感词条',
      event: 'message',
      priority: -90000,
      rule: [
        {
          reg: /^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:友邻|邻居|住民|居民)(?:手册|图鉴|列表|大全|图)?\s*(.*)$/i,
          fnc: 'neighborList',
        },
        {
          reg: new RegExp(`^\\^+\\s*(?:星布谷地|星布|谷地)?\\s*(${nameAlt})\\s*$`, 'i'),
          fnc: 'neighborDetail',
        },
        {
          reg: new RegExp(`^(?:\\^+)?\\s*(?:星布谷地|星布|谷地)?\\s*(${nameAlt})\\s*${SUFFIX}\\s*$`, 'i'),
          fnc: 'neighborPrefer',
        },
      ],
    })
  }

  /** ^友邻 [来源/友邻名] */
  async neighborList () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const matched = msg.match(/^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:友邻|邻居|住民|居民)(?:手册|图鉴|列表|大全|图)?\s*(.*)$/is)
    const keyword = (matched?.[1] || '').trim()

    // ^友邻 云果：直接看该友邻详情
    if (keyword) {
      const friend = findFriend(keyword)
      if (friend) return this.showDetail(friend)
    }

    const data = buildListData(keyword)
    if (keyword && !data.filterLabel) {
      const { candidates } = resolveFriend(keyword)
      const hint = candidates.length
        ? `没有找到「${keyword}」，猜你想看：${candidates.slice(0, 8).map(f => f.name).join(' / ')}`
        : `没有找到与「${keyword}」相关的友邻~`
      await this.e.reply(`${hint}\n发送 ^友邻 查看全部友邻，或发送 友邻名喜好（如 云果喜好）`)
      return true
    }

    await this.renderList(data)
    return true
  }

  /** ^云果 */
  async neighborDetail () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const name = msg.replace(/^\^+\s*(?:星布谷地|星布|谷地)?\s*/, '').trim()
    const friend = findFriend(name)
    if (!friend) return false
    return this.showDetail(friend)
  }

  /** 云果喜好 / ^云果的礼物 */
  async neighborPrefer () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const query = msg
      .replace(/^(?:\^+)?\s*(?:星布谷地|星布|谷地)?\s*/, '')
      .trim()
    const key = stripQuerySuffix(query)
    const friend = findFriend(key)
    if (friend) return this.showDetail(friend)
    const { candidates } = resolveFriend(key)
    if (candidates.length === 1) return this.showDetail(candidates[0])
    if (candidates.length > 1) {
      await this.e.reply(`找到了多位相关的友邻：${candidates.slice(0, 8).map(f => f.name).join(' / ')}\n发送 ^友邻名 查看详情`)
      return true
    }
    return false
  }

  async showDetail (friend) {
    let icon = ''
    try {
      icon = await imageToDataUri(friend.icon)
    } catch (err) {
      log('debug', '[星布谷地] 友邻头像获取失败：', err?.message || err)
    }
    const data = buildDetailData(friend, icon)

    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'friend/friend-detail', {
          ...data,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 友邻详情渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.detailText(data))
      return true
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        const row = [{ text: '全部友邻', callback: '^友邻' }]
        if (data.groupName) row.push({ text: `${data.groupName}友邻`, callback: `^友邻 ${data.groupName}` })
        content.push(segment.button(row))
      }
    } catch {}
    await this.e.reply(content.filter(Boolean))
    return true
  }

  async renderList (data) {
    let groups = data.groups
    try {
      groups = await Promise.all(data.groups.map(async group => ({
        ...group,
        items: await Promise.all(group.items.map(async item => ({
          ...item,
          icon: await imageToDataUri(item.icon),
        }))),
      })))
    } catch (err) {
      log('debug', '[星布谷地] 友邻头像批量获取失败：', err?.message || err)
    }

    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'friend/neighbor-list', {
          ...data,
          groups,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 友邻列表渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.listText(data))
      return
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        const buttons = data.groups.slice(0, 3).map(g => ({ text: `${g.name} ${g.count}`, callback: `^友邻 ${g.name}` }))
        if (buttons.length) content.push(segment.button(buttons))
      }
    } catch {}
    await this.e.reply(content.filter(Boolean))
  }

  /** e.runtime.render 在不同渲染后端下可能返回 Buffer / base64 / 已包装好的 segment */
  toImageSegment (img) {
    if (!img) return null
    if (typeof img === 'object' && img.type) return img
    try {
      if (typeof segment !== 'undefined' && typeof segment.image === 'function') return segment.image(img)
    } catch {}
    return null
  }

  listText (data) {
    const lines = [
      `【星布谷地 · 友邻手册】${data.filterLabel ? `筛选：${data.filterLabel} · ` : ''}共 ${data.total} 位`,
      '———————————',
    ]
    for (const group of data.groups) {
      lines.push(`▼ ${group.name}（${group.count}）`)
      lines.push(group.items.map(item => item.name).join(' / '))
    }
    lines.push('发送 ^友邻名 或 友邻名喜好（如 云果喜好）查看详情')
    return lines.join('\n')
  }

  detailText (data) {
    const lines = [
      `【星布谷地 · 友邻】${data.name}${data.en ? `（${data.en}）` : ''}`,
      `来源：${data.groupName}${data.groupDesc && data.groupDesc !== data.groupName ? `（${data.groupDesc}）` : ''}`,
      '———————————',
      '喜爱礼物：',
      ...data.gifts.map(g => ` · ${g.name}${g.hot ? ' ★（图源高亮）' : ''}`),
      `好感词条：${data.likes.join(' / ') || '—'}`,
      `反感词条：${data.dislikes.join(' / ') || '—'}`,
    ]
    if (data.notes?.length) {
      lines.push('———————————')
      lines.push(...data.notes.map(n => `· ${n}`))
    }
    lines.push('发送 ^友邻 查看全部友邻')
    return lines.join('\n')
  }
}
