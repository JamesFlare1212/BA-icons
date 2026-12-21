# 更新记录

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
