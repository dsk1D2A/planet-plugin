/**
 * 星布谷地插件（planet-plugin）
 *
 * 数据来源：米游社 · 星布谷地星球名片；菜谱数据：data/recipes.json；友邻数据：data/friends.json
 * 支持：星球名片（入住友邻 / 万象收藏）、群友 UID 列表、菜谱查询、友邻喜好查询
 */
import { PlanetPanel } from './apps/panel.js'
import { PlanetGroupUid } from './apps/group-uid.js'
import { PlanetRecipe } from './apps/recipe.js'
import { PlanetFriend } from './apps/friend.js'
import { PlanetHelp } from './apps/help.js'

const logger = globalThis.logger
try {
  logger?.info?.('星布谷地插件加载完成，发送 ^帮助 查看指令')
} catch {}

export const apps = {
  PlanetPanel,
  PlanetGroupUid,
  PlanetRecipe,
  PlanetFriend,
  PlanetHelp,
}
