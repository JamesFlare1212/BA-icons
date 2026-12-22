import { github, esc, iconButton } from './ui.js';
import { getIconData, iconVariants, toSvg } from './data.js';

export function documentation(t, version, count) {
  const total = count.toLocaleString('en-US');
  const files = (count * iconVariants.length).toLocaleString('en-US');
  const example = source => `<div class="example"><pre><code>${esc(source)}</code></pre>${iconButton('docs-copy',t('复制代码','Copy code'),'copy')}</div>`;
  const table = rows => `<table><tbody>${rows.map(([name, desc])=>`<tr><td>${esc(name)}</td><td>${esc(desc)}</td></tr>`).join('')}</tbody></table>`;
  const styles = iconVariants.map(key => [key, key[0].toUpperCase() + key.slice(1)]);
  const sections = [
    ['start', t('安装','Installation'), `
      <p>${t('从 GitHub 安装需要 Node.js 22 或以上版本。React 组件支持 React 18.3 和 19。','GitHub installs require Node.js 22 or later. The components support React 18.3 and 19.')}</p>
      ${example('pnpm add github:JamesFlare1212/BA-icons#v'+version)}
      <p>${t('如果 pnpm 拦截 prepare，核对仓库和提交哈希后，把提示中带哈希的条目加入 pnpm-workspace.yaml 的 onlyBuiltDependencies，再重新安装。','If pnpm blocks prepare, verify the repository and commit. Add the commit-specific entry suggested by pnpm to onlyBuiltDependencies in pnpm-workspace.yaml and install again.')}</p>`],
    ['styles', t('三种风格','Three styles'), `
      <p>${t(`${total} 个图标均提供三种风格。选择下图任一风格，即可打开图标库并查看同款。`,`All ${total} icons are available in three styles. Pick a style below to open it in the library.`)}</p>
      <div class="specimens">
        ${styles.map(([key,name])=>`<a href="?icon=UsM1A2Icon&amp;variant=${key}">
          ${toSvg(getIconData('UsM1A2Icon', key), { width: 144 })}
          <strong>${name}</strong>
        </a>`).join('')}
      </div>
      ${table([
        ['solid', t('默认风格，保留装备细节与旗帜原色。','Default artwork with detailed silhouettes and full-color flags.')],
        ['outline', t('单色线稿，圆角描边。每幅图单独调整线宽。','Monochrome drawings with rounded strokes weighted for each icon.')],
        ['compact', t('保留原稿比例和型号特征，针对小尺寸调整细线和开孔。','Silhouettes preserve the original proportions and model details, with fine features and cutouts adjusted for small sizes.')],
      ])}
      <p>${t('切换风格不会改变组件名或默认画布。三款共用 variant 参数，CSS 样式仍传给 style。','Switching styles preserves the component name and default frame. Use variant for the artwork and style for CSS.')}</p>`],
    ['svg', t('原生 SVG 与数据', 'SVG and icon data'), `
      <p>${t(`整包包含 ${files} 份 SVG，按 solid、outline、compact 分目录存放。每款也可单独下载 JSON。无需安装 React。`,`The archive contains ${files} SVGs grouped into solid, outline and compact folders. Each style also has its own JSON download. No React dependency is required.`)}</p>
      <div class="downloads">
        <a class="button secondary" download="ba-icons-${version}.zip" href="./${version}/ba-icons.svg.zip">${t('全部 SVG','All SVGs')} ↓ ZIP</a>
        ${styles.map(([key,name])=>`<a class="button secondary" download="ba-icons-${version}-${key}.json" href="./${version}/${key === 'solid' ? 'data' : key}.json">${name} ↓ JSON</a>`).join('')}
      </div>
      ${example(`import { getIconData, toSvg } from '@ba/unit-icons/data';

const icon = getIconData('RuSu57Icon', 'outline');
const svg = toSvg(icon, { canvas: 'wide', title: 'Su-57' });`)}
      <p>${t('自行渲染时请使用所选图标的 viewBox，线稿还需使用同一份数据中的 strokeWidth。旧数据未指定线宽时取 1.5。','For custom rendering, read viewBox and the outline strokeWidth from the selected artwork. Use 1.5 when older data omits the stroke width.')}</p>
      <p>${t('data 包含三款图形。只需要一种风格时，从分款入口读取数据并用 renderer 输出 SVG。也可以直接导入单个 SVG 文件。','The data entry includes all styles. To load one style, combine its data entry with the renderer. Bundlers with SVG support can also import individual files.')}</p>
      ${example(`import { iconData } from '@ba/unit-icons/data/compact';
import { toSvg } from '@ba/unit-icons/renderer';
import aircraft from '@ba/unit-icons/svg/compact/RuSu57Icon.svg';

const svg = toSvg(iconData.RuSu57Icon, { size: 32 });`)}
      <p>${t('使用 img 元素时，通过 alt 命名。外部文件不继承页面文字颜色。','Use alt on an img element. External SVG files do not inherit the page text color.')}</p>`],
    ['react', 'React', `
      <p>${t('已知组件名时从独立路径导入。同类组件可从分类入口具名导入。','Use the individual path for a known icon, or import several icons from the same category.')}</p>
      ${example(`import RuSu57Icon from '@ba/unit-icons/icons/RuSu57Icon';
import { UsM1A2Icon } from '@ba/unit-icons/categories/units';

export function Units() {
  return <>
    <RuSu57Icon variant="outline" size={72} color="#ce4921" title="Su-57" />
    <UsM1A2Icon variant="compact" title="M1A2" />
  </>;
}`)}
      ${table([
        ['variant',t('solid（默认）、outline 或 compact。','solid (default), outline or compact.')],
        ['size',t('宽度。方形图标默认 24 × 24，宽图标默认 48 × 24。','Width. Defaults to 24 × 24 for square icons and 48 × 24 for wide icons.')],
        ['width / height',t('覆盖尺寸，图形始终等比居中。','Override the frame dimensions. The artwork stays centered and proportional.')],
        ['color',t('单色图标继承文字颜色。仅 Solid 旗帜保留配色。','Icons inherit text color except for full-color Solid flags.')],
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
      <p>${t('小尺寸优先识别轮廓。比较型号时固定画布，并保留名称。精细徽章建议使用 96 像素或更大的宽度。','At small sizes prioritize silhouettes. Keep the same canvas and show model names when comparing variants. For detailed emblems, use widths of at least 96 px.')} <a href="?shared=1">${t('查看共用 Solid 原稿的型号','Explore shared Solid artwork')}</a></p>`],
    ['search', t('检索与元数据','Search and metadata'), `
      <p>${t('使用组件名、素材键、中英文关键词或型号搜索。多个词以空格分隔。可按 category、role、family、faction 和 since 组合筛选。','Search by component, asset key, model or keywords in English and Chinese. Separate terms with spaces. Combine category, role, family, faction and since filters.')}</p>
      ${example(`import { searchIcons, iconMetadata } from '@ba/unit-icons/metadata';

const matches = searchIcons('艾布拉姆斯 SEP', {
  category: 'units', faction: 'us', role: 'tank'
});
const su57 = iconMetadata.RuSu57Icon;`)}
      <p>${t('阵营按游戏中使用该型号的一方归类。双方使用同一型号或通用符号时标为“双方共用”，归属未确认时标为“其他 / 未指定”。首次收录指该组件名加入图标库的版本。','Faction follows the model in the game. Shared covers models and generic symbols used by both sides. Unconfirmed affiliations are unassigned. Added in refers to the first release of that component name.')}</p>
      <p>${t('不同型号可以复用同一份图稿。搜索型号可分别找到对应条目，输入完整素材键可查到复用该图稿的所有型号。','Different models may use the same artwork. Search by model for individual entries or enter the exact asset key to find all models using it.')} <a href="?q=ammo%2FAMMO_BUK_M2">${t('对照 Buk M2 和 RIM-162','Compare Buk M2 and RIM-162')}</a> · <a href="?q=Tomahawk">${t('试搜战斧','Try Tomahawk')}</a></p>`],
    ['dynamic', t('动态加载','Dynamic loading'), `
      <p>${t('只需名称时读取 catalog。动态加载前用 isIconName 校验。服务端渲染时可等待 preloadIcon 或直接导入组件。','Read catalog for the names alone. Narrow user input with isIconName. For SSR, await preloadIcon or import a component directly.')}</p>
      ${example(`import { iconNames } from '@ba/unit-icons/catalog';
import { Icon, isIconName, preloadIcon } from '@ba/unit-icons/dynamic';

export function Result({ name }: { name: unknown }) {
  if (!isIconName(name)) return null;
  return <Icon name={name} variant="compact" title={name} />;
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
