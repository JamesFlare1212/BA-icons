import { github, esc, iconButton } from './ui.js';

export function documentation(t, version) {
  const example = source => `<div class="example"><pre><code>${esc(source)}</code></pre>${iconButton('docs-copy',t('复制代码','Copy code'),'copy')}</div>`;
  const table = rows => `<table><tbody>${rows.map(([name, desc])=>`<tr><td>${esc(name)}</td><td>${esc(desc)}</td></tr>`).join('')}</tbody></table>`;
  const sections = [
    ['start', t('安装','Installation'), `
      <p>${t('从 GitHub 安装需要 Node.js 22 或以上版本。React 组件支持 React 18.3 和 19。','GitHub installs require Node.js 22 or later. The components support React 18.3 and 19.')}</p>
      ${example('pnpm add github:JamesFlare1212/BA-icons#v'+version)}
      <p>${t('如果 pnpm 拦截 prepare，核对仓库和提交哈希后，把提示中带哈希的条目加入 pnpm-workspace.yaml 的 onlyBuiltDependencies，再重新安装。','If pnpm blocks prepare, verify the repository and commit. Add the commit-specific entry suggested by pnpm to onlyBuiltDependencies in pnpm-workspace.yaml and install again.')}</p>`],
    ['svg', t('原生 SVG 与数据', 'SVG and icon data'), `
      <p>${t('可直接下载完整图标包，或从下列独立入口使用 SVG 和 JSON。无需安装 React。','Download the full set or use the standalone SVG and JSON entries. No React dependency is required.')}</p>
      <div class="downloads">
        <a class="button secondary" download="ba-icons-${version}.zip" href="./${version}/ba-icons.svg.zip">${t('全部 SVG','All SVGs')} ↓ ZIP</a>
        <a class="button secondary" download="ba-icons-${version}.json" href="./${version}/data.json">${t('图标数据','Icon data')} ↓ JSON</a>
      </div>
      ${example(`import { getIconData, toSvg } from '@ba/unit-icons/data';

const icon = getIconData('RuSu57Icon');
const svg = toSvg(icon, { canvas: 'wide', title: 'Su-57' });`)}
      <p>${t('只需要单个文件时，通过支持 SVG 资源的打包工具导入。数据入口包含整套图形，独立的 renderer 入口只提供渲染函数。','For individual files use a bundler that supports SVG imports. The data entry contains the whole collection. The renderer entry only supplies the SVG serializer.')}</p>
      ${example(`import aircraft from '@ba/unit-icons/svg/RuSu57Icon.svg';
import { toSvg } from '@ba/unit-icons/renderer';`)}
      <p>${t('使用 img 元素时，通过 alt 命名。外部文件不继承页面文字颜色。','Use alt on an img element. External SVG files do not inherit the page text color.')}</p>`],
    ['react', 'React', `
      <p>${t('已知组件名时从独立路径导入。同类组件可从分类入口具名导入。','Use the individual path for a known icon, or import several icons from the same category.')}</p>
      ${example(`import RuSu57Icon from '@ba/unit-icons/icons/RuSu57Icon';
import { UsM1A2Icon } from '@ba/unit-icons/categories/units';

export function Units() {
  return <>
    <RuSu57Icon size={72} color="#ce4921" title="Su-57" />
    <UsM1A2Icon title="M1A2" />
  </>;
}`)}
      ${table([
        ['size',t('宽度。方形图标默认 24 × 24，宽图标默认 48 × 24。','Width. Defaults to 24 × 24 for square icons and 48 × 24 for wide icons.')],
        ['width / height',t('覆盖尺寸，图形始终等比居中。','Override the frame dimensions. The artwork stays centered and proportional.')],
        ['color',t('单色图标继承文字颜色。旗帜保留配色。','Monochrome icons inherit text color. Flags retain their own colors.')],
        ['title',t('为有意义的图标提供名称。无名称时用作装饰，按钮应单独命名。','Label meaningful icons. Unnamed icons are decorative. Give icon buttons their own accessible name.')],
        ['ref',t('指向 SVGSVGElement。','Points to the SVGSVGElement.')],
      ])}`],
    ['frames', t('画布与视觉规范', 'Canvas and design'), `
      <p>${t('画布只改变布局空间，图形等比居中。切换预设时，动态占位与加载后的图标使用相同的尺寸。size 指定宽度，单独传入的 width 和 height 优先。','The canvas changes the frame, keeping artwork proportional and centered. Loading placeholders use the same dimensions. size sets the width. Explicit width and height take priority.')}</p>
      ${table([
        ['square',t('24 × 24，适合属性、指令和按钮。','24 × 24 for stats, commands and buttons.')],
        ['standard',t('48 × 24，单位列表的默认比例。','48 × 24 for unit lists.')],
        ['wide',t('72 × 24，适合武器和弹药。','72 × 24 for weapons and ammunition.')],
        ['extra-wide',t('96 × 24，适合细长炮管和弹体。','96 × 24 for long barrels and missiles.')],
      ])}
      ${example(`import AmmoTomahawkIcon from '@ba/unit-icons/icons/AmmoTomahawkIcon';

export const Round = () => <AmmoTomahawkIcon canvas="wide" />;`)}
      <p>${t('小尺寸优先识别轮廓。比较型号时固定画布，并保留名称。精细徽章建议使用 96 像素或更大的宽度。','At small sizes prioritize silhouettes. Keep the same canvas and show model names when comparing variants. For detailed emblems, use widths of at least 96 px.')} <a href="?shared=1">${t('查看共用图形的型号','Explore shared artwork')}</a></p>`],
    ['search', t('检索与元数据','Search and metadata'), `
      <p>${t('使用组件名、素材键、中英文关键词或型号搜索。多个词以空格分隔。可按 category、role、family、faction 和 since 组合筛选。','Search by component, asset key, model or keywords in English and Chinese. Separate terms with spaces. Combine category, role, family, faction and since filters.')}</p>
      ${example(`import { searchIcons, iconMetadata } from '@ba/unit-icons/metadata';

const matches = searchIcons('艾布拉姆斯 SEP', {
  category: 'units', faction: 'us', role: 'tank'
});
const su57 = iconMetadata.RuSu57Icon;`)}
      <p>${t('阵营按游戏中使用该图形的一方归类，未确认的标为“其他 / 未指定”。首次收录指本库最早可核对的版本。','Faction describes the in-game side using the graphic. Unconfirmed affiliations are unassigned. Added in refers to the earliest documented library version.')} <a href="?q=Tomahawk">${t('试搜战斧','Try Tomahawk')}</a></p>`],
    ['dynamic', t('动态加载','Dynamic loading'), `
      <p>${t('只需名称时读取 catalog。动态加载前用 isIconName 校验。服务端渲染时可等待 preloadIcon 或直接导入组件。','Read catalog for the names alone. Narrow user input with isIconName. For SSR, await preloadIcon or import a component directly.')}</p>
      ${example(`import { iconNames } from '@ba/unit-icons/catalog';
import { Icon, isIconName, preloadIcon } from '@ba/unit-icons/dynamic';

export function Result({ name }: { name: unknown }) {
  if (!isIconName(name)) return null;
  return <Icon name={name} title={name} />;
}

export const warmUp = () => preloadIcon(iconNames.units[0]);`)}`],
    ['categories', t('分类入口','Categories'), `
      ${table([['units',t('单位与徽记','Units and emblems')],['weapons',t('武器与挂架','Weapons and mounts')],['ammo',t('弹药','Ammunition')],['attributes',t('属性与指令','Attributes and orders')],['controls',t('界面控件','Interface controls')],['flags',t('旗帜','Flags')]])}`],
    ['about', t('来源与版本','Credits and releases'), `
      <p>${t('本站使用本库手绘 SVG。收藏保存在当前浏览器中。','This site uses the hand-drawn SVGs in this library. Favorites are stored in this browser.')}
      <a href="${github}/blob/v${version}/NOTICE.md">${t('来源与许可','Sources and license')}</a> ·
      <a href="${github}/blob/v${version}/CHANGELOG.md">${t('更新记录','Changelog')}</a></p>`],
  ];
  return `<nav>${sections.map(([id,text]) => `<a href="#${id}">${text}</a>`).join('')}</nav>
    <article><h1>${t('使用指南','Using BA Icons')}</h1>
    ${sections.map(([id,text,body])=>`<section id="${id}"><h2>${text}</h2>${body}</section>`).join('')}</article>`;
}
