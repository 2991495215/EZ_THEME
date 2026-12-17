# EZ THEME
EZ THEME: A theme for V2Board / wyxBoard / XBoard

TAG: V2B 主题 \ V2B 开源主题 \ XB 主题 \ 主题 \ 面板美化包 \ V2Board 主题

点个 Star 呗大佬们

主题预览: https://t.me/Star_shipx/251

接主题定制！定制价格 500U 起，可选择开发语言 VUE / REACT, JS / TS

定制案例：https://t.me/Star_shipx/293

可以定制注册购买功能

# V2Board User 前端项目

一个美观、现代的V2Board管理后台前端项目，基于Vue 3开发。

## 特性

-  美观的UI设计，简约高端
-  支持亮色/暗色主题切换
-  内置国际化支持（中文/英文）
-  响应式设计，适配各种设备
-  完善的登录认证系统
-  模块化的代码结构，易于维护

## 社区与联系

👥 **公开群组**： [https://t.me/next_design_group](https://t.me/next_design_group)  
💬 **联系我**： [https://t.me/Cyou6](https://t.me/Cyou6)


## 项目结构

```
src/
├── api/                # API接口
├── assets/             # 静态资源
│   └── styles/         # 样式文件
│       ├── base/       # 基础样式
│       ├── components/ # 组件样式
│       └── layouts/    # 布局样式
├── components/         # 公共组件
├── composables/        # 组合式API
├── i18n/               # 国际化
│   └── locales/        # 语言包
├── router/             # 路由配置
├── store/              # Vuex存储
├── utils/              # 工具函数
└── views/              # 页面视图
```

## 开始使用

### 安装依赖

```bash
npm install
```

### 开发环境运行

```bash
npm run dev
```

### 生产环境构建

```bash
npm run build
```

## 自定义配置

### 主题配置

主题颜色、API和其他配置可以在 `src/config` 下文件中修改。

## 浏览器支持

- Chrome
- Firefox
- Safari
- Edge
- 其他现代浏览器


## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=EZTHEME/EZ_THEME&type=date&legend=top-left)](https://www.star-history.com/#EZTHEME/EZ_THEME&type=date&legend=top-left)


## 域名授权保护概述

项目中实现了严格的域名授权检测机制，确保只有授权的域名才能正常访问前端应用。未授权域名访问时会导致页面"卡死"，有效防止未经许可的网站托管您的前端代码。

## 核心文件及功能

### 1. 域名白名单配置
**文件路径:** `src/utils/baseConfig.js`

这个文件包含了授权域名的白名单列表：

```javascript
// 授权的前端域名列表
export const AUTHORIZED_DOMAINS = [
  'localhost',
  '127.0.0.1',
  // 在此处添加您授权的其他域名
];
```

这里您可以添加所有被授权访问您应用的域名。默认已包含本地开发常用的`localhost`和`127.0.0.1`

### 2. 安全功能配置
**文件路径:** `src/utils/baseConfig.js`

从现在开始，您可以使用安全配置选项来轻松启用或禁用各种安全功能，而无需删除代码：

```javascript
/**
 * 安全配置选项
 * 可以通过这些选项轻松启用或禁用各种安全功能
 */
export const SECURITY_CONFIG = {
  // 是否启用前端域名验证（前端域名检查，防止未授权域名访问）
  enableFrontendDomainCheck: true,
  
  // 是否启用API域名验证（API域名检查，防止接口被盗用）
  enableApiDomainCheck: true,
  
  // 是否启用反调试功能（阻止开发者工具和F12调试）
  enableAntiDebugging: true
};
```

如果您不想使用某项安全功能，只需将对应的选项设置为`false`即可，无需删除代码。

### 3. 域名检测逻辑
**文件路径:** `src/utils/domainChecker.js`

这个文件包含两个关键函数：

#### 检查域名是否授权
```javascript
export const isDomainAuthorized = () => {
  const currentDomain = window.location.hostname;
  return AUTHORIZED_DOMAINS.includes(currentDomain);
};
```
该函数获取当前访问的域名，并检查它是否在授权列表中。

#### 处理未授权域名
```javascript
export const handleUnauthorizedDomain = () => {
  if (!isDomainAuthorized()) {
    console.clear(); // 清除控制台
    
    // 阻止页面继续加载和交互，实现"卡死"效果
    const blockUI = () => {
      // 创建一个覆盖整个页面的元素
      const blocker = document.createElement('div');
      blocker.style.position = 'fixed';
      blocker.style.top = '0';
      blocker.style.left = '0';
      blocker.style.width = '100%';
      blocker.style.height = '100%';
      blocker.style.backgroundColor = '#ffffff';
      blocker.style.zIndex = '999999';
      document.body.appendChild(blocker);
      
      // 阻止所有用户交互
      document.body.style.overflow = 'hidden';
      
      // 禁用所有事件
      const disableEvents = (e) => {
        e.stopPropagation();
        e.preventDefault();
        return false;
      };
      
      // 捕获所有事件
      ['click', 'contextmenu', 'mousedown', 'mouseup', 'touchstart', 
       'touchend', 'keydown', 'keyup', 'keypress', 'scroll', 'wheel'].forEach(eventType => {
        document.addEventListener(eventType, disableEvents, { capture: true });
      });
      
      // 无限循环消耗资源，造成"卡死"效果
      const startLoop = () => {
        let arr = [];
        while (true) {
          arr.push(new Array(10000).fill('x').join(''));
          if (arr.length > 1000) arr = [];
        }
      };
      
      // 启动资源消耗循环
      setTimeout(startLoop, 500);
    };
    
    // 执行阻塞
    blockUI();
    
    return false;
  }
  
  return true;
};
```

这个函数是核心防护逻辑：
- 如果域名未授权，会执行以下操作：
  1. 清除控制台内容
  2. 创建一个全屏白色遮罩，阻止用户看到任何内容
  3. 禁用所有用户交互和事件（点击、滚动、触摸等）
  4. 启动一个无限循环，消耗系统资源，导致页面"卡死"
  5. 实际上形成了一种"白屏死锁"状态

### 4. 应用初始化时的域名检测
**文件路径:** `src/main.js`

在应用初始化的早期阶段执行域名检测：

```javascript
// 导入域名检查工具
import { handleUnauthorizedDomain } from './utils/domainChecker';
import { SECURITY_CONFIG } from './utils/baseConfig';

// 检查域名授权状态
// 如果域名未授权，将导致页面无法正常加载
// 注意：可以在 baseConfig.js 中设置 SECURITY_CONFIG.enableFrontendDomainCheck = false 来禁用此功能
if (!handleUnauthorizedDomain()) {
  // 未授权域名将在handleUnauthorizedDomain内部处理
  throw new Error('Unauthorized domain');
}
```

这段代码确保在应用其他部分初始化之前就完成域名检测，如果域名未授权，立即触发防护措施。

## 工作原理

1. 当用户访问您的网站时，`main.js`作为入口点最先执行
2. 首先检查`SECURITY_CONFIG.enableFrontendDomainCheck`是否启用
3. 如果启用了域名检查，它会调用`handleUnauthorizedDomain()`检查当前域名
4. `handleUnauthorizedDomain()`函数通过`isDomainAuthorized()`检查当前域名是否在白名单中
5. 如果域名未授权，执行`blockUI()`函数：
   - 创建白色全屏遮罩
   - 禁用所有用户交互
   - 启动资源消耗循环
   - 页面完全"卡死"
6. 如果域名授权，应用继续正常初始化和运行

## 如何配置安全功能

### 方式一: 使用配置选项（推荐）

1. 编辑`src/utils/baseConfig.js`文件
2. 修改`SECURITY_CONFIG`对象中的选项：
   ```javascript
   export const SECURITY_CONFIG = {
     // 设置为false可禁用前端域名验证
     enableFrontendDomainCheck: false,
     
     // 设置为false可禁用API域名验证
     enableApiDomainCheck: false,
     
     // 设置为false可禁用反调试功能
     enableAntiDebugging: false
   };
   ```
3. 保存文件并重新构建应用

### 方式二: 添加或修改授权域名

1. 编辑`src/utils/baseConfig.js`文件
2. 在`AUTHORIZED_DOMAINS`数组中添加您授权的所有域名
3. 保存文件并重新构建应用
4. 未列入的域名将无法正常访问您的应用

## 注意事项

1. 务必将您的开发域名（如`localhost`、`127.0.0.1`）保留在授权列表中，否则开发时将无法访问应用
2. 如需在多个域名下部署同一应用，请将所有这些域名添加到白名单
3. 域名检测是基于`window.location.hostname`，不包含协议（http/https）和端口号
4. 此保护机制与代码混淆和反调试措施协同工作，共同提供多层次的前端安全保护

## 安全考量

此域名授权检测机制是前端安全的重要组成部分，但请记住：
- 它主要目的是阻止简单的前端代码复制和未授权托管
- 对于确实关键的业务逻辑，应当放在后端处理
- 如您的应用包含敏感数据或功能，建议实施更全面的安全措施


1.如果不需要加密功能，需要删除的代码：
删除webpack-obfuscator依赖:
   npm uninstall javascript-obfuscator webpack-obfuscator

2.修改vue.config.js:
删除下面两行导入语句:
     const JavaScriptObfuscator = require('javascript-obfuscator');
     const WebpackObfuscator = require('webpack-obfuscator');

删除或注释掉整个WebpackObfuscator插件配置块(包含在if (process.env.NODE_ENV === 'production') 条件内的配置)

3.删除域名检测文件:
删除整个 src/utils/domainChecker.js 文件

4.删除反调试文件:
删除整个 src/utils/antiDebug.js 文件

5.从baseConfig.js中删除授权域名列表:
删除 AUTHORIZED_DOMAINS 常量定义

6.修改main.js:
删除这些导入语句:
     import { handleUnauthorizedDomain } from './utils/domainChecker';
     import { initAntiDebug } from './utils/antiDebug';
删除域名检测和反调试初始化代码:
     if (!handleUnauthorizedDomain()) {
       throw new Error('Unauthorized domain');
     }
     
     initAntiDebug();

通过上述删除操作，您将移除所有与代码加密、域名检测和反调试相关的功能，恢复到原始的未加密状态。应用将在任何域名上正常运行，且不会阻止开发者工具的使用。


## ZINC 线上改动的源码恢复

当前 main-lightweight 包含游客浏览、登录加载状态、八种语言的条款与隐私弹窗，以及后台站名读取。游客使用 XBoard 的公开套餐、教程和节点接口；账户数据、订单与服务器详情仍需登录。

运行 npm ci --ignore-scripts、npm test 和 npm run build。构建会生成 dist/dashboard.blade.php，并将资源路径设为 /theme/Xboard/；部署时使用生成的模板与同一批静态资源，不再手工修改文件哈希、importmap 或另建启动入口。XBoard 的 $title 会注入 window.XBOARD_APP_NAME，未注入时使用源码默认站名。

本次恢复不自动部署。API 使用同域相对地址 /api/v1；sub.trent30.com 已 308 跳转且不带 CORS 头，浏览器会拦截跨域请求。


## 当前构建与发布入口（2026-10-05）

- 当前优化源码：main-lightweight；服务器目录 /opt/ChatGPT/机场/EZ_THEME。不要从 storage/theme/Xboard/static 反向修改压缩代码。
- package-lock.json 纳入版本控制；使用 npm ci --ignore-scripts --no-audit --no-fund 安装锁定依赖。项目声明 Node 20.19.6；本轮另在 Node 24.18.0 验证，Node 20 尚未复测。
- 唯一待发布包入口：npm run release:build。先测试，再在全新 build/<UTC时间>-<源码提交> 生成模板、资源、Vite manifest 和 release.json 的完整 SHA256 清单。不会清理旧目录、部署或重启。dirty: true 只用于本地验收，不应当作为正式发布。
- npm run build 是日常检查入口，dist 不自动清空；不要把累计的 dist 作为发布包。发布只选一次 release:build 的输出目录。
- 发布前：核对运行容器、实际挂载、线上模板和 public 资源目录；在该次输出上完成 mock 登录回归，并核对 API 域名、后台站名、Logo、游客页面、法律弹窗、节点增强及现有 perf4 行为。源码找回不等于与线上完全一致。
- 发布时：同一发布包的资源先到位，再切换 dashboard.blade.php；保留上一版入口及资源供回滚，不把两个版本的模板与哈希混用，不给压缩文件加 importmap 补丁。之后校验实际 HTTP、资源 hash 和日志，不能只看容器状态。
- 2026-10-05 当次未部署，对齐当时尚未完成；2026-10-10 已合回差异并增加自动验收，见下一节。仍不得混入 sub0.zinc.mom 的独立轻量站。

## 线上与源码对齐（2026-10-10）

核对当前线上模板、可达静态资源和 public 资源。按功能计，源码补回 8 组差异：启动背景与默认字体、系统减少动态效果、游客 GET 短缓存、套餐重新激活时刷新并保留周期选择、图表加载状态及失败后真正重新下载、支付图标条尺寸、路由与语言切换不闪烁及进度条设置、文档刷新忙碌状态。

以下线上能力已在源码中，无需重复迁移：当前语言与英文按需加载、后台站名注入、游客浏览与私有接口隔离、文档请求取消及过期响应保护、节点详情请求隔离、稳定布局与按账户隔离的套餐页缓存、按需加载图表。Logo、favicon 和三份法律资源 SHA256 与线上一致。旧版本关闭节点呼吸动画的补丁不搬回；保留新国旗、线路标签、排版、红绿呼吸及三态主题切换，仅在系统要求减少动态效果时关闭动画。

所有定制以本仓库为唯一来源，不能直接修改线上压缩 JS/CSS。现有线上 tests/frontend-performance.cjs 绑定旧文件哈希、还要求禁用呼吸动画，不能直接验收新包；本仓库 scripts/check-release.mjs 复用其缓存、套餐刷新、文档竞态、图表失败恢复等检查思路，改为读取每次真实生产包，不绑定旧哈希。使用现有 Playwright/Chrome，不新增依赖。其他机器需设置 PLAYWRIGHT_MODULE 和 CHROME_PATH。

- npm run release:build 自动执行线上完整性检查、单元测试、生产构建、生产包浏览器回归，再生成 release.json。任一步失败，不会写出通过验收的 release.json。服务器默认限制 Node 堆为 768 MiB、单压缩进程，避免构建挤占服务内存；其他环境可自行设置 NODE_OPTIONS。
- 浏览器检查全部本地拦截：模拟登录、账户和支付数据，不向线上提交账号、订单或付款；检查法律弹窗、按需语言、15/30/60 秒缓存、套餐刷新、文档过期响应、1440/768/375 节点排版、国旗标签、普通/减少动态效果、支付图标、图表 503 后换 URL 重试。
- tests/live-theme-baseline.json 是本次核对的线上 perf4 基线。构建会逐文件校验；不一致先审查并将功能合回源码，不得只改校验值绕过。后续部署须连同 release.json 一起发布，完整性检查优先使用已部署的 release.json。历史未引用文件不清理。
- release.json 记录源码输入 SHA256，包含未提交和未跟踪源码；构建期间源码变更会让验收失败。dirty: true 仍只作为本地验收，不自动提交、推送、部署或重启。
- 发布必须来自该次通过验收的完整包：先资源、后模板，同时保留并发布 release.json；再核对实际 HTTP 和资源 SHA256。没有线上目录的开发机器仍执行生产包回归，但不能代替部署主机上的线上完整性检查。
- 本部署的模板由 /opt/xboard/storage/theme/Xboard 挂载到容器 /www/storage/theme/Xboard；实际静态资源位于 xboard-xboard-1 的 /www/public/theme/Xboard，宿主机 /opt/xboard/public/theme/Xboard 不挂载，不能只更新宿主机 public 目录。发布前重新确认挂载和实际视图解析路径。
- 先提交源码，重新运行 release:build，确认 dirty: false 和 browserRegression: passed，再推送对应提交。先将同包资源同步到挂载目录及容器 public 目录并校验，随后切换模板和 release.json，清理 Blade 视图缓存；保留旧模板及仍被旧页面引用的资源供回滚。不调用当前 ThemeService 的通用刷新：其 getThemePath 优先选择镜像内系统主题，并非实际视图使用的 storage 主题。

## 界面设计规则

**同类操作，手感一致。** 新增界面先查同类页面，优先复用组件、样式变量和过渡效果。修改公共交互时，一起检查其他入口。

### 界面操作顺序

- 信息靠左，操作靠右。同组按钮从左到右依次为辅助操作、主要操作，主按钮放在最右侧。例如「查看节点 → 加入共享」。
- 手机和桌面保持相同的阅读与键盘顺序。空间不足时让整组按钮移到信息下方，保留足够的点击范围。
- 每组只突出一个主要操作。筛选器默认采用中性色，下拉菜单沿按钮边缘向下展开，不回弹。
- 信息较少的提示卡可以用蓝色粗体、大图标和轻微倾斜突出主题，留足上下间距。窄屏优先按语义换行。

### 布局与加载

- 页面标题与正文左对齐，宽屏共用 `--page-limit`。卡片优先调整宽度和列数，保持行高稳定。例如节点列表按名称和标签的实际宽度排成 1～4 列。
- 骨架屏与实际内容的位置和尺寸对齐。数据就绪后，内容原位淡入。局部刷新保留布局，同一次操作只播放一次入场动画。

### 弹窗与遮罩

- 普通弹窗优先复用 `AppDialog`。自定义弹窗沿用 `src/App.vue` 的 `--overlay-color`、`--overlay-motion` 和 `overlay-fade`。遮罩与公告一致，打开时渐暗，关闭时渐亮，不加模糊。
- 遮罩同时覆盖正文、侧边栏和顶部按钮。自定义遮罩用 `<Teleport to="body">` 挂载。原生 `<dialog>` 参考公告，等淡出结束再关闭。动效遵循系统的「减少动态效果」偏好。

验收时，在桌面和窄屏下分别检查侧边栏展开与收起的效果。连续开关弹窗、切换页面和调整窗口宽度，检查有无闪烁、跳位或遮罩残留。

### 静态缓存与预览验收

- 预览使用 `node node_modules/vite/bin/vite.js preview --config vite.preview.config.js --outDir build/<构建目录>`。公开接口只读，浏览器访问根路径。
- 正式发布时，在源站和 CDN 对 `/theme/Xboard/static/` 下含构建哈希的 JS、CSS、字体与图片成功响应设置 `Cache-Control: public, max-age=31536000, immutable`。不要缓存 404、入口 HTML、动态配置、接口或登录态响应。保留上一版文件，避免已打开的页面在切换时丢失依赖。
- 在同一标签页普通刷新，核对带哈希的脚本不再传输正文、页面显示最近的公开数据并后台更新。更换语言、登录和退出后检查数据隔离。首次打开或会话存储不可用时应正常联网加载。
