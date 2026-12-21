# BA Icons · 断箭图标库

[浏览图标](https://jamesflare1212.github.io/BA-icons/) · [使用文档](https://jamesflare1212.github.io/BA-icons/?view=docs) · [更新记录](CHANGELOG.md)

**1,472 个手写 SVG 图标**，支持 React 18.3 和 19、TypeScript、ESM、CommonJS 和服务端渲染。图标随组件加载，无需请求图片或字体。

![Su-57、Ka-52、T-90M、S-400、F-22、AH-64、M1A2 和 Patriot PAC-2](docs/units.svg)

## 安装

在 React 项目中直接从 GitHub 安装，需要 Node.js 22 或更新版本。

```sh
pnpm add github:JamesFlare1212/BA-icons
```

安装后使用包名 `@ba/unit-icons` 导入组件。

<details>
<summary>pnpm 提示不允许运行构建脚本时怎么办？</summary>

从 GitHub 安装时，`prepare` 会构建组件和类型声明。若出现 `ERR_PNPM_GIT_DEP_PREPARE_NOT_ALLOWED`，核对仓库和提交后，将提示中带提交哈希的条目加入项目 `pnpm-workspace.yaml` 的 `onlyBuiltDependencies`，再运行上面的安装命令。

</details>

## 按用途选择入口

### 原生 SVG 和数据

[下载全套 SVG 或 JSON](https://jamesflare1212.github.io/BA-icons/?view=docs#svg)。无需 React。支持静态资源的打包工具可直接导入 `@ba/unit-icons/svg/RuSu57Icon.svg`，全量数据文件为 `@ba/unit-icons/data.json`。

```ts
import { getIconData, toSvg } from '@ba/unit-icons/data';

const icon = getIconData('RuSu57Icon');
const svg = toSvg(icon, { canvas: 'wide', title: 'Su-57' });
```

`data` 包含完整图形集。传入未知名称时，`getIconData` 返回 `undefined`。只需要序列化本地图标数据时，可单独导入 `@ba/unit-icons/renderer` 的 `toSvg`。使用外部 SVG 文件时通过 `img` 的 `alt` 命名。

### React 组件

固定图标直接从 `icons/组件名` 导入。单图标入口只引用该图标和公共渲染代码，支持默认导出和具名导出。

```tsx
import RuSu57Icon from '@ba/unit-icons/icons/RuSu57Icon';

export function Aircraft() {
  return <RuSu57Icon size="2em" color="royalblue" title="Su-57" />;
}
```

![Su-57 分别以 32 × 16、48 × 24、56 × 28 和 96 × 48 渲染](docs/sizes.svg)

需要同一类的多个图标时，从 `@ba/unit-icons/categories/分类名` 具名导入。支持 tree shaking 的打包工具可以移除未使用的组件。包根保留全部具名导出，也包含动态加载器，部分工具会额外生成动态分包。

| 图标 | 数量 | 分类名 |
| --- | ---: | --- |
| [单位与徽记](artwork/thumbnails) | 678 | `units` |
| [武器与挂架](artwork/weapons) | 531 | `weapons` |
| [弹药](artwork/ammo) | 150 | `ammo` |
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

## 按名称查找和加载

`@ba/unit-icons/metadata` 支持中英文名称、型号和原始素材键检索，多个条件用空格分隔。可以按 `category`、`role`、`faction`、`family` 和 `since` 筛选。检索数据只通过独立入口加载。

```ts
import { iconMetadata, searchIcons } from '@ba/unit-icons/metadata';

const tanks = searchIcons('艾布拉姆斯 SEP', { role: 'tank', faction: 'us' });
const aircraft = iconMetadata.RuSu57Icon;
```

阵营描述游戏中使用该图形的一方，共用图形标记为 `shared`，未指定或无法确认时标记为 `neutral`。首次收录指本库可核对的最早版本。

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
  return <Icon name={name} size={48} title={name} />;
}

export function warmUp(name: IconName<'weapons'>) {
  return preloadIcon(name);
}
```

`IconName` 包含全部组件名，`IconName<'units'>` 只包含单位名。动态组件在加载期间预留同尺寸空间，可传入 `fallback`。服务端渲染可直接导入组件，或先等待 `preloadIcon(name)`。

原始文件名与组件名的对应关系见 [icons.json](icons.json)。单位保留原键，如 `RU_SU57-Label` 对应 `RuSu57Icon`。其他图标使用相对 `public/assets` 的路径并去掉末尾的 `.png`，如 `icons/Fuel` 对应 `UiFuelIcon`。

## 尺寸、颜色与无障碍

- `canvas` 支持 `square`（24 × 24）、`standard`（48 × 24）、`wide`（72 × 24）和 `extra-wide`（96 × 24）。不传时沿用原比例。细长弹药可用 `<AmmoTomahawkIcon canvas="wide" />`。画布预设与解析函数可从 `@ba/unit-icons/canvas` 导入。
- `size` 为宽度，支持数字和 CSS 长度。方形图标默认 24 × 24，宽图标默认 48 × 24。可用 `width` 和 `height` 覆盖尺寸，图形等比居中。
- 1,466 个单色图标使用 `currentColor`，可通过 `color`、`className` 或 `style` 着色。6 个旗帜保留分层配色。
- 传入 `title` 可提供可访问名称，显式的 `aria-label` 或 `aria-labelledby` 优先。无名称的图标默认用于装饰。按钮应在按钮上提供操作名称。
- `ref` 指向 `SVGSVGElement`。包根导出 `IconProps`、`IconComponent`、`DynamicIconProps`、`IconCategory` 和 `IconName`。

小图适合识别轮廓。要辨认徽章文字、孔位或细桨叶，建议放大并保留型号文本。详见[画布与绘制规范](docs/design.md)。

![游骑兵 M240 徽记在 32、48、72 和 236 像素宽时的效果](docs/details.svg)

## 从 1.x 升级

原有 672 个组件名、单图标路径和 `UnitIcon` 系列接口继续可用。若应用遍历旧清单来展示单位，请改用 `iconNames.units`。所有剪影和留白均已重绘，依赖具体路径或 `viewBox` 的视觉快照需要更新。

## 开发

使用 Node.js 22 或更新版本。仓库保留 npm 锁文件，可用 `npm ci` 按锁文件安装。

```sh
pnpm test
pnpm run examples
pnpm run site
pnpm pack
```

[手写 SVG](artwork) 是唯一图形来源。新增或修改时，先放大对照原稿，再按实际尺寸检查深浅背景下的轮廓、开孔和留白。两轮通过后，同步提交 SVG、[评审记录](artwork/reviews.json) 和名称清单。评审记录按原始 PNG 路径索引，保存 SVG 的 SHA-256（UTF-8、LF）及两轮记录。本批图标由 AI 代理逐图目视复核。

新增图标须同时维护 [元数据](metadata/icons.json) 和[分类词表](metadata/roles.json)。[共用图稿](artwork/shared.json) 在 `iconMetadata` 中通过 `shape` 标识原稿，`sameShape` 列出其他同形组件。构建会校验路径和评审记录。用 `pnpm run examples` 刷新图例，用 `pnpm run site` 生成 `dist/site`。GitHub Pages 从 `gh-pages` 分支根目录发布该目录的内容。素材来源与许可见 [NOTICE.md](NOTICE.md)。
