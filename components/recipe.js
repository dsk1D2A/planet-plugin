/**
 * 星布谷地插件 - 菜谱数据
 *
 * 数据文件：plugins/planet-plugin/data/recipes.json
 * 规则说明见 README「菜谱数据」一节；替换数据文件后无需重启（按修改时间自动重载）。
 */
import fs from 'node:fs'
import { log } from './util.js'

const DATA_FILE = new URL('../data/recipes.json', import.meta.url)

const CATEGORY_ORDER = { simple: 0, signature: 1, banquet: 2 }
const GRADE_CLASS = { common: 'blue', rare: 'purple', epic: 'gold' }
const QUALITY_LABEL = { normal: '普通', blue: '蓝', purple: '紫', gold: '金' }

let cache = { mtimeMs: 0, data: null }

/** 读取数据文件（带 mtime 缓存，改文件后自动生效） */
export function loadRecipeData () {
  try {
    const stat = fs.statSync(DATA_FILE)
    if (cache.data && stat.mtimeMs === cache.mtimeMs) return cache.data
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
    const data = normalizeData(raw)
    cache = { mtimeMs: stat.mtimeMs, data }
    return data
  } catch (err) {
    log('error', '[星布谷地] 菜谱数据读取失败：', err?.message || err)
    return emptyData()
  }
}

function emptyData () {
  return {
    source: '',
    version: '',
    updatedAt: '',
    categories: [
      { id: 'simple', name: '简单菜' },
      { id: 'signature', name: '招牌菜' },
      { id: 'banquet', name: '宴客菜' },
    ],
    grades: [
      { id: 'common', name: '家常', color: 'blue', hex: '#6f9fd8', order: 1 },
      { id: 'rare', name: '珍稀', color: 'purple', hex: '#b06fd0', order: 2 },
      { id: 'epic', name: '梦幻', color: 'gold', hex: '#dcae3a', order: 3 },
    ],
    qualities: [
      { id: 'normal', name: '普通', hex: '#f6f4ee', order: 0 },
      { id: 'blue', name: '蓝', hex: '#a8d0f8', order: 1 },
      { id: 'purple', name: '紫', hex: '#d878f8', order: 2 },
      { id: 'gold', name: '金', hex: '#f8e818', order: 3 },
    ],
    notes: [],
    shijin: { note: '', effectNote: '' },
    recipes: [],
  }
}

/** 补齐派生字段，保证手工更新数据文件时也足够健壮 */
function normalizeData (raw) {
  const base = emptyData()
  const data = {
    ...base,
    ...raw,
    categories: raw.categories?.length ? raw.categories : base.categories,
    grades: raw.grades?.length ? raw.grades : base.grades,
    qualities: raw.qualities?.length ? raw.qualities : base.qualities,
    recipes: Array.isArray(raw.recipes) ? raw.recipes : [],
  }
  const gradeMap = new Map(data.grades.map(g => [g.id, g]))
  const categoryMap = new Map(data.categories.map(c => [c.id, c]))
  const qualityMap = new Map(data.qualities.map(q => [q.id, q]))
  data.grades = [...data.grades].sort((a, b) => (a.order || 0) - (b.order || 0))
  data.qualities = [...data.qualities].sort((a, b) => (a.order || 0) - (b.order || 0))
  data.recipes = data.recipes.map((r, index) => {
    const grade = gradeMap.get(r.grade) || data.grades[0] || base.grades[0]
    const category = categoryMap.get(r.category) || { id: r.category, name: r.categoryName || '' }
    const aliases = [...new Set((Array.isArray(r.aliases) ? r.aliases : [])
      .map(a => String(a || '').trim())
      .filter(a => a && a !== String(r.name || '').trim()))]
    return {
      ...r,
      index,
      aliases,
      grade: grade.id,
      gradeName: r.gradeName || grade.name,
      gradeColor: r.gradeColor || grade.color || GRADE_CLASS[grade.id],
      categoryName: r.categoryName || category.name,
      stamina: Number(r.stamina) || 0,
      ingredients: (r.ingredients || []).map(ing => {
        const q = qualityMap.get(ing.quality) || qualityMap.get('normal') || { id: 'normal', name: '普通', hex: '#f6f4ee' }
        return {
          name: String(ing.name || '').trim(),
          quality: q.id,
          qualityName: q.name || QUALITY_LABEL[q.id] || '普通',
          qualityHex: q.hex || '#f6f4ee',
          showQuality: q.id !== 'normal',
        }
      }).filter(ing => ing.name),
    }
  })
  return data
}

