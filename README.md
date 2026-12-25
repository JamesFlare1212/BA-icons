# BA Icons · 断箭图标库

[浏览图标](https://jamesflare1212.github.io/BA-icons/) · [使用文档](https://jamesflare1212.github.io/BA-icons/?view=docs) · [更新记录](CHANGELOG.md)

**1,814 个图标，三种风格，5,442 份基础 SVG 和 1,060 份历史 SVG**。支持 [按游戏版本查找图标](#按游戏版本查找图标)，涵盖 21 个正式版和 1 个 PTE。可直接下载，也可在 React 18.3 和 19 中使用。支持 TypeScript、ESM、CommonJS 和服务端渲染。

<picture>
  <source media="(max-width: 640px)" srcset="docs/styles-mobile.svg">
  <img src="docs/styles.svg" alt="Su-57、M1A2、Ka-52、M4A1 和雷达的 Solid、Outline、Compact 对照">
</picture>

| 风格 | `variant` | 适用场景 |
| --- | --- | --- |
| [Solid](https://jamesflare1212.github.io/BA-icons/?icon=UsM1A2Icon) | `solid`（默认） | 详细剪影、彩色旗帜 |
| [Outline](https://jamesflare1212.github.io/BA-icons/?icon=UsM1A2Icon&variant=outline) | `outline` | 线框界面、轮廓对照 |
| [Compact](https://jamesflare1212.github.io/BA-icons/?icon=UsM1A2Icon&variant=compact) | `compact` | 小尺寸图标、密集列表 |

## 安装

直接从 GitHub 安装，需要 Node.js 22 或更新版本。只使用 SVG 或 JSON 时也可以[直接下载](https://jamesflare1212.github.io/BA-icons/?view=docs#svg)。

```sh
pnpm add github:JamesFlare1212/BA-icons#v3.2.1
```

安装后使用包名 `@ba/unit-icons` 导入组件。建议固定提交。游戏版本查询需要图标库 3.2.0 或更新版本。本地可在本仓库运行 `pnpm pack`，再在应用中安装生成的 tgz。

`sameSeriesOnly`、`game.option` 和 `getOptionIcon` 从 3.2.1 起可用。也可以下载[预构建组件包](https://github.com/JamesFlare1212/BA-icons/releases/download/v3.2.1/ba-unit-icons-3.2.1.tgz)。

<details>
<summary>pnpm 提示不允许运行构建脚本时怎么办？</summary>

从 GitHub 安装时，`prepare` 会构建组件和类型声明。若出现 `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`，核对仓库和提交后，将提示中带提交哈希的条目加入项目 `pnpm-workspace.yaml` 的 `onlyBuiltDependencies`，再运行上面的安装命令。

</details>

## 按用途选择入口

### 原生 SVG 和数据

在网站中选择游戏版本和风格即可下载单个 SVG。[下载页](https://jamesflare1212.github.io/BA-icons/?view=docs#svg) 分开提供基础包和历史包。历史包按风格、源组件名、首次适用版本存放，`index.json` 列出各文件的完整适用版本和共用关系。需要辨认徽章文字、履带开孔或细长枪管时，建议使用 48–72 像素宽。

无需 React。支持静态资源的打包工具可直接导入 `@ba/unit-icons/svg/outline/RuSu57Icon.svg`。三款分别使用 `solid`、`outline`、`compact` 目录，省略风格目录时获得 Solid。

```ts
import { getIconData, toSvg } from '@ba/unit-icons/data';

const icon = getIconData('RuSu57Icon', 'outline');
const svg = toSvg(icon, { canvas: 'wide', title: 'Su-57' });
```

`data` 包含三套图形。`getIconData` 默认选择 Solid，传入未知名称时返回 `undefined`。只用一款时可按风格导入数据，或读取对应的 `@ba/unit-icons/data/compact.json`。使用外部 SVG 文件时，通过 `img` 的 `alt` 命名。

自行渲染时请使用所选手稿的 `viewBox`。Outline 的 `strokeWidth` 使用该画稿的坐标单位，旧数据缺省值为 `1.5`。React 组件与 `toSvg` 会自动应用这两个值。

```ts
import { iconData } from '@ba/unit-icons/data/compact';
import { toSvg } from '@ba/unit-icons/renderer';

const svg = toSvg(iconData.RuSu57Icon, { size: 32 });
```

### React 组件

固定图标直接从 `icons/组件名` 导入，支持默认导出和具名导出。单图标入口使用轻量版本解析器，只加载本图标的手稿和公共代码，无需加载全库图标可用性索引或 ID 映射。

```tsx
import RuSu57Icon from '@ba/unit-icons/icons/RuSu57Icon';

export function Aircraft() {
  return <RuSu57Icon variant="outline" size="2em" color="royalblue" title="Su-57" />;
}
```

![Su-57、Ka-52、T-90M、S-400、F-22、AH-64、M1A2 和 Patriot PAC-2](docs/units.svg)

需要同一类的多个图标时，从 `@ba/unit-icons/categories/分类名` 具名导入。支持 tree shaking 的打包工具可以移除未使用的组件。包根保留全部具名导出，也包含动态加载器，部分工具会额外生成动态分包。

| 图标 | 数量 | 分类名 |
| --- | ---: | --- |
| [单位与徽记](artwork/thumbnails) | 678 | `units` |
| [武器与挂架](https://jamesflare1212.github.io/BA-icons/?category=weapons) | 613 | `weapons` |
| [弹药](https://jamesflare1212.github.io/BA-icons/?category=ammo) | 410 | `ammo` |
| [属性与指令](artwork/icons) | 90 | `attributes` |
| [界面控件](artwork/chrome) | 17 | `controls` |
| [旗帜](artwork/flags) | 6 | `flags` |

[查看 2.1 新增的 6 个单位图标](docs/units-2.1.svg)

```tsx
import { UiAbilityRadarIcon, UiFuelIcon } from '@ba/unit-icons/categories/attributes';
import { WeaponInfM4A1Icon } from '@ba/unit-icons/categories/weapons';
import { FlagUsaIcon } from '@ba/unit-icons/categories/flags';

export function Equipment() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <UiAbilityRadarIcon title="雷达" />
      <UiFuelIcon title="燃料" />
      <WeaponInfM4A1Icon title="M4A1" />
      <FlagUsaIcon title="美国" />
    </div>
  );
}
```

![属性与界面控件、弹药、武器和六款彩色旗帜](docs/equipment.svg)

## 按游戏版本查找图标

省略版本或传 `'latest'` 都使用最新正式版。指定游戏版本号、Steam Build ID 或别名时，回退规则与 [BA-Units](https://github.com/JamesFlare1212/BA-Units) 一致。只安装图标库就可以按名称、素材键或游戏数据 ID 查询。

### 用名称、素材键或 ID

`matchIcon` 返回 `{ name, gameVersion }`，可直接传给 React 的 `Icon` 和框架无关的 `getIconData`。未匹配到时返回 `undefined`。

```tsx
import { matchIcon, iconsFor } from '@ba/unit-icons/match';
import { Icon } from '@ba/unit-icons/dynamic';
import { getIconData, toSvg } from '@ba/unit-icons/data';

const today = matchIcon('M10 布克');
const old = matchIcon('US_BOOKER-Label', '1.08');
const preview = old && <Icon {...old} variant="outline" title="旧版布克" />;
const svg = old && toSvg(getIconData(old, 'compact'), { width: 48 });

const game = iconsFor('1.0.8.rc2');
const booker = game.get('units', 453);
const delta = game.match('三角洲');
const tanks = game.search('', { role: 'tank', faction: 'us' });
const latest = booker && matchIcon(booker.name, 'latest');
```

`matchIcon(booker)` 保留已匹配的实际版本。将带版本的结果传给另一个版本的 `iconsFor(...).match`，或在 `matchIcon`、`getIconData` 中显式指定冲突版本时，会抛出 `RangeError`。要切换同名图标的版本，请传 `booker.name`。要查另一个版本中同一 ID 的图标，请在目标版本重新查 ID。

`matchIcon` 和 `game.match` 对已知组件名和完整素材键做精确匹配。选定版本没有该项时返回 `undefined`。共用素材键指向源组件，具体型号请用表名和同版 ID，例如 `matchIcon({ kind: 'units', id: 453 }, '1.08')`。普通文本优先匹配完整中英文名称，再考虑省略空格或标点的写法、类型和别名。`game.search(query)` 可列出相似候选。

### 与 BA-Units 1.4.1 配合

让 BA-Units 选择一次游戏版本，再用 `iconsFor(catalog)` 绑定实际版本和 Steam Build ID。单独的记录不带版本，请传同一目录中的记录或 ID。两个库可独立离线使用。

```tsx
import { loadVersion } from '@ba/units/core';
import { iconsFor, matchIcon } from '@ba/unit-icons/match';
import { Icon } from '@ba/unit-icons/dynamic';

const catalog = await loadVersion('1.3.0.2', { strategy: 'previous', sameSeriesOnly: true });
const game = iconsFor(catalog);
const loadout = catalog.getLoadout(136, [3038]);
const equipped = matchIcon(loadout);
const preview = equipped && <Icon {...equipped} title={loadout.name} />;

const option = catalog.getOption(3038);
const display = game.option(option);
const badge = display && <Icon {...display} variant="compact" />;
const picture = game.get('options', 3038);
const override = game.get('unitOverrides', 3038);
const weapons = loadout.weapons.map(({ weaponId }) => game.get('weapons', weaponId));
const ammo = game.match(catalog.getAmmunition(147));
```

此例实际使用 `1.3.0.1`。按用途选择接口。

- **选项列表**用 `game.option(3038)` 或 `game.option(option)`。仅当选项图是通用的 `UiModificationIcon` 时，依次尝试同版、同选项的标识覆盖和 `replaceUnitId` 指向的单位标识，均不可用时保留通用图。精确图、武器与弹药型号、`UiAmmoTypeIcon` 保持原样。`EMPTY` 和缺失项返回 `undefined`。
- **原始映射**用 `game.get('options', id)` 或 `game.match(option)` 查选项图，用 `game.get('unitOverrides', id)` 查单位标识覆盖，分别对应 `option.icon` 和 `option.unitIcon`。本例的选项图为 `UiModificationIcon`，列表显示 `Dlc3SpecnazVympelRpoIcon`。
- **整套配装**用 `matchIcon(loadout)`，它会考虑所有已选项和最终单位。只显示一个选项时，无需构造配装。

### 选择版本和回退策略

```ts
import { resolveVersion, getVersionIcon, getIconVersions, isIconInVersion } from '@ba/unit-icons/versions';
import { iconsFor } from '@ba/unit-icons/match';

const resolved = resolveVersion('1.4.0');
const sameOrOlder = iconsFor('1.1.0', { strategy: 'previous' });
const exact = iconsFor(27569374, { strategy: 'exact' });
const ref = getVersionIcon('units', 718, resolved);
const available = getIconVersions('WeaponTowM41AeroIcon');
const inBeta = isIconInVersion('WeaponTowM41AeroIcon', 27097349);
```

- `latest` 是默认版本。指定未收录的游戏版本时，默认策略 `nearest` 选择同渠道最近版本。同系列等距选旧版，跨系列等距选新版。比如 `1.4.0` 默认匹配 `1.5.0`，传 `{ crossSeriesTieBreak: 'older' }` 时匹配 `1.3.0.1`。
- `previous` 只允许同版或更早版本，`exact` 只允许精确版本、已知别名或 Build ID。
- `sameSeriesOnly` 默认 `false`，传 `true` 将回退限制在相同主、次版本号内。例如 `1.4.0` 没有同系列快照，`1.1.0` 在 `previous` 下没有同系列旧版，两者都会抛出 `RangeError`。传入非布尔值会抛出 `TypeError`。网站链接支持 `strategy`、`crossSeriesTieBreak` 和 `sameSeriesOnly=true`。
- 两段版本号表示系列末尾。正式版与 PTE 分开匹配。未知 Build ID、无效格式或无可用版本时抛出 `RangeError`。可从 `resolveVersion` 读取 `requestedVersion`、`version`、`fallback`、`sameSeries` 和 `direction`。
- 已解析的目录或配装按实际 `version` 使用，附带的 `buildId` 必须一致。版本冲突会报错。同版缺失的 ID 返回 `undefined`。例如单位 718 在 1.3.0.1 是 `Dlc2EstsofIcon`，在 1.5.0.2 是 `UsOfficerEstIcon`。
- 搜索和网站默认使用最新正式版。跨版本浏览用 `searchIcons('', { gameVersion: 'all' })` 或在网站选择“全部版本”。`since` 只表示首次收录该组件的图标库版本。
- 旧链接只指定组件名时，若最新正式版缺少该图标，网站会打开最后收录它的版本。链接指定了版本和策略但未能匹配时，网站保留请求并列出可选版本。选择有效版本后才能预览、复制代码和下载。

### 图标映射

| `getVersionIcon` 首个参数 | ID 对应的图标 |
| --- | --- |
| `units`、`weapons`、`ammunition`、`countries` | 单位标识、武器、弹药、国旗 |
| `options` | 选项 ID 对应的改装图标 |
| `unitOverrides` | 选项 ID 对应的单位标识替换 |

返回的 `key` 为本库素材键。`match` 区分素材（`asset`）、具体型号（`model`）、属性（`attribute`）、挂载武器（`weapon`）、弹药（`ammunition`）和通用占位（`generic`）。同一素材下，内部型号名可进一步区分 BA-Units 共用的图标。1.1.1 的武器 290 引用了该版缺失的 `FLOKS`，详见 `resolveVersion('1.1.1').unresolved`。

游戏版本筛选包含同版素材和数据映射，也包含军械库未展示的图标。

### 历史图稿与配装

在 `@ba/unit-icons/versions` 中，用 `getLoadoutIcon(loadout)` 取得最终单位标识，`getOptionIcon(id, loadout)` 取得选项显示图，`getVersionIcon('options', id, loadout)` 取得选项原图。这些接口返回 `IconRef` 或 `undefined`，渲染时请传入同一个版本来源。

```tsx
import { getLoadoutIcon } from '@ba/unit-icons/versions';
import { getIconRevision } from '@ba/unit-icons/history';
import { Icon } from '@ba/unit-icons/dynamic';

const ref = getLoadoutIcon(loadout);
const revision = ref && getIconRevision(ref.name, loadout);
const preview = ref && <Icon name={ref.name} gameVersion={loadout} title={loadout.name} />;
```

单个 React 组件同样支持 `gameVersion`。纯数据使用 `getIconData(name, variant, gameVersion)`。两种入口都会校验传入的版本和 Build ID，即使当前图标没有历史手稿。按名称渲染时，没有专用手稿的风格沿用共用手稿。检查组件可用性请用 `isIconInVersion`。

`getIconRevision` 按实际游戏版本返回原始 PNG 的 SHA-256（`solid`、`outline`）和已收录的专用风格（`overrides`）。无对应源图时返回 `undefined`，缺少原生线稿时 `outline` 为 `null`。历史稿按源组件与风格对应的原图摘要复用。原图索引见 [history.json](metadata/history.json)，安装包不含客户端位图。

纯 JSON 需要历史图形时读取 `@ba/unit-icons/data/history.json`。用 `copies[name] ?? name` 定位源组件，在 `drawings[源组件]` 中选择 `variant` 一致且 `versions` 包含完整版本号的记录，取其 `data` 并保留请求的组件名。没有对应记录时使用该风格的基础 JSON。

纯 JSON 可读 [`@ba/unit-icons/versions.json`](metadata/versions.json)。`groups` 按相同的适用版本集合去重。合并所有 `versions` 含目标完整版本号的组，`names` 为组件名，`bindings` 每行依次为表名、ID、组件名、匹配方式。可选的 `optionReplacements` 将通用选项 ID 映射到替换单位 ID。素材键见 [icons.json](icons.json)。

## 按名称查找和加载

`@ba/unit-icons/metadata` 支持中英文名称、型号和原始素材键检索，多个条件用空格分隔。可以按 `category`、`role`、`faction`、`family`、`since` 和 `gameVersion` 筛选。检索数据只通过独立入口加载。

```ts
import { iconMetadata, searchIcons } from '@ba/unit-icons/metadata';

const tanks = searchIcons('艾布拉姆斯 SEP', { role: 'tank', faction: 'us' });
const aircraft = iconMetadata.RuSu57Icon;
```

阵营按游戏中使用该型号的一方归类。双方使用同一型号或通用符号时标记为 `shared`，未指定或无法确认时标记为 `neutral`。`since` 指组件名首次收录的版本。

不同型号可以复用图稿。例如 [Buk M2 与 RIM-162](https://jamesflare1212.github.io/BA-icons/?q=ammo%2FAMMO_BUK_M2) 分别使用 `AmmoBukM2Icon`（俄方）和 `AmmoRim162Icon`（美方）。按型号分别检索，输入完整素材键 `ammo/AMMO_BUK_M2` 可查到两者。

`@ba/unit-icons/catalog` 只提供分组名称清单和类型。选图器可以先读取 `iconNames`，再用 `@ba/unit-icons/dynamic` 加载需要的分组。

```tsx
import { iconNames, type IconCategory, type IconName } from '@ba/unit-icons/catalog';
import { Icon, isIconName, preloadIcon } from '@ba/unit-icons/dynamic';

export function Choices({ category }: { category: IconCategory }) {
  return (
    <select aria-label="选择图标">
      {iconNames[category].map(name => <option key={name}>{name}</option>)}
    </select>
  );
}

export function Preview({ name }: { name: unknown }) {
  if (!isIconName(name)) return null;
  return <Icon name={name} variant="compact" size={48} title={name} />;
}

export function warmUp(name: IconName<'weapons'>) {
  return preloadIcon(name);
}
```

`IconName` 包含全部组件名，`IconName<'units'>` 只包含单位名。动态组件在加载期间预留同尺寸空间，可传入 `fallback`。服务端渲染可直接导入组件，或先等待 `preloadIcon(name)`。

原始文件名与组件名的对应关系见 [icons.json](icons.json)。单位保留原键，如 `RU_SU57-Label` 对应 `RuSu57Icon`。其他图标使用相对 `public/assets` 的路径并去掉末尾的 `.png`，如 `icons/Fuel` 对应 `UiFuelIcon`。

## 尺寸、颜色与无障碍

- 静态和动态组件用 `variant` 选择图形，`style` 保留给 CSS。可选值和类型由包根导出为 `iconVariants` 和 `IconVariant`。
- `canvas` 支持 `square`（24 × 24）、`standard`（48 × 24）、`wide`（72 × 24）和 `extra-wide`（96 × 24）。不传时沿用原比例。细长弹药可用 `<AmmoTomahawkIcon canvas="wide" />`。画布预设与解析函数可从 `@ba/unit-icons/canvas` 导入。
- `size` 为宽度，支持数字和 CSS 长度。方形图标默认 24 × 24，宽图标默认 48 × 24。可用 `width` 和 `height` 覆盖尺寸，图形等比居中。
- 单色图标使用 `currentColor`，可通过 `color`、`className` 或 `style` 着色。6 面旗帜仅在 Solid 中保留分层配色。
- 传入 `title` 可提供可访问名称，显式的 `aria-label` 或 `aria-labelledby` 优先。无名称的图标默认用于装饰。按钮应在按钮上提供操作名称。
- `ref` 指向 `SVGSVGElement`。包根导出 `IconProps`、`IconComponent`、`DynamicIconProps`、`IconCategory` 和 `IconName`。

![Su-57 分别以 32 × 16、48 × 24、56 × 28 和 96 × 48 渲染](docs/sizes.svg)

小图适合识别轮廓。比较相近型号时，建议使用相同的画布并显示型号名称。要辨认徽章文字、密集孔位或细桨叶，可将宽度增至 96 像素以上。详见[画布与绘制规范](docs/design.md)。

![游骑兵 M240 徽记在 32、48、72 和 236 像素宽时的效果](docs/details.svg)

## 版本迁移

从 2.x 升级时，原有组件名、`iconData`、`data.json` 及 `svg/组件名.svg` 仍指向 Solid。单个 React 组件现在包含对应的三款手稿。`data` 入口包含三款全量数据，如只使用 Solid，可切换到 `@ba/unit-icons/data/solid`。网站 ZIP 按风格分目录，读取压缩包的脚本需加上风格前缀。

从 1.x 升级时，原有 672 个组件名、单图标路径和 `UnitIcon` 系列接口继续可用。若应用遍历旧清单来展示单位，请改用 `iconNames.units`。所有剪影和留白均已重绘，依赖具体路径或 `viewBox` 的视觉快照需要更新。

## 开发

使用 Node.js 22 或更新版本。仓库保留 npm 锁文件，可用 `npm ci` 按锁文件安装。

```sh
pnpm test
pnpm run examples
pnpm run site
pnpm pack
```

常规构建和测试只用仓库内的版本快照。更新版本时，先在 BA-Units 运行 `pnpm build`，再在本仓库运行 `pnpm sync:versions ../BA-Units`。用 `pnpm check:versions ../BA-Units` 只读复核两份索引、构建标识、数据与图片摘要、映射和快照差异。两个命令默认读取同级 BA-Units。遇到共用素材且显示名称不足以区分的型号，在 [型号对照表](metadata/models.json) 中按来源图标与完整内部名核对。同步后运行 `pnpm test`。

跨库验证前先分别构建 BA-Units 和 BA-icons，再在本仓库执行 `pnpm run check:integration`，核对版本回退、配装和选项显示。第一个参数可指定 BA-Units 根目录，默认 `../BA-Units`。

本地审阅需要已构建的两个仓库，另需 Python、Pillow 和 NumPy。运行 `pnpm review:history ../BA-Units` 后，在浏览器中打开 `review/index.html`。页面直接读取本地归档和构建的 SVG，标记保存在当前浏览器，可导出和合并 JSON。审阅输出独立于 `dist`，不会随构建清空，也不进入安装包或公开网站。图稿和评审规则见[历史手稿](docs/design.md#历史手稿)。

[Solid 手稿](artwork) 和 [Outline、Compact 手稿](variants) 是图形来源。每款先放大对照原稿，再按实际尺寸检查深浅背景下的轮廓、开孔和留白。两轮通过后，同步提交 SVG、[Solid 评审](artwork/reviews.json)、[双款评审](variants/reviews.json) 和名称清单。本批图标由 AI 代理逐图目视复核。

新增图标须同时维护[元数据](metadata/icons.json)和[分类词表](metadata/roles.json)。`iconMetadata` 中的 `shape` 标识 Solid 原稿，`sameShape` 列出其他同形组件，`copyOf` 指向三款图稿的来源组件。详见[共用图稿规则](docs/design.md#共用图稿)。构建会校验路径和评审记录。用 `pnpm run examples` 刷新图例，用 `pnpm run site` 生成 `dist/site`。GitHub Pages 从 `gh-pages` 分支根目录发布该目录的内容。素材来源与许可见 [NOTICE.md](NOTICE.md)。
