# dsh-session-manager

给 DeepSeek Harness 自带的侧栏补上它没有的几件事：**全展开、多选、批量归档、真删除**。

不另开面板、不换列表——功能直接长在自带会话栏上。

## 装

```bash
dsh plugin --profile web add github:zhxs502/dsh-session-manager
```

或者用 Release 里的预构建 tgz（不需要联网到 GitHub 拉源码仓库）：

```bash
dsh plugin --profile web add https://github.com/zhxs502/dsh-session-manager/releases/download/v1.0.2/dsh-session-manager-1.0.2.tgz
```

装完刷新页面就能看到；Host 那半边的改动要重启 dsh 才生效。

## 用

**`…` 菜单**（每个会话行右侧）多出两行，位置在自带「归档」之前：

- **多选** — 进入多选模式，行首出现勾选框
- **删除…** — 选中该条并进入二次确认（不会直接抹盘）

**侧栏页脚**（设置旁边）：**全展开**。它不会去改自带的展开状态，而是反复点自带的「展开其余 N 个」按钮，直到全部摊开。

**底部操作条**（多选时浮出在左下角）：

| 选中集 | 显示的按钮 |
|---|---|
| 全未归档 | 全选 / 归档 / 取消归档 / 删除 / 取消选择 |
| 全已归档 | 取消归档 / 取消选择 |
| 混合 | 红字「不可同时处理已归档和未归档会话」，操作按钮全部置灰 |

删除要点两次确认。删掉的是磁盘上的会话记录，**不可恢复**。

## 要求

- dsh `>=0.2.2-rc.5`（`engines.dsh` 已声明）
- Web 与 Desktop 都可以；Windows 上对日志文件被占用做了重试，macOS / Linux 走同一套逻辑

## 实现要点

- 寄生在四个插槽上：`sidebar.workspaces.session.menu.item`、`sidebar.session.row.leading`、`sidebar.footer.action`、`shell.overlay`
- 归档行的行首格子在自带实现里是留空的，插槽进不去，所以那一格靠 DOM 补一个勾选框（`MutationObserver` + 定时兜底，React 重渲染冲掉就补回来）
- 删除走自己的 Host 路由 `/api/session-manager/op`——DSH 没有删除会话的公开 API，只能自己动磁盘
- 只接受本机回环 + 同源 + `application/json` 的请求

更细的实现说明在 [`docs/DETAIL.zh.md`](docs/DETAIL.zh.md)。

## License

MIT