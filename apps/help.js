/**
 * 星布谷地 - 帮助
 *
 * 指令（^ 为星布谷地专用前缀，# 留给原神）：
 *   ^帮助 / ^菜单
 */
import plugin from '../../../lib/plugins/plugin.js'
import Config from '../components/config.js'
import { loadRecipeData } from '../components/recipe.js'
import { friendCount } from '../components/friend.js'
import { log } from '../components/util.js'

export class PlanetHelp extends plugin {
  constructor () {
    super({
      name: '星布谷地·帮助',
      dsc: '星布谷地插件帮助（图片版指令说明）',
      event: 'message',
      priority: -90000,
      rule: [
        {
          reg: /^\^+\s*(?:星布谷地|星布|谷地)?\s*(?:帮助|help|说明|菜单)$/i,
          fnc: 'help',
        },
      ],
    })
  }

  async help () {
    let recipeTotal = 0
    let friendTotal = 0
    try {
      recipeTotal = loadRecipeData().recipes.length
    } catch {}
    try {
      friendTotal = friendCount()
    } catch {}

    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'help/help', {
          recipeTotal,
          friendTotal,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 帮助图片渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.textFallback(recipeTotal, friendTotal))
      return true
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        content.push(segment.button([
          { text: '菜谱图鉴', callback: '^菜谱' },
          { text: '友邻手册', callback: '^友邻' },
          { text: '群友UID', callback: '^群友uid' },
          { text: '我的面板', callback: '^更新面板' },
        ]))
      }
    } catch {}
    await this.e.reply(content.filter(Boolean))
    return true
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

  textFallback (recipeTotal = 0, friendTotal = 0) {
    return [
      '🌱 星布谷地插件 · 指令说明',
      '————————————',
      '前缀说明：^ = 星布谷地， # = 原神',
      '',
      '【星球名片】',
      '  ^更新面板             更新并查看自己的星球名片',
      '  ^面板                 查看自己的星球名片（走缓存）',
      '  ^面板 101387988       查看指定 UID 的公开名片',
      '  ^刷新面板 101387988   强制刷新指定 UID',
      '',
      '【群友 UID】',
      '  ^群友uid              列出本群已入住星布谷地的群友（禾夏/塔法）及 UID，按 UID 排序',
      '  ^群友uid 刷新          忽略缓存重新获取',
      '',
      `【友邻手册】共 ${friendTotal} 位`,
      '  ^友邻 / ^友邻列表     查看全部友邻（按来源：初始 / 禾夏 / 塔法 / 冰雪季）',
      '  ^友邻 禾夏            只看某个来源的友邻',
      '  ^云果                 查看单个友邻的喜爱礼物 / 好感 / 反感词条',
      '  云果喜好              同上，可省略 ^（带「喜好」后缀即可）',
      '',
      `【菜谱】共 ${recipeTotal} 道（^ 可省略）`,
      '  菜谱 / ^菜谱          按品级（家常 / 珍稀 / 梦幻）查看全部料理',
      '  菜谱 关键词           按品级、分类、食材、厨具、效果筛选',
      '  菜谱 备注             查看攻略图底部的备注说明',
      '  料理名 / ^料理名       直接发送菜名看详情，如 菌菇汤',
      '',
      '【Cookie】',
      '  发送 #绑定cookie 绑定米游社 Cookie（# 仍为原神/米游社通用指令）',
      '  Cookie 失效时发送 #刷新ck',
      '',
      '数据来源：米游社 · 星布谷地星球名片；菜谱与友邻数据来自玩家三测整理',
      '温馨提示：图鉴数据可能存在数分钟延迟，请以游戏内为准~',
    ].join('\n')
  }
}
