# 网站与事务邮件本地化

**简体中文** · [English](README.en.md)

用同一套翻译目录处理网页文案、无障碍标签和事务邮件。JavaScript 运行模块可在浏览器与 Node.js 中使用，内置英文、简体中文和繁体中文三种语言的匹配规则。实际译文由接入应用提供。

[运行模块](multilingual-web/assets/runtime.js) · [示例词条](multilingual-web/assets/catalogs.js) · [语言协商与界面](multilingual-web/references/locales.md) · [邮件规范](multilingual-web/references/email.md) · [验收清单](multilingual-web/references/verification.md)

## 从请求头生成一封邮件

使用 Node.js 20 或以上版本，无需第三方依赖。先从仓库根目录运行测试。

```sh
git clone https://github.com/matin-lauds/multilingual-web.git
cd multilingual-web
npm test
```

将下例保存为仓库根目录的 `demo.cjs`，运行 `node demo.cjs`。法语的权重最高，但当前目录没有法语，程序会继续选取繁体中文。最后一行检查姓名中的 `&` 是否已在邮件 HTML 中转义。

```js
const i18n = require('./multilingual-web/assets/runtime.js')
const catalogs = require('./multilingual-web/assets/catalogs.js')
const issues = i18n.validateCatalogs(catalogs)
if (issues.length) throw new Error(issues.join('\n'))

const locale = i18n.requestLocale({
  'Accept-Language': 'fr;q=1,zh-TW;q=0.9,en;q=0.7'
})
const t = i18n.translator(catalogs)
const mail = i18n.emailMessage(t, 'notice', locale, { name: 'A & B' })
console.log(locale, t('nav.settings', locale))
console.log(mail.subject)
console.log(mail.html.includes('A &amp; B'))
```

```text
zh-Hant 設定
帳戶設定已更新
true
```

在其他项目中可运行 `npm install github:matin-lauds/multilingual-web`，使用 `require('multilingual-web')` 加载模块，并传入自己的翻译目录。

## 如何确定语言

| 场景 | 选择顺序 |
| --- | --- |
| 浏览器 `browserController` | 有效的 `?lang=` → Cookie → 本地存储 → 浏览器语言列表 → 回退语言 |
| 服务端 `requestLocale` | `ui_locale` Cookie → 按权重排列的 `Accept-Language` → 回退语言。支持 Headers 对象和普通请求头对象。 |
| 业务层 `resolveLocale` | 按 `explicit`、`cookie`、`stored`、`languages`、`fallback` 的顺序选取有效值。账号偏好由接入方读取并确定优先级。 |

`normalizeLocale` 将 `en-US` 等映射为 `en`，将 `zh`、`zh-CN`、`zh-SG` 映射为 `zh-Hans`，将 `zh-TW`、`zh-HK`、`zh-MO` 映射为 `zh-Hant`。同时包含文字和地区标签时，优先识别 `zh-Hans` 或 `zh-Hant`。无法匹配时返回 `null`。请求头解析忽略通配符、零权重和非法权重，同权重沿用原顺序。默认回退到英文。

## 在页面上切换语言

将下面的 HTML 放在仓库根目录，通过本地 HTTP 服务打开。每次点击按钮，界面会依次切换语言，并更新 `<html>` 的 `lang` 和 `data-locale` 属性。用 `?lang=zh-TW` 打开时，问候语应为“您好，Lin”。

```html
<button id="language" type="button" data-i18n="nav.language">Language</button>
<p data-i18n="profile.greeting"></p>
<script src="./multilingual-web/assets/runtime.js"></script>
<script src="./multilingual-web/assets/catalogs.js"></script>
<script>
  const ui = MultilingualWeb.browserController({
    catalogs: MultilingualCatalogs,
    variables: () => ({ name: 'Lin' })
  })
  document.getElementById('language').addEventListener('click', () => {
    const languages = MultilingualWeb.LOCALES
    ui.setLocale(languages[(languages.indexOf(ui.locale) + 1) % languages.length])
  })
</script>
```

- **保存偏好**。有效的 URL 选择和默认的 `ui.setLocale(tag)` 会尝试写入 Cookie 和本地存储，默认键均为 `ui_locale`。临时切换可传入 `false` 作为第二个参数。存储受限时当前页面仍可切换。
- **保护交互**。`data-i18n` 用于纯文本叶节点。若按钮包含图标，单独标注文字元素。`data-i18n-` 后可接 `title`、`placeholder`、`aria-label`、`aria-description`、`aria-valuetext` 和 `alt`。用 `data-i18n-skip` 排除子树，不修改用户输入或签名回调地址。
- **动态更新**。控制器默认观察新增节点和标注属性变化，切换时触发 `localechange`。业务变量变动后可调用 `ui.refresh()`，组件卸载时调用 `ui.disconnect()`。使用框架时让已有渲染层统一管理文本。

## 维护目录与邮件模板

| 接口 | 约定 |
| --- | --- |
| `validateCatalogs(catalogs)` | 以默认英文目录为基准检查缺失、多余、空白词条和占位符名称。无问题时返回 `[]`，建议在构建时执行。 |
| `translator(catalogs, fallback, onMissing)` | 返回按完整语句键取词的函数。当前语言缺词时通知回调并尝试回退。没有可用词条或缺少 `{{name}}` 等变量时抛错。 |
| `emailMessage(t, event, locale, vars)` | 同一事件读取 `.subject`、`.preheader`、`.body` 三个键，返回 `locale`、`subject`、`text`、`html`。预标题嵌在 HTML 内，主题中的换行会被清理。 |

异步通知使用收件人保存的语言。新增邮件时同步审校三套模板，确保时限、操作要求和同意范围一致。纯文本保留原值，HTML 对预标题和正文转义。链接由应用使用可信地址构建，邮件队列及投递由应用提供。请勿将敏感插值内容写入日志，也不要把翻译内容直接写入 `innerHTML`。

## 在编程助手中使用

在目标项目根目录运行以下命令，将包含 [SKILL.md](multilingual-web/SKILL.md)、示例和参考资料的内层目录复制到技能目录。跨项目使用时，将同一目录放到 `~/.agents/skills/`。其他兼容的编程助手也可以直接导入该目录。

```bash
git clone https://github.com/matin-lauds/multilingual-web.git
mkdir -p .agents/skills
cp -R multilingual-web/multilingual-web .agents/skills/
```

<details>
<summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/matin-lauds/multilingual-web.git
New-Item -ItemType Directory -Force .agents/skills | Out-Null
Copy-Item -Recurse multilingual-web/multilingual-web .agents/skills/
```

</details>

下面的示例可直接用于 Codex。

> $multilingual-web 让设置页与通知邮件共用三种语言的翻译目录，保留现有表单交互，并检查缺失键与变量。

## 验证范围

[六项单元测试](multilingual-web/assets/runtime.test.js)覆盖语言别名、权重、偏好顺序、词条和变量校验、回退与邮件转义。集成时还应验证多次切换、刷新后的偏好、动态控件、窄屏、受限存储和测试邮箱中的实际显示效果。

## 许可证

[MIT](LICENSE)。
