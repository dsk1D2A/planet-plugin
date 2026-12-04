/**
 * 星布谷地 - 星球名片（更新面板）
 *
 * 指令（^ 为星布谷地专用前缀）：
 *   ^更新面板            更新并查看自己的星球名片
 *   ^面板                查看自己的星球名片（走缓存）
 *   ^面板 101387988      查看任意公开的星球名片
 *   ^刷新面板 101387988  强制刷新指定 UID 的星球名片
 */
import plugin from '../../../lib/plugins/plugin.js'
import { resolvePlanet, buildPanelData } from '../components/planet.js'
import { PlanetError } from '../components/api.js'
import Config from '../components/config.js'
import { log } from '../components/util.js'

const cooldown = new Map()

export class PlanetPanel extends plugin {
  constructor () {
    super({
      name: '星布谷地·星球名片',
      dsc: '米游社星布谷地星球名片：入住友邻、万象收藏等',
      event: 'message',
      priority: -90000,
      rule: [
        {
          reg: /^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:星球)?\s*(?:更新|刷新)?\s*(?:星球)?\s*面板(?:图|图片)?(?:\s*([1-9]\d{5,11}))?$/,
          fnc: 'panel',
        },
        {
          reg: /^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:星球)?\s*(?:名片|数据|信息)(?:\s*([1-9]\d{5,11}))?$/,
          fnc: 'panel',
        },
      ],
    })
  }

  async panel () {
    const msg = String(this.e.msg || '')
    const uid = msg.match(/([1-9]\d{5,11})\s*$/)?.[1] || ''
    const force = /(更新|刷新)/.test(msg)

    if (!Config.get('enable')) return false

    // 冷却（指定 UID 查询/强刷不限制）
    if (!force && !uid) {
      const key = String(this.e.user_id)
      const last = cooldown.get(key) || 0
      const cd = Number(Config.get('panelCD')) || 0
      if (cd > 0 && Date.now() - last < cd * 1000) {
        const left = Math.ceil((cd * 1000 - (Date.now() - last)) / 1000)
        await this.reply(`别急~ ${left} 秒后再更新吧`, true)
        return true
      }
      cooldown.set(key, Date.now())
    }

    try {
      const resolved = await resolvePlanet(this.e, { uid, force })
      const data = await buildPanelData({
        planet: resolved.planet,
        roleInfo: resolved.roleInfo,
        index: resolved.index,
        isSelf: resolved.isSelf,
        updatedAt: resolved.at || Date.now(),
      })
      await this.renderPanel(data, resolved)
      return true
    } catch (err) {
      await this.replyError(err, { uid })
      return true
    }
  }

  async renderPanel (data, resolved) {
    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'panel/planet-panel', {
          ...data,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 面板渲染失败：', err?.message || err)
    }

    if (!img) {
      // 渲染失败时退回文字版
      const lines = [
        `【星布谷地】${data.nickname} · UID ${data.uid}`,
        `${data.galaxyName}｜${data.planetName}｜${data.regionName}`,
        `已入住 ${data.daysText} 天｜露卡树 ${data.treeLevel} 级｜房屋评分 ${data.houseScore}`,
        `入住友邻：${data.neighborCount ? data.neighbors.map(n => `${n.name}(${n.favorText})`).join('、') : '暂无'}`,
        `万象收藏：${data.codex.percentText}（${data.codex.collectedText}/${data.codex.totalText}），收藏值 ${data.codex.scoreText}`,
        ...data.codex.list.map(c => ` · ${c.name} ${c.curText}/${c.totalText}`),
      ]
      await this.reply(lines.join('\n'))
      return
    }

    const content = [this.toImageSegment(img)]
    const buttons = this.buildButtons(resolved)
    if (buttons) content.push(buttons)
    await this.reply(content.filter(Boolean))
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

  buildButtons (resolved) {
    if (!Config.get('showButtons')) return null
    try {
      if (typeof segment.button !== 'function') return null
      const roleId = resolved?.planet?.uid
      const server = resolved?.planet?.region
      const ltuid = resolved?.ltuid
      const shareUrl = roleId && server
        ? `https://act.mihoyo.com/app/hyg-game-record/index.html?mhy_presentation_style=fullscreen&bbs_auth_required=true&game_id=10&user_id=${ltuid || ''}&mhy_bg_style=dark&role_id=${roleId}&server=${server}`
        : ''
      const row1 = [
        { text: '刷新面板', callback: '^更新面板' },
        { text: '群友UID', callback: '^群友uid' },
      ]
      if (shareUrl) row1.push({ text: '米游社名片', link: shareUrl })
      return segment.button(row1)
    } catch (err) {
      log('debug', '[星布谷地] 按钮生成失败：', err?.message || err)
      return null
    }
  }

  async replyError (err, options = {}) {
    let text = err?.message || '查询失败，请稍后再试'
    if (err instanceof PlanetError) {
      if (options.uid && !err.needCookie && !err.login) {
        text = `没有找到 UID ${options.uid} 的星球数据，请检查 UID 是否正确~`
      } else if (err.needCookie) {
        text = [
          '还没有绑定米游社 Cookie 哦~',
          '发送 #绑定cookie 并按提示操作即可',
          '（米游社 App - 我的 - 设置 - 账号与安全 - 米游社Cookie）',
        ].join('\n')
      } else if (err.noRole) {
        text = [
          '没有在米游社找到你的星布谷地角色',
          '· 如果是刚注册的角色，米游社数据可能有几分钟延迟',
          '· 角色是否已经完成星球创建？',
          '· Cookie 是否失效？可发送 #刷新ck 后再试',
        ].join('\n')
      } else if (err.login) {
        text = '米游社登录状态已失效，请发送 #刷新ck 或重新 #绑定cookie 后再试'
      }
    }
    await this.reply(text, true)
  }
}
