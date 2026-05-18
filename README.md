# 2F Overtime Dungeon / 2楼加班副本

一个手机端优先的 **8bit 像素游戏风加班记录器**。

## 项目定位

英文名：**2F Overtime Dungeon**  
中文名：**2楼加班副本**

它不是普通后台网页，而是像 RPG 游戏 HUD 一样的加班记录工具。

## 功能

- 注册 / 登录
- 8bit 像素角色头像
- 首页加班统计
- 日历列表 / 月历切换
- 添加、编辑、删除加班记录
- 删除确认弹窗
- 日排 / 周排 / 月排 / 年排 / 等级排行
- 12级经验称号系统
- 当前用户 Markdown 表格导出
- 管理员账户
  - 账号：`owenlu`
  - 密码：`110110`
  - 管理员隐藏，不参与排行和统计
  - 管理员可删除普通用户
  - 管理员可修改普通用户 EXP

## 文件结构

```text
2f-overtime-dungeon/
├─ index.html
├─ 404.html
├─ manifest.webmanifest
├─ vercel.json
├─ package.json
├─ .nojekyll
├─ .gitignore
├─ README.md
├─ assets/
│  ├─ css/
│  │  └─ styles.css
│  ├─ js/
│  │  └─ app.js
│  └─ icons/
│     └─ favicon.svg
├─ docs/
│  ├─ DEPLOY.md
│  └─ LEVELS.md
└─ .github/
   └─ workflows/
      └─ deploy-pages.yml
```

## 数据说明

当前版本是纯前端静态网页，数据保存在浏览器 `localStorage`。

换设备、清理浏览器数据后，本地数据会丢失。后续如果转 Vercel 并想要多人云端同步，可接入：

- Supabase
- Firebase
- Vercel Postgres
- Neon
- PlanetScale

## 部署

查看：

```text
docs/DEPLOY.md
```

## 等级系统

查看：

```text
docs/LEVELS.md
```
