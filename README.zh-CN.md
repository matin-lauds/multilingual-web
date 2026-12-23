# 多语言网站

[English](README.md) | [简体中文](README.zh-CN.md)

一个适用于多语言网站及事务邮件的可复用 Agent Skill 和无第三方依赖的 JavaScript 参考模块，支持英文、简体中文和繁体中文。独立于任何特定应用，仅使用接入应用自身的语言目录、配置与数据。

## 功能

- 统一语言标识，匹配地区别名、浏览器语言及带权重的 HTTP 语言协商。
- 优先级：显式选择 → Cookie → 本地存储 → 浏览器语言 → 回退语言，并安全处理存储受限情况。
- 仅对显式标注的文本界面及无障碍属性进行本地化，支持动态控件更新。
- 以稳定键维护完整语句翻译，检查各语言的键及占位符一致性。
- 同一语言的邮件主题、预标题、纯文本及转义后的 HTML，并提供保存收件人语言偏好的指南。
- 六项可执行的合成测试及实施检查清单。

本项目不是 AI 翻译器、托管翻译 API 或万能文本转换器。接入应用需要提供经过审核的翻译目录及真实集成测试。

## 安装 Agent Skill

在目标仓库根目录运行：

```bash
git clone https://github.com/auraliushale-rgb/multilingual-web.git
mkdir -p .agents/skills
cp -R multilingual-web/multilingual-web .agents/skills/
```

Windows PowerShell：

```powershell
git clone https://github.com/auraliushale-rgb/multilingual-web.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse multilingual-web/multilingual-web .agents/skills/
```

也可以将包含 SKILL.md 的内层目录复制至用户级 Agent Skills 目录。在 Codex 中调用 `$multilingual-web`，或将同一目录导入其他兼容 Agent Skills 的编程助手。

示例：“使用 multilingual-web 为当前应用增加英文、简体中文、繁体中文支持，并保留现有 UI 和账户流程。”

## 调用运行模块

测试和程序包需要 Node.js 20 或以上版本；浏览器使用需要现代 DOM。

```bash
npm install github:auraliushale-rgb/multilingual-web
```

```js
const i18n = require('multilingual-web');
const locale = i18n.requestLocale({
  'accept-language': 'zh-TW;q=0.9,en;q=0.8'
});
console.log(locale); // zh-Hant
```

准备自己的语言目录，将各支持语言映射到消息键。示例位于 `multilingual-web/assets/catalogs.js`。在浏览器中加载目录与 `runtime.js`（或打包），传入控制器：

```html
<button data-i18n="nav.settings">Settings</button>
<script src="runtime.js"></script>
<script src="catalogs.js"></script>
<script>
const ui = MultilingualWeb.browserController({ catalogs: MultilingualCatalogs });
ui.setLocale('zh-Hant'); // 保存显式偏好
</script>
```

仅将 data-i18n 应用于纯文本叶节点，内部包含图标或控件时分别标注文字。还支持 data-i18n-title、data-i18n-placeholder、data-i18n-aria-label、data-i18n-aria-description、data-i18n-aria-valuetext、data-i18n-alt。使用 data-i18n-skip 排除子树。控制器只写入文本和允许的属性，不写入 HTML。框架应用应将这些方法适配到已有渲染体系，而不是建立相互竞争的翻译层。

渲染事务邮件时，同一事件的主题、预标题和正文使用同一语言：

```js
const t = i18n.translator(yourCatalogs);
const mail = i18n.emailMessage(t, 'notice', 'en', { name: 'Example' });
// mail: locale、subject、text、html
```

异步通知使用收件人已保存的语言偏好。模块仅渲染邮件，不发送邮件。实际链接应使用可信 URL 构建器及应用自身的邮件队列。

## 项目结构

- `multilingual-web/SKILL.md`：Agent Skill 入口。
- `multilingual-web/agents/openai.yaml`：Skill 界面元数据。
- `multilingual-web/assets/runtime.js`：可移植的语言协商、目录校验、插值、邮件渲染和浏览器 UI 辅助函数。
- `multilingual-web/assets/catalogs.js`：合成示例翻译目录。
- `multilingual-web/assets/runtime.test.js`：Node 测试套件。
- `multilingual-web/references/`：详细的 UI、邮件及验证指南。

在仓库根目录运行 `npm test`。六项测试覆盖语言别名、权重、偏好顺序、翻译目录一致性、插值/回退及邮件安全。浏览器行为和真实邮件送达需由接入应用测试。

## 安全与限制

目标应用提供可信翻译目录、自身状态及授权策略。语言偏好并非身份认证。不要修改签名回调参数，不要翻译用户输入，也不要记录敏感插值参数。不要经由 innerHTML 注入翻译内容。法律和事务性文本需要适当专业审核，各语言的信息及同意范围必须保持一致。

采用 MIT 许可证，详见 [LICENSE](LICENSE)。
