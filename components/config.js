/**
 * 星布谷地插件 - 配置读取
 *
 * 配置文件：plugins/planet-plugin/config/config.yaml
 * 缺省值直接内置于此，删除配置项即可回退默认。
 */
import fs from 'node:fs'
import YAML from 'yaml'

const CONFIG_FILE = new URL('../config/config.yaml', import.meta.url)

const DEFAULTS = {
  /** 总开关 */
  enable: true,
  /** 面板冷却（秒），0 为不限制 */
  panelCD: 20,
  /** 面板数据缓存（秒） */
  panelCacheTTL: 180,
  /** Cookie -> 星球角色 缓存（秒） */
  roleCacheTTL: 6 * 60 * 60,
  /** 群友列表整体缓存（秒） */
  groupCacheTTL: 300,
  /** 群友列表最多处理的成员数（防止超大群过慢） */
  groupMax: 150,
  /** 是否附带按钮 */
  showButtons: true,
  /** 群友列表权限：all / admin / master */
  groupUidPermission: 'all',
}

let cache = null
let cacheMtime = 0

function load () {
  try {
    const stat = fs.statSync(CONFIG_FILE)
    if (cache && stat.mtimeMs === cacheMtime) return cache
    cacheMtime = stat.mtimeMs
    const data = YAML.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) || {}
    cache = { ...DEFAULTS, ...data }
  } catch {
    cache = { ...DEFAULTS }
  }
  return cache
}

const Config = {
  DEFAULTS,
  get (key, def) {
    const cfg = load()
    if (key === undefined) return cfg
    return cfg[key] === undefined ? def : cfg[key]
  },
  all () {
    return load()
  },
}

export default Config
