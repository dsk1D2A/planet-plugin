# 星布谷地插件（planet-plugin）

> 适用于 **TRSS-Yunzai / Miao-Yunzai** 系列框架的《星布谷地》米游社数据插件。
>
> - **星球名片**：数据来自 **米游社 · 星布谷地星球名片**（与官方 H5 名片同一数据源），包括入住友邻、万象收藏、露卡树、房屋评分、星球信息等
> - **群友 UID**：一条指令列出本群已入住星布谷地的群友
> - **菜谱图鉴**：93 道料理的品级、食材、厨具、恢复体力与特殊效果，数据整理自攻略图《星布谷地三测菜谱 · 雪菜-打工版 2026.9.25》
> - **友邻手册**：10 位友邻的喜爱礼物（含攻略图高亮）、好感词条与反感词条，配官方透明头像；发送 `^云果` 或 `云果喜好` 即可查询

![TRSS-Yunzai](https://img.shields.io/badge/TRSS--Yunzai-3.x-5390d9)
![Miao-Yunzai](https://img.shields.io/badge/Miao--Yunzai-v3-9b59b6)
![Node](https://img.shields.io/badge/Node-%E2%89%A5%2018-27ae60)
![License](https://img.shields.io/badge/License-MIT-27ae60)

> 💬 交流群 **1107582073**（米游同好群）：禁内鬼、禁节奏，欢迎星布谷地 / 原神玩家加入一起聊天。

## 📸 效果预览

| 星球名片 | 群友 UID | 帮助 |
| :---: | :---: | :---: |
| <img src="resources/preview/panel.png" width="300" /> | <img src="resources/preview/group.png" width="300" /> | <img src="resources/preview/help.png" width="300" /> |

| 菜谱图鉴 | 菜谱详情 |
| :---: | :---: |
| <img src="resources/preview/recipe-list.png" width="360" /> | <img src="resources/preview/recipe-detail.png" width="360" /> |

| 友邻手册 | 友邻详情 |
| :---: | :---: |
| <img src="resources/preview/friend-list.png" width="360" /> | <img src="resources/preview/friend-detail.png" width="360" /> |

## ✨ 功能

- **星球名片**：头像、昵称、UID、区服、星系、星球名、在线状态、已入住天数、露卡树等级、房屋评分、相识友邻数
- **入住友邻**：友邻头像、名字、牵绊等级
- **万象收藏**：总收集度圆环、已收集数量、万象收藏值，以及生物 / 植物 / 菜肴 / 家具 / 服饰 / 杂物 6 个分类的进度
- **群友 UID**：一条指令列出本群**已入住星布谷地**的群友，展示星布谷地 UID、所在星球（禾夏 / 塔法）、区服、入住天数，并按 UID 顺序排列；不显示收藏进度，也不列出“有 Cookie 但没玩”的群友
- **菜谱图鉴**：按品级（家常 / 珍稀 / 梦幻）列出全部 93 道料理，支持按关键词筛选；直接发送 `菜谱` 或具体料理名（如 `菌菇汤`）即可触发，**不用加 `^` 前缀**；详情页展示食材、厨具、恢复体力与特殊效果，食材圆点颜色对应攻略图中的品质等级
- **友邻手册**：按来源（初始 / 禾夏 / 塔法 / 冰雪季）整理 10 位友邻，展示喜爱礼物、好感词条（+2/+3）与反感词条；攻略图里粉色高亮的较优礼物用 ★ 标出；详情卡带**官方透明头像**，`^云果` 或 `云果喜好` 都能查
- **任意 UID 查询**：支持查看任意公开的星布谷地星球名片（需要查询者已绑定 Cookie）
- Cookie 复用 `genshin` 插件维护的米游社 Cookie（`#绑定cookie` / `#刷新ck` 通用），**不额外保存、不修改原有数据库**

## 📜 指令

> 前缀约定：`^` = 星布谷地，`#` = 原神（本插件只占用 `^` 前缀，后面不用再加游戏名）
> 菜谱相关指令的 `^` 可以省略：直接发送 `菜谱`、`菜谱 鱼`、`菌菇汤` 也能触发。
> 友邻相关：`^友邻名` 需要 `^`；带「喜好 / 礼物 / 喜欢什么」等后缀时（如 `云果喜好`）可以省略 `^`。

| 指令 | 说明 |
| --- | --- |
| `^更新面板` | 更新并查看自己的星球名片（强刷） |
| `^面板` | 查看自己的星球名片（走缓存） |
| `^面板 101387988` | 查看指定 UID 的公开星球名片 |
| `^刷新面板 101387988` | 强制刷新指定 UID 的星球名片 |
| `^名片` | 同 `^面板` |
| `^群友uid` | 列出本群已入住星布谷地的群友（禾夏 / 塔法）及 UID，按 UID 排序 |
| `^群友uid 刷新` | 忽略缓存，重新获取群友列表 |
| `^友邻` / `^友邻列表` | 查看全部友邻，按来源（初始 / 禾夏 / 塔法 / 冰雪季）分组 |
| `^友邻 禾夏` | 只看某个来源的友邻（初始 / 禾夏 / 塔法 / 冰雪季） |
| `^云果` | 查看单个友邻的喜爱礼物、好感词条与反感词条 |
| `云果喜好` / `^云果的礼物` | 同上，带「喜好 / 礼物 / 喜欢什么」等后缀时可省略 `^` |
| `^伊奇奇` / `多莉莉喜好` | 支持别名（伊奇奇 = 伊佐奇、多莉莉 = 多杰朗、萨飞里 = 萨菲里，以及英文名） |
| `^菜谱` / `菜谱` | 按品级（家常 / 珍稀 / 梦幻）查看全部料理 |
| `^菜谱 家常` / `菜谱 家常` | 筛选品级；也支持分类（简单菜/招牌菜/宴客菜）、食材、厨具、特殊效果关键词 |
| `^菜谱 鱼` / `菜谱 鱼` | 筛选包含“鱼”的料理（菜名、食材、厨具、效果都会匹配） |
| `^菜谱 备注` / `菜谱 备注` | 查看攻略图底部的备注说明（特殊效果概率、基础食材购买等） |
| `^菌菇汤` / `菌菇汤` | 查看具体料理的食材、厨具、恢复体力与特殊效果（也支持 `菜谱 菌菇汤`） |
| `^帮助` | 图片版指令说明，一览全部功能（`^菜单` 也可） |

> `#绑定cookie`、`#刷新ck` 仍使用米游社/原神通用的 `#` 指令，本插件会自动复用这份 Cookie。

## 🚀 安装

### 环境要求

| 项目 | 要求 |
| --- | --- |
| 框架 | TRSS-Yunzai 3.x（实测 3.1.3）/ Miao-Yunzai v3 |
| Node.js | ≥ 18（若不用 `genshin` 插件、直接读 sqlite 取 Cookie，则需 ≥ 22.5） |
| 渲染 | 框架自带 puppeteer + Chromium 可正常截图 |
| 依赖插件 | 建议保留 `genshin` 插件，用于 `#绑定cookie`（非必需） |
| 额外依赖 | **无**（只用 Node 内置模块与框架已有的 `yaml`） |

### 安装步骤

```bash
# 1. 进入 Yunzai 根目录
cd Yunzai

# 2. 克隆到 plugins 目录（目录名保持 planet-plugin）
git clone https://github.com/dsk1D2A/planet-plugin.git plugins/planet-plugin

# 3. 本插件没有额外依赖；若框架依赖尚未安装，执行一次
pnpm i

# 4. 重启 Bot
pm2 restart TRSS-Yunzai
```

> 也可以直接下载仓库 ZIP，解压后把文件夹改名为 `planet-plugin` 放进 `plugins/` 目录。
> 群友 UID 与菜谱功能不依赖额外插件；只有「绑定 Cookie / 刷新 Cookie」需要 `genshin` 插件提供 `#绑定cookie` / `#刷新ck` 指令。

重启后发送 `^帮助`，收到图片版指令说明即安装成功。

### 首次使用

1. 发送 `#绑定cookie`，按提示绑定米游社 Cookie（米游社 App → 我的 → 设置 → 账号与安全 → 米游社 Cookie）；
2. 发送 `^更新面板`，即可看到自己的星布谷地星球名片；
3. 发送 `^群友uid`、`^菜谱` 体验其他功能。

### 更新

```bash
cd Yunzai/plugins/planet-plugin
git pull
# 代码有更新时重启 Bot
pm2 restart TRSS-Yunzai
```

> 只更新 `data/recipes.json` / `data/friends.json` 时无需重启，保存后下一条指令自动生效。

## ⚙️ 配置

配置文件：`plugins/planet-plugin/config/config.yaml`（修改后下一次指令自动生效，无需重启）

| 配置项 | 默认值 | 说明 |
| --- | --- | --- |
| `enable` | `true` | 总开关 |
| `panelCD` | `20` | 面板冷却（秒），`0` 不限制；`^更新面板` 强刷不受此限制 |
| `panelCacheTTL` | `180` | 星球名片数据缓存（秒） |
| `roleCacheTTL` | `21600` | Cookie → 星球角色 缓存（秒），默认 6 小时 |
| `groupCacheTTL` | `300` | 群友列表整体缓存（秒） |
| `groupMax` | `150` | 群友列表最多处理的成员数（超大群保护） |
| `showButtons` | `true` | 是否附带按钮（部分协议不支持按钮会自动忽略） |
| `groupUidPermission` | `all` | 群友列表使用权限：`all` / `admin` / `master` |

> 配置项删除后会自动回退到内置默认值，不会因为缺字段报错。

## 🎨 自定义样式

- 所有页面的 HTML / CSS 在 `resources/` 下，按页面分目录（`panel` / `group` / `recipe` / `friend` / `help`），改完保存即可热重载，无需重启；
- 字体放在 `resources/fonts/`（默认不含字体文件，见 [resources/fonts/README.md](resources/fonts/README.md)），不放字体时会回退到系统字体（微软雅黑 / 苹方）；
- 预览图在 `resources/preview/`，仅用于 README 展示，不影响运行。

## 📖 菜谱数据（`data/recipes.json`）

菜谱与星球数据无关，全部整理在 **`plugins/planet-plugin/data/recipes.json`** 中：

- 修改 / 替换该文件后**无需重启**：下一次指令会按文件修改时间自动重新加载（`^菜谱` 列表、筛选立即生效）；
- 如果**新增了料理**，`^新料理名` 的快捷查询规则在启动时注册，需要重启一次 Bot 才生效；用 `^菜谱 新料理名` 查询则无需重启。

数据结构：

```json
{
  "source": "星布谷地三测菜谱 · 雪菜-打工版 2026.9.25",
  "version": "2026.9.25",
  "grades": [
    { "id": "common", "name": "家常", "color": "blue", "hex": "#6f9fd8", "order": 1 },
    { "id": "rare", "name": "珍稀", "color": "purple", "hex": "#b06fd0", "order": 2 },
    { "id": "epic", "name": "梦幻", "color": "gold", "hex": "#dcae3a", "order": 3 }
  ],
  "qualities": [
    { "id": "normal", "name": "普通", "hex": "#f6f4ee", "order": 0 },
    { "id": "blue", "name": "蓝", "hex": "#a8d0f8", "order": 1 },
    { "id": "purple", "name": "紫", "hex": "#d878f8", "order": 2 },
    { "id": "gold", "name": "金", "hex": "#f8e818", "order": 3 }
  ],
  "recipes": [
    {
      "id": "simple-01",
      "name": "馥郁瓜果茶",
      "category": "simple",
      "grade": "common",
      "ingredients": [
        { "name": "水果", "quality": "normal" },
        { "name": "水果", "quality": "normal" }
      ],
      "cookware": "煮锅",
      "stamina": 30,
      "effect": null,
      "special": false
    }
  ],
  "notes": ["攻略图底部备注，原样收录"]
}
```

| 字段 | 说明 |
| --- | --- |
| `category` | `simple` 简单菜 / `signature` 招牌菜 / `banquet` 宴客菜 |
| `grade` | `common` 家常（蓝）/ `rare` 珍稀（紫）/ `epic` 梦幻（金），对应攻略图菜名格子的颜色 |
| `ingredients[].quality` | 食材品质：`normal` 白 / `blue` 蓝 / `purple` 紫 / `gold` 金（对应攻略图食材格子底色）；详情页用彩色圆点展示 |
| `cookware` | 煮锅 / 烤箱 / 榨汁机 |
| `stamina` | 恢复体力数值 |
| `effect` | 特殊效果；无效果为 `null`。`raw` 是完整文案（文字兜底用），`skill`/`tier`/`desc`/`value` 是拆分后的展示字段 |
| `special` | 是否为什锦系列（必须自由烹饪，特殊效果随机）；可附带 `note` 与 `effectNote` |
| `aliases` | 可选：别名数组（兼容攻略图的别称 / 常见误写），只用于查询匹配，不显示在列表中 |
| `notes` | 攻略图的备注条目，原样保存，便于后续校对 |

> 新增菜谱时照着现有条目复制即可，`id` 保证唯一；`grade`、`category`、`quality` 使用上面的英文 id。加载时会自动补齐 `gradeName`、`categoryName`、`qualityName` 等派生字段。
>
> 欢迎提交 PR 校对菜名 / 食材（部分菜名与游戏内文本可能有出入，可在 `aliases` 里补充别名）。

## 👥 友邻数据（`data/friends.json`）

友邻喜好整理自玩家攻略《三测友邻礼物偏好》（整理 by 小铭同学 qaQ233），与菜谱一样放在 `data/` 下：

- 修改 / 替换该文件后**无需重启**：下一次 `^友邻` / `^友邻名` 会按文件修改时间自动重载；
- 如果**新增了友邻**，`^新友邻名` 的快捷查询规则在启动时注册，需要重启一次 Bot 才生效。

数据结构：

```json
{
  "title": "星布谷地 · 友邻手册",
  "source": "三测友邻礼物偏好（整理 by 小铭同学 qaQ233）",
  "version": "三测",
  "groups": [
    { "id": "initial", "name": "初始", "desc": "初始星球", "color": "#6fae7a", "bg": "linear-gradient(...)" },
    { "id": "hexia", "name": "禾夏", "desc": "禾夏星球", "color": "#5f9e5a", "bg": "linear-gradient(...)" }
  ],
  "friends": [
    {
      "id": "yunguo",
      "name": "云果",
      "en": "Yunguo",
      "aliases": ["果果"],
      "group": "initial",
      "icon": "https://cdn.petitplanet.wiki/Yunguo_Icon.png",
      "gifts": [
        { "name": "外婆菜饭", "hot": true },
        { "name": "竹子" }
      ],
      "likes": ["农牧装饰", "绿色", "肥料", "竹制", "红色"],
      "dislikes": ["黑色", "塑料"]
    }
  ],
  "notes": ["送礼提示，原样展示在详情卡底部"]
}
```

| 字段 | 说明 |
| --- | --- |
| `group` | 来源分组 id，对应 `groups[].id`（`initial` 初始 / `hexia` 禾夏 / `taffeh` 塔法 / `snow` 冰雪季） |
| `icon` | 官方方形透明头像直链；**运行时下载并缓存**到 `data/cache/img/`，下载失败自动回退「首字头像」 |
| `gifts` | 喜爱礼物；`hot: true` 表示攻略图里粉色高亮的较优礼物（卡片里用 ★ 标出） |
| `likes` | 好感词条（+2 / +3），礼物标签 |
| `dislikes` | 反感词条，送对应标签会掉好感 |
| `aliases` | 可选：别名 / 民间译名 / 英文名，只参与查询匹配，同时显示在详情卡「别名」处 |

> 头像素材来自 [The Petit Planet Wiki](https://petitplanet.wiki/) 的 `Neighbor Icons`（官方方形透明头像，统一 210/256px）。仓库**不打包**官方图片，只在运行时按需下载缓存，详见下方许可协议。

## 🔌 使用的米游社接口

| 用途 | 接口 |
| --- | --- |
| 游戏名片列表（取星布谷地 UID / 区服） | `GET https://api-takumi-record.mihoyo.com/game_record/card/wapi/getGameRecordCard?uid={ltuid}` |
| 星球角色信息 | `GET https://api-takumi.mihoyo.com/event/game_record_hyg/api/hyg/role/basicInfo?uid={uid}&region={region}` |
| 星球名片数据（友邻 / 万象收藏） | `GET https://api-takumi.mihoyo.com/event/game_record_hyg/api/hyg/index?uid={uid}&region={region}` |

请求头带上米游社 Cookie、DS 与常规 `x-rpc-*` 头，返回与米游社 H5 名片页一致。
官方 H5：`https://act.mihoyo.com/app/hyg-game-record/index.html?game_id=10&...`

## 🧩 目录结构

```
plugins/planet-plugin/
├── index.js                 # 插件入口
├── package.json
├── LICENSE
├── apps/
│   ├── panel.js             # 星球名片（更新面板）
│   ├── group-uid.js         # 群友 UID 列表
│   ├── recipe.js            # 菜谱列表 / 筛选 / 详情
│   ├── friend.js            # 友邻手册 / 喜好查询
│   └── help.js              # 帮助
├── components/
│   ├── api.js               # 米游社接口与错误处理
│   ├── planet.js            # 业务聚合、模板数据、群友列表
│   ├── recipe.js            # 菜谱数据读取、筛选、详情数据
│   ├── friend.js            # 友邻数据读取、名称匹配、详情 / 列表数据
│   ├── user.js              # QQ → 米游社 Cookie（复用 genshin NoteUser / sqlite 兜底）
│   ├── image.js             # 远程图片转 data URI + 磁盘缓存
│   ├── cache.js             # redis / 内存缓存
│   ├── config.js            # 配置
│   └── util.js
├── data/
│   ├── recipes.json         # 菜谱数据（可直接编辑 / 替换）
│   ├── friends.json         # 友邻数据（可直接编辑 / 替换）
│   └── cache/               # 运行时图片缓存（自动生成，已 gitignore）
├── resources/
│   ├── panel/               # 星球名片 HTML/CSS
│   ├── group/               # 群友 UID HTML/CSS
│   ├── recipe/              # 菜谱列表 / 详情 HTML/CSS
│   ├── friend/              # 友邻列表 / 详情 HTML/CSS
│   ├── help/                # 帮助 HTML/CSS
│   ├── img/                 # 图标 / 纹理
│   ├── fonts/               # 字体（可选，默认不含字体文件）
│   └── preview/             # 效果图
├── config/config.yaml
└── README.md
```

## ❓ 常见问题

**1. 提示「还没有绑定米游社 Cookie」**
发送 `#绑定cookie`，按 genshin/miao 插件提示操作。米游社 → 我的 → 设置 → 账号与安全 → 米游社 Cookie。
如果没有安装 `genshin` 插件，也可以直接使用框架数据库里已有的米游社 Cookie（Node ≥ 22.5 时生效）。

**2. 提示「没有在米游社找到你的星布谷地角色」**
- 角色刚创建时，米游社数据有几分钟到数小时延迟；
- 确认游戏角色已完成星球创建；
- Cookie 失效时先发送 `#刷新ck`。

**3. 群友列表里有些人不显示？**
只统计**当前群里、且已入住星布谷地（创建了星球角色）**的成员；未绑定 Cookie、绑定后还没创建角色、已退群的成员都不会出现。成员较多时首次统计约需数秒，之后走缓存会快很多。

**4. 群友列表里的「禾夏 / 塔法」是什么？**
是米游社名片里记录的**开局星系**（`galaxy_type`）：禾夏是绿色水乡风格星球，塔法是金色草原风格星球。插件会读取 `role/basicInfo` 接口并缓存 6 小时。

**5. 群友列表人数不全？**
默认最多处理 150 人（`groupMax`），可自行调大；超大群建议调大后配合 `groupUidPermission: admin`。

**6. 数据显示有延迟？**
米游社名片页本身存在数分钟延迟，插件已做 3 分钟缓存；想强制刷新可用 `^群友uid 刷新`，面板用 `^更新面板`。

**7. 菜谱里的食材圆点颜色是什么？**
对应攻略图中食材格子的底色，代表该食材的品质等级：白 = 普通，蓝 / 紫 / 金依次更高。详情页的圆点就是按这个规则上色的。

**8. 菜谱数据和游戏对不上 / 想更新菜谱？**
直接编辑 `data/recipes.json` 并保存，发送 `^菜谱` 即可生效（无需重启）；如果新增了料理，重启一次 Bot 以注册 `^新料理名` 快捷指令。数据结构见上方「菜谱数据」一节。

**9. 图片发不出来 / 只有文字？**
图片渲染依赖框架的 puppeteer + Chromium。渲染失败时插件会自动退回文字版（内容仍然完整）；请检查框架日志中的 `渲染失败`，确认 Chromium 能正常启动。

**10. 支持哪些协议端？**
任何 OneBot v11 适配器（NapCat、Lagrange、LLOneBot、go-cqhttp 等）都可以；按钮指令在部分协议端不支持时会自动跳过，不影响图片发送。

## 🔒 隐私说明

`^群友uid` 会把“已入住星布谷地的群友的游戏 UID / 星球”展示在群里，这是本插件的核心功能。
如果担心隐私，可将 `groupUidPermission` 改为 `admin` 或 `master`，或发送 `^群友uid` 前先确认群规。

本插件自身**不保存**任何 Cookie：只读取 `genshin` 插件（或框架数据库）中已绑定的米游社 Cookie 用于请求米游社接口。

**11. 为什么「菜谱」和菜名不用加 `^` 也能触发？**
菜谱功能的 `^` 前缀是可选的：`菜谱` / `菜谱 鱼` / `菌菇汤` 这类独立消息会直接触发，方便群友随手查询；带 `^` 的写法同样有效。友邻同理：`^云果` 需要 `^`，而 `云果喜好` 这种带后缀的写法可以省略。其他功能（面板、群友 UID）仍建议保留 `^`，避免和群里的聊天撞车。

**12. 友邻头像来自哪里？会不会很慢？**
头像来自 [The Petit Planet Wiki](https://petitplanet.wiki/) 的官方方形透明头像（`cdn.petitplanet.wiki/<英文名>_Icon.png`，210/256px PNG），首次查询时会下载到 `data/cache/img/`，之后直接读本地缓存；下载失败会自动回退成「首字头像」，不影响使用。列表页首次加载会下载 10 张头像（合计约 1MB），之后秒开。

**13. 友邻数据和游戏对不上 / 想更新？**
直接编辑 `data/friends.json` 并保存，发送 `^友邻` 即可生效（无需重启）；如果新增了友邻，重启一次 Bot 以注册 `^新友邻名` 快捷指令。数据来自三测玩家攻略表，版本更新后礼物与词条可能变动，请以游戏内为准。

## 💬 交流群

- QQ 群：**1107582073**（米游同好群）
- 欢迎星布谷地 / 原神 / 米家游戏玩家加入一起聊天、交流玩法、反馈插件问题。
- 群规：**禁内鬼**（剧透、泄露未公开内容）、**禁节奏**（引战、带节奏），友善交流即可。

## 📄 许可协议

- 本插件代码以 **MIT License** 开源，详见 [LICENSE](LICENSE)；
- 游戏数据、游戏素材（图标 / 纹理 / 字体等）版权归 **米哈游** 所有，本插件仅用于玩家学习与交流，与米哈游官方无关；
- 菜谱数据整理自玩家攻略图《星布谷地三测菜谱 · 雪菜-打工版 2026.9.25》，版权归原作者，此处仅作整理收录并注明来源；
- 友邻喜好数据整理自玩家攻略图《三测友邻礼物偏好》（整理 by 小铭同学 qaQ233），版权归原作者；
- 友邻头像为官方素材，仓库**不打包**这些图片，运行时才从 The Petit Planet Wiki 的公开 CDN 下载并缓存到本地 `data/cache/`；
- `resources/fonts/` 中的字体文件为商业字体，**不随仓库分发**，请自行获取授权后使用。

如有侵权，请联系删除。

## 🙏 致谢

- [TRSS-Yunzai](https://github.com/TimeRainStarSky/Yunzai) / [Miao-Yunzai](https://github.com/yoimiya-kokomi/Miao-Yunzai) 框架
- `genshin` 插件的米游社 Cookie 管理（`#绑定cookie` / `#刷新ck`）
- 菜谱攻略图作者：雪菜
- 友邻攻略图作者：小铭同学（qaQ233）
- 友邻头像素材：[The Petit Planet Wiki](https://petitplanet.wiki/)
- 米游社《星布谷地》名片页的数据与视觉参考

## 🗑️ 卸载

删除 `Yunzai/plugins/planet-plugin` 目录并重启 Bot 即可，不会影响其他插件与 Cookie 数据。
