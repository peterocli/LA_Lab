# Linear Algebra Lab

一个使用 React、TypeScript、Vite 和 SVG 构建的线性代数互动实验网站。

## 功能

- 矩阵计算：逆矩阵、行列式、行最简形、特征值、线性方程组和施密特正交化
- 可视化实验：矩阵变换、向量线性组合、特征子空间、方程组几何意义、SVD、同构向量空间等
- 项目式应用：图形学、PCA、向量检索、最小二乘、马尔可夫链、图像压缩和门限秘密共享
- 响应式界面，可在桌面浏览器和平板设备中使用

## 本地运行

推荐 Node.js 22.13 或更高版本。可使用 npm 或 pnpm，以下命令任选一组。

```bash
npm install
npm run dev
```

```bash
pnpm install
pnpm run dev
```

打开终端输出的本地链接。用 `npm test` 或 `pnpm test` 运行数学回归测试。

## 生产构建

```bash
pnpm run build
```

构建结果位于 `dist` 目录。

## GitHub Pages

仓库包含自动发布流程。推送到 `main` 分支后，GitHub Actions 会自动构建并发布网站：

https://peterocli.github.io/LA_Lab/
