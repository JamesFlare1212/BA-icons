# BA Icons · 断箭单位图标

672 个单色 React SVG 单位图标。每个组件有独立名称、TypeScript 类型和可转发的 SVG ref，默认继承文字颜色。没有运行时图片请求、字体或模型依赖。

## 安装

在已有 React 18.3 或 19 的项目中执行以下命令。

```sh
npm install github:JamesFlare1212/BA-icons
```

Git 安装由 npm 的 `prepare` 脚本生成组件及类型声明。导入时使用包名 `@ba/unit-icons`。也可以用 `npm install ./ba-unit-icons-1.3.0.tgz` 安装本地打包文件。

## 已知型号

```tsx
import RuSu57Icon from '@ba/unit-icons/icons/RuSu57Icon';
import UsPatriotPac2Icon from '@ba/unit-icons/icons/UsPatriotPac2Icon';

export function Units() {
  return (
    <div>
      <RuSu57Icon size={56} title="Su-57" />
      <UsPatriotPac2Icon width={48} height={24} aria-label="Patriot PAC-2" />
    </div>
  );
}
```

固定型号推荐使用上面的单图标路径，同时支持默认导出和具名导出。也可以从包根统一导入。由于包根同时导出动态加载器，部分打包工具会保留全部图标。对体积敏感时请使用单图标路径。

```tsx
import { RuSu57Icon } from '@ba/unit-icons';

<RuSu57Icon size="2em" color="royalblue" aria-label="Su-57" />;
```

## 从数据选择型号

```tsx
import { UnitIcon, isUnitIconName, preloadUnitIcon } from '@ba/unit-icons/dynamic';

export function Silhouette({ name }: { name: unknown }) {
  if (!isUnitIconName(name)) return null;
  return <UnitIcon name={name} size={40} />;
}

export async function warmUp() {
  await preloadUnitIcon('RuSu57Icon');
}
```

`UnitIcon` 也从包根导出。仅需动态查找时使用 `@ba/unit-icons/dynamic`，按需加载 16 个本地分组中的对应模块。`isUnitIconName` 缩窄未知字符串的类型。`preloadUnitIcon` 返回组件并预热同组图标。首次异步加载时占用与图标相同尺寸的 SVG 空位，传 `fallback` 可自定义占位。服务端渲染优先使用具名导入，或提前等待 `preloadUnitIcon`。

组件名与原始缩略图键的对应见 [icons.json](icons.json)。其中 `RU_SU57-Label` 对应 `RuSu57Icon`。动态调用使用组件名，应用负责从游戏单位 ID 和实际配装解析该名称。部分型号共用剪影，建议同时保留型号文本。

## 接口

| 属性                          | 行为                                                                         |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `size`                        | 数字或 CSS 长度。默认宽 48，高 24，按 2:1 预留空间，剪影按原比例居中         |
| `width`、`height`             | 分别覆盖默认宽高                                                             |
| `color`、`className`、`style` | 默认 `currentColor`，可直接设置颜色或交给 CSS                                |
| `title`                       | 生成 SVG 标题和唯一的可访问名称。显式 `aria-label` 或 `aria-labelledby` 优先 |
| `ref`                         | 指向实际的 `SVGSVGElement`                                                   |
| `name`、`fallback`            | 动态组件使用，名称类型为 `UnitIconName`                                      |

组件接受其余原生 SVG 属性，图标路径由组件提供。无标题或名称时默认作为装饰图形，读屏会跳过。图标按钮应在按钮上说明操作。可从包根导入 `UnitIconComponent`、`UnitIconProps`、`UnitIconName` 和 `DynamicUnitIconProps`。

## 构建与检查

使用 Node.js 22 或更高版本，在仓库根目录执行以下命令。

```sh
npm ci
npm test
npm pack
```

测试构建 ESM 和 CommonJS 及对应类型，核对 672 份具名、子路径、动态导出和服务端渲染。打包白名单只包含编译文件、清单和说明文件。React 是 peer dependency。已在独立项目验证 React 18.3.1、19.3.1 和 TypeScript 的 NodeNext、Bundler 解析。

## 更新剪影

构建不需要 Python 或游戏文件。仅重新生成时需要 Python 3.11 以上和指定版本的 [BA-ReCard](https://github.com/JohnJinHM/BA-ReCard/tree/7764fc33ab41790e36182222bbbb0372a6fbb242/public/assets/thumbnails) 仓库。

```sh
python -m pip install Pillow==13.0.0 vtracer==1.0.0 resvg-py==0.5.0
python scripts/import-unit-icons.py ../BA-ReCard --audit icon-audit.json
npm test
```

[导入器](scripts/import-unit-icons.py) 校验 672 份 PNG 的固定摘要，以亮度乘透明度提取白色前景，消除阴影并恢复内部刻线。默认在三倍尺寸拟合轮廓。5 个特殊图标单独调参，6 个小尺寸原图保留[手工修正路径](scripts/outline-corrections.json)。所有图标均已对照原图、152 × 76、56 × 28 和 32 × 16 渲染逐项复核。更新源图后重新检查小尺寸内孔、边线及长宽比。当前审核分数衡量各尺寸白色前景的归一化绝对误差，不能与二值交并比直接比较。

游戏材料和上游项目声明见 [NOTICE.md](NOTICE.md)。
