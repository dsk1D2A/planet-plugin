/**
 * 星布谷地 - 群友 UID 列表
 *
 * 指令（^ 为星布谷地专用前缀）：
 *   ^群友uid         列出本群所有已绑定 Cookie 的群友及其星布谷地 UID
 *   ^群友uid 刷新     强制刷新（忽略缓存）
 */
import plugin from '../../../lib/plugins/plugin.js'
import { getGroupPlanetRows } from '../components/planet.js'
import { PlanetError } from '../components/api.js'
import Config from '../components/config.js'
import { log } from '../components/util.js'

const cooldown = new Map()

export class PlanetGroupUid extends plugin {
  constructor () {
    super({
      name: '星布谷地·群友UID',
      dsc: '列出本群已入住星布谷地（禾夏/塔法）的群友及其 UID，按 UID 排序',
      event: 'message',
      priority: -90000,
      rule: [
        {
          reg: /^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:群友|本群|群内)\s*(?:星布谷地)?\s*u\s*i\s*d\s*(?:列表|清单|list)?\s*(?:刷新|更新)?$/i,
          fnc: 'groupUid',
        },
      ],
    })
  }

  async groupUid () {
    const e = this.e
    if (!Config.get('enable')) return false
    if (!e.isGroup && !e.group_id) {
      await e.reply('这个指令需要在群聊里使用哦~', true)
      return true
    }

    const msg = String(e.msg || '')
    const force = /(刷新|更新)/.test(msg)

    // 使用权限：all / admin / master
    const permission = Config.get('groupUidPermission', 'all')
    if (permission !== 'all' && !e.isMaster) {
      const role = e.sender?.role
      const isAdmin = role === 'owner' || role === 'admin'
      if (permission === 'master' || !isAdmin) {
        await e.reply('暂无权限，只有群管理员或主人可以使用这个指令', true)
        return true
      }
    }

    if (!force && !e.isMaster) {
      const key = String(e.group_id)
      const last = cooldown.get(key) || 0
      if (Date.now() - last < 15 * 1000) {
        await e.reply('刚更新过啦，稍等几秒再试~', true)
        return true
      }
    }
    cooldown.set(String(e.group_id), Date.now())

    try {
      const data = await getGroupPlanetRows(e, { force })
      await this.renderGroupUid(data)
      return true
    } catch (err) {
      const text = err instanceof PlanetError ? err.message : '获取群友列表失败，请稍后再试'
      await e.reply(text, true)
      log('error', '[星布谷地] 群友UID列表失败：', err?.message || err)
      return true
    }
  }

  async renderGroupUid (data) {
    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'group/group-uid', {
          ...data,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 群友UID渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.textFallback(data))
      return
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        content.push(segment.button([
          { text: '刷新列表', callback: '^群友uid 刷新' },
          { text: '我的面板', callback: '^更新面板' },
        ]))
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

  textFallback (data) {
    const lines = [
      `【星布谷地 · 群友UID】${data.groupName}`,
      `共 ${data.totalMembers} 人｜已入住星球 ${data.withRoleCount} 人（禾夏 ${data.hexiaCount} · 塔法 ${data.tafaCount}）`,
      '———————————',
    ]
    if (!data.rows.length) {
      lines.push('本群暂时没有已入住星布谷地的群友~')
    } else {
      data.rows.forEach((row, index) => {
        lines.push(`${index + 1}. ${row.name}${row.gameNickname ? `（${row.gameNickname}）` : ''}`)
        lines.push(`   UID: ${row.planetUid}  ${row.galaxyLabel}星球  ${row.regionName}  入住${row.daysText}`)
      })
    }
    lines.push(`更新时间：${data.updatedAtText}`)
    return lines.join('\n')
  }
}
