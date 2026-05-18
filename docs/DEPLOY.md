# 部署说明

## 方案 A：GitHub Pages，推荐

### 方法 1：仓库根目录直接发布
1. 新建 GitHub 仓库，例如 `2f-overtime-dungeon`。
2. 把本项目所有文件上传到仓库根目录。
3. 进入仓库 `Settings > Pages`。
4. Source 选择 `Deploy from a branch`。
5. Branch 选择 `main`，目录选择 `/root`。
6. 保存后等待 Pages 生成网址。

### 方法 2：GitHub Actions 自动部署
本项目已经包含：

```text
.github/workflows/deploy-pages.yml
```

上传到 GitHub 后，在仓库 `Settings > Pages` 中把 Source 设置为 `GitHub Actions` 即可。

## 方案 B：Vercel

1. 打开 Vercel，选择 `Add New Project`。
2. 导入这个 GitHub 仓库。
3. Framework Preset 选择 `Other` 或保持默认静态项目。
4. Build Command 留空。
5. Output Directory 留空。
6. Deploy。

本项目已包含 `vercel.json`，用于兼容静态单页应用刷新。

## 本地测试

直接双击 `index.html` 可以打开。

也可以用本地服务器：

```bash
npm run dev
```

如果没有安装 Node，可以用 Python：

```bash
python -m http.server 5173
```

然后访问：

```text
http://localhost:5173
```
