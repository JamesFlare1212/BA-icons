# 更新记录

## 3.2.1

- 与 BA-Units 1.4.1 对齐版本选择。支持 `sameSeriesOnly`，按已解析目录或配装的实际版本校验 Steam Build ID。
- 新增 `iconsFor(...).option(idOrRow)` 和 `getOptionIcon`，通用改装图可使用同版选项的标识覆盖或替换单位图。原始选项图和单位标识仍可分别查询。
- 更新 22 个游戏版本的映射索引。A222 Bereg 的多用途混装保留通用弹药图标。新增 `pnpm run check:integration`，用于核对两库的版本回退、图标映射和配装结果。

## 3.2.0

- 覆盖 BA-Units 的 21 个正式版和 1 个 PTE，为 372 个素材键补齐 1,060 份历史 SVG。新增 PTE 专属的 `WeaponTowM41AeroIcon`，全库共 1,814 个组件名、5,442 份基础 SVG。
- 新增 `@ba/unit-icons/match`、`versions` 和 `history` 入口。可按名称、素材键、表与 ID、BA-Units 记录或配装查询。匹配结果携带实际游戏版本，可直接传给 React 和 `getIconData`。单图标入口独立解析版本。
- 适配 BA-Units 1.3.0 的版本回退。省略版本时使用 `latest`，未收录的版本默认按 `nearest` 匹配。跨系列等距时默认选新版，可指定 `crossSeriesTieBreak`。支持 `exact` 和 `previous`，正式版与 PTE 分开匹配。
- 搜索和网站默认显示最新正式版。跨版本检索请用 `gameVersion: 'all'`。完整素材键只匹配同键图标，完整名称优先于相似拼写和类型。按实际配装识别替换单位的武器型号。
- 网站支持按游戏版本预览、复制和下载。旧链接自动定位最后可用版本，指定版本无法匹配时列出可选版本。新增历史 SVG 压缩包和 `data/history.json`。
- 新增本地历史审阅页与 CSV 清单。构建校验历史手稿的两轮评审记录，以及各版本 Outline 和 Compact 的画布。

## 3.1.1

- 按游戏内型号拆分复用图稿的武器和弹药，新增 81 个武器与挂架条目、260 个弹药条目。全库现有 1,813 个组件名、5,439 份 SVG。原有 1,472 个组件名和图形保持不变。
- 校正阵营、型号别名与类型。Buk M2 和 RIM-162 分别归入俄方和美方，按完整素材键仍可查到两者。修正旧款 ATACMS 的武器类型和 AN-94 的系列。
- 新条目的 `copyOf` 标识三款手稿的来源组件。图标库支持通过同形列表查看其他型号和阵营。

## 3.1.0

- 按游戏原稿重绘全部 1,472 组 Outline 和 Compact，共 2,944 份 SVG。逐图核对比例、型号细节和同系列图标的差异，并在深浅底复查实际尺寸。Solid、组件名和默认显示尺寸保持不变。
- 两款手稿共用按图取景的 `viewBox`。Outline 数据新增 `strokeWidth`，React 与 `toSvg` 支持按图指定线宽，并兼容旧数据。

## 3.0.0

- 全部 1,472 个名称均提供 Solid、Outline 和 Compact，共 4,416 份 SVG。新增的 2,944 份独立手稿均有放大及深浅底实尺两轮评审。
- React 组件与动态加载器支持 `variant`。原有导入和默认外观保持不变。每个组件包含自己的三款图形。
- `getIconData(name, variant)` 支持选款。`data` 入口现在包含三套图形，可从 `data/solid`、`data/outline` 或 `data/compact` 单独加载。`iconData` 和 `data.json` 仍为 Solid。
- [图标库](https://jamesflare1212.github.io/BA-icons/)支持整页换款、实尺对照和带风格的分享链接。[下载页](https://jamesflare1212.github.io/BA-icons/?view=docs#svg)提供分款 JSON。ZIP 中的 SVG 改为按风格分目录，自动解压脚本需更新路径。

![三种手绘风格对照](docs/styles.svg)

## 2.4.0

- 提供 1,472 份独立 SVG、完整的 `data.json` 和不依赖 React 的 `data`、`renderer` 入口。React 调整为可选的同级依赖。
- [文档站](https://jamesflare1212.github.io/BA-icons/?view=docs#svg) 支持整套 SVG ZIP 和 JSON 下载。详情面板支持复制单个图标的数据。

## 2.3.0

- 增加四种画布预设，独立组件、动态占位和站点预览使用相同的尺寸规则。默认尺寸保持不变。
- 24 对同形组件共用原稿，保留独立名称和评审。支持通过 `iconMetadata` 查询关联图标。
- 新增[绘制规范](docs/design.md)和网站画布切换、同形筛选。

## 2.2.0

- 新增独立的 `@ba/unit-icons/metadata` 入口，提供全部 1,472 个图标的名称、别名、分类、阵营与版本检索。
- 上线[图标库和使用文档](https://jamesflare1212.github.io/BA-icons/)，支持中英文、过滤、收藏、尺寸和颜色预览、复制代码及下载 SVG。

## 2.1.0

新增 6 个手写单位图标，图标库共 1,472 个。可从 `@ba/unit-icons/categories/units` 具名导入，也可按组件名独立导入或动态加载。原有组件名和导入路径保持不变。

![CRRC、两名军官、战斧打击、BARS 和 Chaborz SPG-9](docs/units-2.1.svg)

| 单位与徽记 | 组件名 |
| --- | --- |
| CRRC 突击艇 | `Dlc4CrrcIcon` |
| 爱沙尼亚军官 | `UsOfficerEstIcon` |
| 战斧导弹打击 | `UsTomahawkStrikeIcon` |
| BARS 反器材步枪 | `Dlc3BarsAntiMaterialIcon` |
| 美国海军陆战队军官 | `UsOfficerUsmcIcon` |
| Chaborz SPG-9 | `Dlc3ChaborzSpg9Icon` |

## 2.0.0

### 升级注意事项

- 原有 672 个单位的组件名与导入路径保持不变。手写图形替换了旧轮廓，依赖 SVG 路径、视框或像素快照的项目需复核显示效果。
- `icons.json` 和 `UnitIconName` 现在覆盖全部六类图标。只接受单位的列表请使用 `iconNames.units`，对应类型为 `IconName<'units'>`。
- 单位仍默认显示为 48 × 24。方形图标默认 24 × 24，旗帜保留固有配色。自定义布局时可指定宽高。

### 新增

- 新增 794 个图标，含 531 个武器与挂架、150 个弹药、90 个属性与指令、17 个界面控件和 6 个旗帜。
- `@ba/unit-icons/catalog` 提供分组名称清单，`@ba/unit-icons/categories/*` 提供对应分类的具名组件。
- `Icon`、`isIconName`、`preloadIcon` 和 `createIcon` 支持全部类别。原有 `UnitIcon`、`isUnitIconName`、`preloadUnitIcon` 和 `createUnitIcon` 共用这些实现。

### 构建

- 直接从已通过两轮评审的 SVG 构建。单图标入口独立加载，动态加载按类别与显示比例分组。
- 移除旧的位图导入和轮廓修正工具，生成代码仅保留在构建产物中。
