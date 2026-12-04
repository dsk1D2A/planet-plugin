/**
 * 星布谷地 - 菜谱
 *
 * 指令（^ 可选：菜谱 / 料理名 支持不带前缀直接发送）：
 *   菜谱 / ^菜谱                 按品级（家常 / 珍稀 / 梦幻）查看全部料理
 *   菜谱 关键词 / ^菜谱 关键词    筛选：品级、分类、菜名、食材、厨具、特殊效果
 *   料理名 / ^料理名             查看具体菜单与效果，如 菌菇汤 / ^菌菇汤
 *
 * 菜谱数据：plugins/planet-plugin/data/recipes.json（替换文件后自动生效）
 */
import plugin from '../../../lib/plugins/plugin.js'
import Config from '../components/config.js'
import {
  allRecipes,
  buildDetailData,
  buildListData,
  escapeReg,
  findByName,
  loadRecipeData,
  recipeNames,
  resolveRecipe,
} from '../components/recipe.js'
import { log } from '../components/util.js'

export class PlanetRecipe extends plugin {
  constructor () {
    const names = allRecipes()
      .flatMap(recipeNames)
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map(escapeReg)
    const nameAlt = names.length ? names.join('|') : '\\u0000'
    // ^ 前缀可省略：菜谱 / 料理名 允许直接发送
    const PREFIX = '(?:\\^+\\s*)?'
    super({
      name: '星布谷地·菜谱',
      dsc: '星布谷地菜谱：按品级查看料理，查询食材、厨具与特殊效果',
      event: 'message',
      priority: -90000,
      rule: [
        {
          reg: new RegExp(`^${PREFIX}(?:星布谷地|星布|谷地)?\\s*(?:菜谱|食谱|料理(?:大全|图鉴|列表|图册)?)\\s*(.*)$`, 'i'),
          fnc: 'recipeList',
        },
        {
          reg: new RegExp(`^${PREFIX}(?:星布谷地|星布|谷地)?\\s*(${nameAlt})\\s*$`),
          fnc: 'recipeDetail',
        },
        {
          reg: /^\^+\s*([\u4e00-\u9fa5A-Za-z0-9·]{2,16})\s*$/,
          fnc: 'recipeFuzzy',
        },
      ],
    })
  }

  async recipeList () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const matched = msg.match(/^(?:\^+\s*)?(?:星布谷地|星布|谷地)?\s*(?:菜谱|食谱|料理(?:大全|图鉴|列表|图册)?)\s*(.*)$/is)
    const keyword = (matched?.[1] || '').trim()

    // ^菜谱 备注：攻略图底部备注
    if (/^(?:备注|说明|注意|tips)$/i.test(keyword)) {
      const data = loadRecipeData()
      const lines = ['【星布谷地菜谱 · 攻略备注】']
      ;(data.notes || []).forEach((note, index) => lines.push(`${index + 1}. ${note}`))
      if (data.shijin?.note) lines.push('', `什锦系列：${data.shijin.note}`)
      lines.push('', `数据来源：${data.source}`)
      await this.e.reply(lines.join('\n'))
      return true
    }

    // ^菜谱 料理名 / 别名 直接看详情
    if (keyword) {
      const { recipe } = resolveRecipe(keyword)
      if (recipe) return this.showDetail(recipe)
    }

    const data = buildListData(keyword)
    if (!data.total) {
      await this.e.reply([
        `没有找到与 ${data.filterLabel || `「${keyword}」`} 相关的料理~`,
        '发送 菜谱 查看全部料理，或直接发送 料理名（如 菌菇汤）查看详情',
      ].join('\n'))
      return true
    }

    await this.renderList(data)
    return true
  }

  async recipeDetail () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const name = msg.replace(/^(?:\^+\s*)?(?:星布谷地|星布|谷地)?\s*/, '').trim()
    const recipe = findByName(name)
    if (!recipe) return false
    return this.showDetail(recipe)
  }

  async recipeFuzzy () {
    if (!Config.get('enable')) return false
    const msg = String(this.e.msg || '')
    const query = msg.replace(/^\^+\s*/, '').trim()
    if (!query) return false
    const { recipe, candidates } = resolveRecipe(query)
    if (recipe) return this.showDetail(recipe)
    if (candidates.length > 1) {
      const list = candidates.slice(0, 12).map(r => r.name).join(' / ')
      await this.e.reply(`找到了多道相关的料理：\n${list}${candidates.length > 12 ? ' 等' : ''}\n发送 ^菜谱 ${query} 查看筛选结果`)
      return true
    }
    return false
  }

  async showDetail (recipe) {
    const data = buildDetailData(recipe)
    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'recipe/recipe-detail', {
          ...data,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 菜谱详情渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.detailText(data))
      return true
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        content.push(segment.button([
          { text: '全部菜谱', callback: '^菜谱' },
          { text: '同品级料理', callback: `^菜谱 ${data.gradeName}` },
        ]))
      }
    } catch {}
    await this.e.reply(content.filter(Boolean))
    return true
  }

  async renderList (data) {
    let img = null
    try {
      if (this.e.runtime?.render) {
        img = await this.e.runtime.render('planet-plugin', 'recipe/recipe-list', {
          ...data,
          imgType: 'png',
          quality: 100,
        }, { retType: 'base64' })
      }
    } catch (err) {
      log('error', '[星布谷地] 菜谱列表渲染失败：', err?.message || err)
    }

    if (!img) {
      await this.e.reply(this.listText(data))
      return
    }

    const content = [this.toImageSegment(img)]
    try {
      if (Config.get('showButtons') && typeof segment.button === 'function') {
        const buttons = data.grades.slice(0, 3).map(g => ({ text: `${g.name} ${g.count}`, callback: `^菜谱 ${g.name}` }))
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
      `【星布谷地菜谱】${data.filterLabel ? `筛选：${data.filterLabel} · ` : ''}共 ${data.total} 道`,
      ...data.grades.map(g => `${g.name}品级 ${g.count} 道`),
      '———————————',
    ]
    for (const grade of data.grades) {
      lines.push(`▼ ${grade.name}（${grade.count}）`)
      const names = grade.items.map(item => item.name)
      for (let i = 0; i < names.length; i += 8) {
        lines.push(names.slice(i, i + 8).join(' / '))
      }
    }
    lines.push('发送 料理名（如 菌菇汤）查看食材与特殊效果')
    return lines.join('\n')
  }

  detailText (data) {
    const lines = [
      `【星布谷地菜谱】${data.name}`,
      `品级：${data.gradeName} ｜ 分类：${data.categoryName} ｜ 恢复体力：${data.stamina}`,
      `厨具：${data.cookware || '—'}`,
      '———————————',
      '食材：',
    ]
    for (const ing of data.ingredients) {
      lines.push(` · ${ing.name}${ing.showQuality ? `（${ing.qualityName}品质）` : ''}`)
    }
    if (data.effect) {
      lines.push(`特殊效果：${data.effect.skill} · ${data.effect.tierText}（${data.effect.desc}）${data.effect.value}`)
    } else if (data.special) {
      lines.push(`特殊效果：${data.effectNote || '特殊效果会随机出现'}`)
    } else {
      lines.push('特殊效果：无')
    }
    if (data.specialNote) lines.push(`备注：${data.specialNote}`)
    if (data.updatedText) lines.push(data.updatedText)
    return lines.join('\n')
  }
}
