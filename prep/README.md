# Forma 蛋白质展示数据

原始文件来自 RCSB Protein Data Bank，下载日期为 2026 年 12 月 5 日。项目保留了原始副本，网页运行时无需联网。各条目的下载地址、按 LF 换行计算的 SHA-256 和处理统计见[数据清单](manifest.json)。

| 来源 | 保留链 | 展示内容 | 输出原子数 |
| --- | --- | --- | ---: |
| [1EMA](https://www.rcsb.org/structure/1EMA) | A | GFP，保留链内发色团 CRO 和 MSE | 1771 |
| [1M17](https://www.rcsb.org/structure/1M17) | A | EGFR，保留药物 AQ4 | 2526 |
| [1BRS](https://www.rcsb.org/structure/1BRS) | A、D | Barnase 与 barstar 复合物 | 1557 |

## 复现

在项目根目录运行 `node prep/prepare.cjs`。使用 Node.js 18 或更新版本，无需安装第三方包。脚本读取[原始文件](raw/)和本目录中的 [图鉴资源](thumbnails.json)，更新[展示副本](display/)和数据清单，并在项目根目录下自动创建输出目录，写入 `src/data/data.js`。这个路径是脚本的输出位置，运行前无需准备 src 目录。需要重新下载时，使用清单中的 source 地址，按大写编号保存为 .pdb 文件。数据库更新可能导致校验值变化。

脚本按 PDB 固定列读取记录，仅保留指定链并排除水。保留符合条件的 ATOM 和 HETATM，以免丢失发色团或药物。为避免同一原子重复显示，备用位置标记 altLoc 只取空白或 A，这一约定与链名无关。保留原坐标、原子序号、残基编号和对应的二级结构标记，连接记录仅引用保留的原子。展示副本省略与绘制无关的档案信息，完整记录见原件。

## 数据与网页的关系

生成的 JavaScript 数据文件保存展示用结构文本、链名、目标标识和图鉴插图。制作网页时，这些数据与渲染库和界面代码一起写入 [index.html](../index.html)。现有网页已经包含数据，可以直接离线打开。单独运行数据准备脚本不会更新网页。

图鉴使用从三维模型渲染的透明 WebP 插图。已有插图随数据提供，无需重新渲染。第三方渲染库的许可条款见 [3Dmol.js 许可声明](LICENSE-3Dmol.txt)。

## 可选开发工具

`render-atlas.cjs` 用于开发时重新渲染插图，依赖浏览器和 Playwright。`check-viewer.cjs` 是开发阶段的模块测试，还依赖完整开发目录中的查看器源码，仅凭提交材料无法运行。两者都不参与上述数据准备步骤。

[返回项目说明](../README.md)
