# Eureka Weather

优雷卡四岛天气预报，使用 Cloudflare Workers 静态资源托管。

[在线使用](https://eureka-weather.risona0328.workers.dev) · [问题反馈](https://github.com/Ookura-Risona/Eureka-Weather/issues)

## 功能

- 风岛、冰岛、火岛、水岛四行天气预报
- 艾欧泽亚天气开始时间和独立的昼夜时间带
- 倒计时、本地时间显示，支持 1～240 个时段
- 浅色、深色主题和分岛天气高亮设置
- 可选择本地时间是否显示秒数，偏好保存在当前浏览器
- 页面隐藏时暂停计时器，返回后自动同步，仅更新可见列的倒计时

网页使用设备时间在浏览器中计算，无需天气 API、数据库或登录。设备时间误差会影响结果。

## 本地开发

使用 Node.js 22.20 或更新版本，在仓库根目录运行

```sh
npm ci
npm test
npm run dev
```

## 部署

首次使用 Wrangler 时执行 `npx wrangler login`，然后运行 `npm run deploy`。

Worker 名称为 `eureka-weather`，配置在 `wrangler.json`。连接 Git 仓库部署时，根目录使用仓库根目录，构建命令留空，部署命令使用 `npm run deploy`。无需环境变量。

## 来源

天气概率、算法和默认高亮规则移植自 [SkyEye](https://github.com/Latihas/SkyEye) 的 `PData.cs`、`EorzeaWeather.cs` 和 `ConfigWindow.Fate.cs`，网页独立运行。