/** 去掉空格、标点，便于名称匹配 */
export function normalizeText (text) {
  return String(text ?? '')
    .replace(/[\s\u3000]+/g, '')
    .replace(/[·・,，。.!！?？;；:：、"'“”‘’()（）【】\[\]《》<>]/g, '')
    .toLowerCase()
}

/** 菜谱名称正则转义 */
export function escapeReg (text) {
  return String(text ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function allRecipes () {
  return loadRecipeData().recipes
}

export function findByName (name) {
  const key = normalizeText(name)
  if (!key) return null
  return allRecipes().find(r => normalizeText(r.name) === key ||
    (r.aliases || []).some(alias => normalizeText(alias) === key)) || null
}

/** 菜名 + 别名（用于模糊匹配与快捷指令注册） */
export function recipeNames (recipe) {
  return [recipe.name, ...(recipe.aliases || [])].filter(Boolean)
}

/** 模糊匹配：去掉常见后缀后，按名称包含关系匹配 */
export function resolveRecipe (query) {
  const data = loadRecipeData()
  let key = normalizeText(query)
  if (!key) return { recipe: null, candidates: [] }
  const suffixes = ['怎么做', '的做法', '做法', '食谱', '菜谱', '料理', '配方', '的效果', '效果', '是什么', '怎么获得', '获取方式']
  for (const suffix of suffixes) {
    if (key.length > suffix.length + 1 && key.endsWith(suffix)) {
      key = key.slice(0, -suffix.length)
      break
    }
  }
  const exact = data.recipes.find(r => recipeNames(r).some(name => normalizeText(name) === key))
  if (exact) return { recipe: exact, candidates: [exact] }
  let candidates = data.recipes.filter(r => recipeNames(r).some(name => {
    const norm = normalizeText(name)
    return norm.includes(key) || (key.length >= 3 && key.includes(norm))
  }))
  if (!candidates.length) return { recipe: null, candidates: [] }
  candidates = candidates.sort((a, b) => a.name.length - b.name.length || a.index - b.index)
  return { recipe: candidates.length === 1 ? candidates[0] : null, candidates }
}

/** 关键词筛选：品级名 / 分类名 / 菜名 / 食材 / 厨具 / 特殊效果 */
export function filterRecipes (keyword) {
  const data = loadRecipeData()
  const raw = String(keyword ?? '').trim()
  const key = normalizeText(raw)
  if (!key) return { recipes: data.recipes, label: '' }

  const grade = data.grades.find(g => normalizeText(g.name) === key || normalizeText(g.id) === key)
  if (grade) {
    return { recipes: data.recipes.filter(r => r.grade === grade.id), label: `${grade.name}品级` }
  }
  const category = data.categories.find(c => normalizeText(c.name) === key || normalizeText(c.id) === key || normalizeText(c.name.replace('菜', '')) === key)
  if (category) {
    return { recipes: data.recipes.filter(r => r.category === category.id), label: category.name }
  }
  const shijin = key === '什锦' || key === '什锦系列'
  if (shijin) {
    return { recipes: data.recipes.filter(r => r.special), label: '什锦系列' }
  }

  const hit = data.recipes.filter(r => {
    const fields = [
      r.name,
      r.cookware,
      r.categoryName,
      r.effect?.raw,
      r.effect?.skill,
      r.effect?.desc,
      ...(r.ingredients || []).map(i => i.name),
    ]
    return fields.some(field => normalizeText(field).includes(key))
  })
  return { recipes: hit, label: `「${raw}」` }
}

/** 列表页数据：按品级分组，组内按 简单→招牌→宴客 排序 */
export function buildListData (keyword = '') {
  const data = loadRecipeData()
  const { recipes, label } = filterRecipes(keyword)
  const total = recipes.length
  const groups = data.grades.map(grade => {
    const items = recipes
      .filter(r => r.grade === grade.id)
      .sort((a, b) => (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9) || a.index - b.index)
      .map(r => ({
        id: r.id,
        name: r.name,
        category: r.category,
        categoryName: r.categoryName,
        catClass: r.category,
        stamina: r.stamina,
        special: !!r.special,
      }))
    return {
      id: grade.id,
      name: grade.name,
      color: grade.color,
      hex: grade.hex,
      count: items.length,
      items,
    }
  }).filter(g => g.count > 0)

  const counts = {}
  for (const grade of data.grades) counts[grade.id] = recipes.filter(r => r.grade === grade.id).length

  return {
    version: data.version || '',
    source: data.source || '',
    updatedText: data.version ? `数据版本 ${data.version}` : '',
    keyword: String(keyword ?? '').trim(),
    filterLabel: label,
    total,
    allTotal: data.recipes.length,
    counts,
    grades: groups,
    notes: data.notes || [],
  }
}

/** 详情页数据 */
export function buildDetailData (recipe) {
  const data = loadRecipeData()
  const r = recipe || {}
  const ingredients = (r.ingredients || []).map(ing => ({ ...ing }))
  const effect = r.effect || null
  return {
    ...r,
    ingredients,
    effect,
    effectText: effect?.raw || (r.special ? (r.effectNote || '特殊效果随机出现') : '无特殊效果'),
    hasEffect: !!effect,
    special: !!r.special,
    specialNote: r.special ? (r.note || data.shijin?.note || '') : '',
    source: data.source || '',
    version: data.version || '',
    updatedText: data.version ? `数据版本 ${data.version}` : '',
  }
}
