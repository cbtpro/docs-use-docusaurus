---
title: Git 从入门到工程实践
authors: [cbtpro]
description: 从对象模型到协作规范,系统梳理工作区与暂存区、提交历史、分支合并、Rebase、冲突恢复与工程化实践。
tags:
  - git
  - 版本控制
  - 团队协作
toc_max_heading_level: 2
---

系统学习教程 · 命令参考手册 · 团队协作规范 · 故障恢复指南

本文系统介绍 Git 的核心概念、常用命令、提交历史管理、分支协作、冲突处理、工程化实践与底层原理，并覆盖 `--continue`、`--abort`、`--allow-empty`、Issue 引用、Gitmoji、Commit Message 规范以及 Author/Committer 身份管理等实际开发中常见的问题。

文档以 Git 命令行作为基础。IntelliJ IDEA、VS Code 等 IDE 的 Git 功能本质上也依赖这些概念，理解命令行有助于正确判断 IDE 中的操作行为。

{/* truncate */}

## 目录

1. Git 基础与环境配置
2. 工作区、暂存区与本地仓库
3. Commit、HEAD 与提交历史
4. Git Revision 语法
5. 分支管理与 Merge
6. Rebase 与交互式历史整理
7. Cherry-pick、Reset 与 Revert
8. 远程仓库、Fetch、Pull 与 Push
9. Commit Message 与团队协作规范
10. Git 操作状态管理与冲突恢复
11. Git 历史恢复与问题定位
12. Git 底层原理
13. Git 工程化实践
14. 附录：命令速查与场景索引

## 第 1 章 Git 基础与环境配置

### 1.1 Git 是什么

Git 是一种分布式版本控制系统（Distributed Version Control System，DVCS），用于记录文件变更、管理提交历史以及支持多人协作。

Git 的主要能力包括：

- 记录项目在不同时间点的文件快照。
- 通过分支实现并行开发。
- 合并不同开发分支的变更。
- 查看、比较和恢复历史版本。
- 与远程仓库交换提交及引用。
- 通过提交历史追踪变更来源。

Git 并不是简单地保存每个文件的修改记录，而是以内容寻址对象的形式管理项目快照及提交关系。

### 1.2 Git 的基本工作模型

三个区域分别承担不同职责：

| 区域                | 说明                              |
| ----------------- | ------------------------------- |
| 工作区（Working Tree） | 开发者直接编辑的项目文件                    |
| 暂存区（Index）        | 下一次提交准备包含的文件快照                  |
| 本地仓库（Repository）  | 存储 Commit、Tree、Blob 等 Git 对象及引用 |

通常的开发流程是：

```bash
git status
git add -p
git diff --cached
git commit -m "feat(user): add user profile"
```

先检查、选择性暂存、审查暂存内容，再创建提交。

### 1.3 安装与版本检查

```bash
git --version
```

查看 Git 的可用帮助：

```bash
git help
git help commit
git commit -h
```

完整手册可访问 [Git 官方命令文档](https://git-scm.com/docs)。

### 1.4 初始化与克隆仓库

#### 初始化新仓库

```bash
mkdir example-project
cd example-project

git init -b main
```

`-b main` 指定初始分支名称。

#### 克隆已有仓库

```bash
git clone git@github.com:organization/example-project.git
cd example-project
```

克隆操作会获取远程仓库的对象和引用，并通常配置名为 `origin` 的远程仓库。

### 1.5 配置 Author 和 Email

配置默认提交身份：

```bash
git config --global user.name "Zhang San"
git config --global user.email "personal@example.com"
```

查看配置：

```bash
git config --global --list
git config --show-origin --get user.name
git config --show-origin --get user.email
```

#### 为什么需要正确配置

每个 Git Commit 都包含作者和提交者信息。

例如：

```text
author Zhang San <personal@example.com> 1793000000 +0800
committer Zhang San <personal@example.com> 1793000000 +0800
```

这些信息有以下作用：

1. 让提交历史能够追溯变更来源。
2. 便于 `git log`、`git blame` 和代码审查识别贡献者。
3. 让 GitHub、GitLab 等平台有机会将提交关联到对应账号。
4. 避免个人项目与公司项目混用提交邮箱。
5. 支持项目审计、问题定位和贡献记录。

需要注意：Git 不验证 `user.name` 和 `user.email` 是否真实，也不将它们用作推送认证凭据。

#### Author 与 Committer 的区别

| 字段        | 含义               |
| --------- | ---------------- |
| Author    | 原始变更的作者          |
| Committer | 创建当前 Commit 对象的人 |

一般提交中两者相同，但应用补丁、Cherry-pick 或部分 Rebase 操作可能保留原 Author，同时产生新的 Committer 信息。

查看：

```bash
git log -1 --format=fuller
git var GIT_AUTHOR_IDENT
git var GIT_COMMITTER_IDENT
```

#### 不同项目使用不同身份

个人项目使用全局配置，公司项目覆盖本地配置：

```bash
cd company-project

git config --local user.name "Zhang San"
git config --local user.email "zhangsan@company.example"
```

配置优先级通常是：

```text
系统配置 < 全局配置 < 仓库本地配置 < 命令行配置
```

环境变量及特定命令参数还可能覆盖最终使用的身份。

可以防止 Git 在身份缺失时自动猜测：

```bash
git config --global user.useConfigOnly true
```

该选项要求显式提供身份信息，但不验证身份真实性。

#### 使用 includeIf 自动切换身份

对于多个公司项目，可以通过路径匹配加载专用配置。

`~/.gitconfig`：

```ini
[user]
    name = Zhang San
    email = personal@example.com
    useConfigOnly = true

[includeIf "gitdir:~/Developer/company/"]
    path = ~/.gitconfig-company
```

`~/.gitconfig-company`：

```ini
[user]
    name = Zhang San
    email = zhangsan@company.example
```

`gitdir` 的路径匹配与 Git 目录位置有关。对于 Worktree 或特殊仓库布局，应验证实际生效结果。

### 1.6 提交身份与远程认证不是一回事

| 机制             | 用途                   |
| -------------- | -------------------- |
| `user.name`    | 提交元数据中的名称            |
| `user.email`   | 提交元数据中的邮箱            |
| SSH Key        | 远程仓库访问认证             |
| HTTPS Token    | 远程仓库访问认证             |
| Commit Signing | 对提交内容及身份相关元数据进行密码学签名 |

即使提交邮箱与平台登录邮箱不同，只要远程认证凭据具备权限，通常仍可推送。

平台是否将提交归属到某个账号，是另一套关联规则。

### 1.7 修改错误的提交身份

先修正配置：

```bash
git config --local user.name "Zhang San"
git config --local user.email "zhangsan@company.example"
```

对于尚未共享的最近一次提交：

```bash
git commit --amend --reset-author --no-edit
```

这会重新创建提交，更新作者身份与作者时间，并改变 Commit ID。它仅适合确实需要将当前身份作为原始作者的情况。

如果只是修正邮箱而需要保留原作者时间，应使用更精确的 Author 环境变量或提交参数处理。

对于已共享的提交，不应为了修改显示名称而随意重写历史。

### 1.8 推荐的基础配置

```bash
git config --global init.defaultBranch main
git config --global core.editor "vim"
git config --global fetch.prune true
git config --global rerere.enabled true
git config --global pull.ff only
```

说明：

- `init.defaultBranch`：新仓库默认分支名。
- `core.editor`：Git 打开提交编辑器时使用的程序。
- `fetch.prune`：获取远程更新时清理已不存在的远程跟踪引用。
- `rerere.enabled`：记录冲突解决方式，在重复冲突时尝试复用。
- `pull.ff only`：默认仅允许快进 Pull，避免意外创建合并提交或自动变基。

`rerere` 复用的结果仍应审查。

参考：

[git-config](https://git-scm.com/docs/git-config) · [Pro Git：初次配置](https://git-scm.com/book/zh/v2/起步-初次运行-Git-前的配置)

## 第 2 章 工作区、暂存区与本地仓库

### 2.1 文件的基本状态

Git 管理的文件可能处于以下状态：

| 状态         | 说明          |
| ---------- | ----------- |
| Untracked  | 未被 Git 跟踪   |
| Unmodified | 已跟踪且未修改     |
| Modified   | 已跟踪且工作区发生变化 |
| Staged     | 变更已经进入暂存区   |

查看状态：

```bash
git status
git status --short
```

短格式常见示例：

```text
 M src/UserService.java
M  src/UserController.java
?? docs/notes.md
```

短格式中的两列分别表示暂存区状态和工作区状态。不能仅根据一个 `M` 判断文件是否已经暂存。

### 2.2 Git Add 的作用

`git add` 不等于创建提交，而是将选定内容写入暂存区。

```bash
git add src/UserService.java
```

暂存整个目录：

```bash
git add src/
```

交互式暂存：

```bash
git add -p
```

`-p` 可以按变更块选择内容，适合一个文件中存在多个逻辑修改点的情况。

#### 推荐的提交前检查

```bash
git status
git diff
git add -p
git diff --cached
git commit
```

不建议不经检查就把所有文件直接提交，特别是存在临时配置、生成文件和敏感数据时。

### 2.3 Git Diff 的不同形式

```bash
# 工作区与暂存区
git diff

# 暂存区与 HEAD
git diff --cached

# 工作区相对于 HEAD 的整体变化
git diff HEAD

# 两个提交之间
git diff HEAD~2 HEAD
```

查看变更统计：

```bash
git diff --stat
git diff --cached --check
```

`--check` 可检查尾随空白等问题。

### 2.4 Git Restore

恢复工作区文件：

```bash
git restore src/UserService.java
```

该命令会丢弃指定文件中未暂存的修改，应在确认不需要这些修改后使用。

取消暂存：

```bash
git restore --staged src/UserService.java
```

同时恢复暂存区与工作区到 HEAD：

```bash
git restore --source=HEAD --staged --worktree src/UserService.java
```

最后一种操作可能丢弃已暂存和未暂存的修改，风险较高。

### 2.5 Git Stash

Stash 用于临时保存未提交的工作状态。

```bash
git stash push -u -m "wip: user search filters"
```

其中：

- `push`：创建 Stash。
- `-u`：包含未跟踪文件，但不包含被忽略的文件。
- `-m`：设置描述。

查看：

```bash
git stash list
git stash show -p 'stash@{0}'
```

恢复：

```bash
git stash apply 'stash@{0}'
```

恢复并在成功应用后移除对应 Stash：

```bash
git stash pop 'stash@{0}'
```

`apply` 不会自动删除 Stash，更适合需要保留备份的场景。

从 Stash 创建分支：

```bash
git stash branch recover-user-search 'stash@{0}'
```

在 zsh 等 Shell 中，给带有 `@{}` 的引用加引号可以避免 Shell 解析带来的问题。

### 2.6 Git Stash 与 IntelliJ IDEA Shelve

| 对比    | Git Stash     | IDEA Shelve      |
| ----- | ------------- | ---------------- |
| 所属机制  | Git 原生机制      | JetBrains IDE 功能 |
| 命令行访问 | 支持            | 不属于 Git 原生命令     |
| 适用范围  | Git 仓库工作状态    | IDE 中的变更管理       |
| 跨工具使用 | 较方便           | 主要依赖 IDE         |
| 典型用途  | 临时切换分支、保存 WIP | IDE 内暂存局部修改      |

两者都不是正式提交，也不应替代长期保存或备份。

参考：[git-stash](https://git-scm.com/docs/git-stash) · [IDEA Shelve 文档](https://www.jetbrains.com/help/idea/shelving-and-unshelving-changes.html)

## 第 3 章 Commit、HEAD 与提交历史

### 3.1 Commit 是什么

Commit 表示一次版本快照及其历史关系。

一个普通 Commit 对象主要包含：

```text
tree <tree-object-id>
parent <parent-commit-id>
author <name> <email> <timestamp>
committer <name> <email> <timestamp>

<commit message>
```

根提交没有 Parent，普通提交通常有一个 Parent，合并提交可以有多个 Parent。

Commit ID 由对象内容计算而来。因此修改提交消息、作者、时间或父提交，都可能改变 Commit ID。

### 3.2 创建提交

```bash
git add -p
git diff --cached
git commit -m "feat(user): add profile editing"
```

查看提交：

```bash
git show HEAD
git log --oneline --graph --decorate -10
```

查看更完整的作者和提交者信息：

```bash
git log -1 --format=fuller
```

### 3.3 什么是 Parent Commit

假设：

```text
A --- B --- C --- D
                  ↑
                 main
```

D 的 Parent 是 C，C 的 Parent 是 B。

Parent 表示 Git 提交图中的直接祖先关系，不是单纯按照时间排序得到的上一条提交。

在 Merge Commit 中：

```text
A --- B ------- M
       \       /
        C --- D
```

M 有两个 Parent：

- 第一个 Parent：合并前当前分支的提交 B。
- 第二个 Parent：被合并分支的提交 D。

这对 `HEAD^1`、`HEAD^2` 及 `git revert -m` 非常重要。

### 3.4 HEAD 是什么

HEAD 是 Git 用来表示当前检出位置的特殊引用。

通常：

```text
HEAD -> refs/heads/main -> Commit D
```

此时 HEAD 指向分支引用，分支引用再指向 Commit。

查看：

```bash
git symbolic-ref HEAD
git rev-parse HEAD
```

### 3.5 Detached HEAD

当直接检出某个 Commit 而不是分支时：

```bash
git switch --detach <commit-id>
```

HEAD 会直接指向 Commit，进入 Detached HEAD 状态。

它适用于：

- 查看历史版本。
- 临时验证某个提交。
- 执行历史问题定位。
- 测试发布版本。
- 在 CI 中构建固定提交。

如果在 Detached HEAD 中创建了需要保留的提交，应及时创建分支：

```bash
git switch -c experiment/history-fix
```

否则这些提交可能在后续引用移动后变得难以访问，最终被垃圾回收。

### 3.6 Git 的特殊引用

| 引用                 | 作用                       |
| ------------------ | ------------------------ |
| `HEAD`             | 当前检出位置                   |
| `ORIG_HEAD`        | 某些危险历史操作前的原位置            |
| `FETCH_HEAD`       | 最近一次 Fetch 获取的引用信息       |
| `MERGE_HEAD`       | 正在合并的另一侧提交               |
| `CHERRY_PICK_HEAD` | 正在 Cherry-pick 的提交       |
| `REBASE_HEAD`      | Rebase 当前正在应用的提交，视操作模式而定 |

这些引用不一定始终存在，也不应把 `ORIG_HEAD` 当作永久恢复点。

### 3.7 空提交：`--allow-empty`

默认情况下，如果暂存区相对于 HEAD 没有变化，Git 不会创建普通的新提交。

显式创建空提交：

```bash
git commit --allow-empty -m "ci: trigger deployment pipeline"
```

结果：

```text
A --- B --- C --- D
                  ↑
                HEAD
```

D 是一个新的 Commit，但与 C 的文件快照相同。

#### 空提交的使用场景

- 显式触发基于提交事件的自动化流程。
- 构造 Git 历史测试数据。
- 记录具有明确意义但不改变文件的操作节点。
- 测试 Commit Hooks。

如果仅仅需要标记一个发布版本，应优先考虑 Tag。

#### `--allow-empty` 与 `--allow-empty-message`

```bash
git commit --allow-empty -m "ci: trigger validation"
```

允许没有文件变化。

```bash
git commit --allow-empty-message -m ""
```

允许提交消息为空。

两者控制的是不同内容，不应混淆。

#### 如何判断提交是否为空

对于普通非根提交：

```bash
git diff --quiet HEAD^ HEAD
echo $?
```

返回 `0` 表示两次快照没有差异，返回 `1` 表示存在差异。其他返回值可能表示错误。

或者查看：

```bash
git diff-tree --no-commit-id --name-only -r HEAD^ HEAD
```

无文件输出通常意味着两次快照一致。

### 3.8 修改最近一次提交

修改消息：

```bash
git commit --amend
```

修改内容但保留消息：

```bash
git add src/UserService.java
git commit --amend --no-edit
```

`--amend` 会创建新的 Commit，而不是原地修改已有对象。

最佳实践：仅对尚未共享的提交进行常规 Amend。

参考：[git-commit](https://git-scm.com/docs/git-commit) · [git-show](https://git-scm.com/docs/git-show)

## 第 4 章 Git Revision 语法

Git Revision 用于精确指定 Commit、引用以及提交集合。

### 4.1 `HEAD^` 与 `HEAD~`

假设：

```text
A --- B --- C --- D
                  ↑
                 HEAD
```

| 表达式      | 含义               |
| -------- | ---------------- |
| `HEAD`   | 当前提交 D           |
| `HEAD^`  | 第一个父提交 C         |
| `HEAD~1` | 第一个父提交 C         |
| `HEAD~2` | 沿第一父提交链回退两次，得到 B |
| `HEAD~3` | 得到 A             |

对于普通线性历史：

```text
HEAD^  = HEAD~1
HEAD^^ = HEAD~2
```

但在合并提交中，`^` 还可以选择第几个父提交。

### 4.2 合并提交中的 `^1` 与 `^2`

```text
A --- B ------- M
       \       /
        C --- D
```

如果 HEAD 是 M：

```bash
git show 'HEAD^1'
git show 'HEAD^2'
```

`HEAD^1` 是 B，`HEAD^2` 是 D。

而：

```bash
git show 'HEAD~2'
```

会沿第一父提交链继续向前查找，不会自动选择第二父提交。

### 4.3 `HEAD@{n}` 与 Reflog

```bash
git reflog
git show 'HEAD@{1}'
```

`HEAD@{1}` 表示 HEAD Reflog 中上一个记录位置，不一定是提交图上的父提交。

因此：

```text
HEAD^      通过提交图寻找父提交
HEAD@{1}   通过引用移动历史寻找旧位置
```

两者完全不同。

### 4.4 上游分支 `@{u}`

```bash
git rev-parse '@{u}'
git log --oneline 'HEAD..@{u}'
```

`@{u}` 表示当前分支配置的上游分支，通常是某个远程跟踪分支。

查看：

```bash
git branch -vv
```

### 4.5 `A..B` 与 `A...B`

这是 Git 中最容易混淆的语法之一。

#### 在 `git log` 中

```bash
git log A..B
```

表示可从 B 到达、但不可从 A 到达的提交。

```bash
git log A...B
```

表示两侧提交集合的对称差集，即只属于其中一侧的提交。

#### 在 `git diff` 中

```bash
git diff A B
git diff A..B
```

比较 A 与 B 两个端点的快照。

```bash
git diff A...B
```

通常比较 A 与 B 的 Merge Base 快照和 B 的快照。

因此，`git log A...B` 与 `git diff A...B` 并不是相同含义。

### 4.6 其他 Revision 表达式

| 表达式                | 含义                   |
| ------------------ | -------------------- |
| `HEAD^!`           | 仅选择 HEAD 这一提交        |
| `HEAD^@`           | 展开 HEAD 的所有父提交       |
| `HEAD^-`           | 合并提交相对于第一父提交的提交范围简写  |
| `HEAD^{commit}`    | 将对象解析为 Commit        |
| `HEAD^{tree}`      | 将对象解析为 Tree          |
| `:/keyword`        | 搜索提交消息匹配的可达提交        |
| `main@{yesterday}` | 按 Reflog 时间表达式查找引用历史 |

其中 `^!`、`^@` 等更常用于接受提交集合的命令，而不是简单文件差异比较。

参考：[gitrevisions 官方语法](https://git-scm.com/docs/gitrevisions)

## 第 5 章 分支管理与 Merge

### 5.1 分支的本质

Git 分支本质上是一个可移动的引用，指向某个 Commit。

```text
A --- B --- C
            ↑
           main
```

创建新分支：

```bash
git switch -c feature/login
```

随着新提交产生，当前分支引用向前移动。

### 5.2 常用分支命令

```bash
git branch
git branch -a
git branch -vv

git switch main
git switch -c feature/login

git branch -d feature/login
```

`git branch -d` 在分支尚未被适当合并时会拒绝删除；`-D` 强制删除分支引用，应谨慎使用。

### 5.3 Merge 的两种主要结果

#### Fast-forward Merge

当目标分支没有产生分叉时：

```text
main:     A --- B
                 \
feature:          C --- D
```

执行：

```bash
git switch main
git merge --ff-only feature/login
```

结果：

```text
A --- B --- C --- D
                  ↑
                 main
```

不产生额外 Merge Commit。

#### Three-way Merge

如果两个分支各自都有新提交：

```text
A --- B --- C
       \
        D --- E
```

执行：

```bash
git switch main
git merge --no-ff feature/login
```

可能产生：

```text
A --- B --- C ------- M
       \             /
        D --------- E
```

M 是 Merge Commit，通常有两个父提交。

### 5.4 Merge 冲突

例如两个分支都修改了同一段代码。

Git 可能在文件中写入：

```text
<<<<<<< HEAD
return currentUser;
=======
return authenticatedUser;
>>>>>>> feature/login
```

这些标记表示冲突双方的内容，不是最终应保留的代码。

处理流程：

```bash
git status
git diff --name-only --diff-filter=U
```

人工整合代码并运行必要验证：

```bash
git add src/auth/LoginService.java
git merge --continue
```

取消合并：

```bash
git merge --abort
```

退出合并状态但保留当前文件状态：

```bash
git merge --quit
```

#### Merge 的常用状态参数

| 参数            | 作用            |
| ------------- | ------------- |
| `--continue`  | 完成冲突解决后的合并    |
| `--abort`     | 取消合并并尝试恢复     |
| `--quit`      | 退出合并状态，保留当前文件 |
| `--no-commit` | 在创建合并提交前暂停    |
| `--no-ff`     | 禁止快进合并        |

如果希望检查合并结果后再提交：

```bash
git merge --no-ff --no-commit feature/login
git diff --cached
git commit
```

`--no-commit` 单独使用不能保证阻止快进，因此这里同时使用 `--no-ff`。

参考：[git-merge](https://git-scm.com/docs/git-merge)

## 第 6 章 Rebase 与交互式历史整理

### 6.1 Rebase 是什么

Rebase 的作用是将一系列提交重新应用到新的基础提交上。

假设：

```text
A --- B --- C          main
       \
        D --- E        feature
```

执行：

```bash
git switch feature
git rebase main
```

结果：

```text
A --- B --- C          main
             \
              D' --- E' feature
```

D'、E' 是重新创建的提交，通常具有新的 Commit ID。

### 6.2 Rebase 与 Merge 的区别

| 对比     | Merge     | Rebase      |
| ------ | --------- | ----------- |
| 历史结构   | 保留分叉及合并关系 | 可形成线性历史     |
| 原提交 ID | 通常保留      | 被重放的提交通常改变  |
| 合并提交   | 可能产生      | 默认不保留普通分叉结构 |
| 适用场景   | 集成共享历史    | 整理个人功能分支历史  |
| 主要风险   | 合并冲突      | 改写已共享提交历史   |

常见原则：

共享历史优先保留，尚未共享的个人分支可以使用 Rebase 整理。

### 6.3 Rebase 冲突处理

```bash
git switch feature/login
git fetch origin
git rebase origin/main
```

发生冲突后：

```bash
git status
```

解决冲突并暂存：

```bash
git add src/auth/LoginService.java
git rebase --continue
```

如果需要取消：

```bash
git rebase --abort
```

如果当前提交已经不需要：

```bash
git rebase --skip
```

`--skip` 会跳过当前提交，使用前必须确认其变更不再需要。

### 6.4 交互式 Rebase

```bash
git rebase -i HEAD~4
```

Git 打开任务列表：

```text
pick a111111 feat(auth): add login endpoint
pick b222222 fix(auth): validate token expiry
pick c333333 test(auth): add login tests
pick d444444 docs(auth): update documentation
```

常用指令：

| 指令       | 含义                |
| -------- | ----------------- |
| `pick`   | 保留提交              |
| `reword` | 修改提交消息            |
| `edit`   | 暂停并编辑提交           |
| `squash` | 合并到前一个提交，并整理消息    |
| `fixup`  | 合并到前一个提交，通常丢弃当前消息 |
| `drop`   | 删除该提交             |
| `exec`   | 执行指定 Shell 命令     |
| `break`  | 在此处暂停             |

#### 修改历史提交消息

```text
pick a111111 feat(auth): add login endpoint
reword b222222 fix(auth): validate token expiry
pick c333333 test(auth): add login tests
pick d444444 docs(auth): update documentation
```

#### 合并多个提交

```text
pick a111111 feat(auth): add login endpoint
fixup b222222 fix(auth): correct login validation
fixup c333333 test(auth): adjust login tests
pick d444444 docs(auth): update documentation
```

这样可以把围绕同一个功能的补充修改整理到一个提交中。

### 6.5 `edit` 暂停后的操作

当 Rebase 因 `edit` 暂停时：

```bash
# 修改代码
git add src/auth/LoginService.java

# 更新当前提交
git commit --amend --no-edit

# 继续 Rebase
git rebase --continue
```

如果只是修改提交消息：

```bash
git commit --amend
git rebase --continue
```

### 6.6 Autosquash

创建针对指定提交的 Fixup Commit：

```bash
git commit --fixup=<commit-id>
```

然后：

```bash
git rebase -i --autosquash HEAD~4
```

Git 会尝试自动调整 Fixup 提交的位置与操作指令。

也可以设置：

```bash
git config --global rebase.autoSquash true
```

### 6.7 Rebase 中的空提交

必须区分：

1. 原本就是空提交：创建时就没有文件快照变化。
2. Rebase 后变成空提交：原来有变化，但目标分支已经包含等价变化。

控制第二种情况：

```bash
git rebase --empty=drop main
git rebase --empty=keep main
git rebase --empty=stop main
```

| 参数             | 含义          |
| -------------- | ----------- |
| `--empty=drop` | 丢弃重放后变为空的提交 |
| `--empty=keep` | 保留这些空提交     |
| `--empty=stop` | 暂停等待人工判断    |

原本就是空的提交通常默认保留，可以使用 `--no-keep-empty` 控制。

Rebase 还可能预先跳过已经被识别为上游等价补丁的提交，因此 `--empty` 并不代表所有重复提交都会进入空提交处理流程。

### 6.8 保留合并结构的 Rebase

```bash
git rebase --rebase-merges main
```

该选项尝试重建原有分支历史中的合并结构，适合确实需要保留分叉拓扑的复杂场景。

它不是普通功能分支 Rebase 的默认推荐方式。

参考：[git-rebase](https://git-scm.com/docs/git-rebase)

## 第 7 章 Cherry-pick、Reset 与 Revert

这三个命令都可以改变当前分支的内容或历史，但作用完全不同：

- `cherry-pick`：将指定提交的变更应用到当前分支，并创建新提交。
- `reset`：移动当前分支引用，并按选项调整暂存区和工作区。
- `revert`：创建一个新的反向提交，撤销指定提交引入的变更。

### 7.1 Git Cherry-pick

假设：

```text
main:        A --- B --- C --- D
                   \
release/1.2:        E --- F
```

D 是一个已经修复并验证的 Bug，现在需要将该修复移植到 `release/1.2`，但不希望合并 `main` 上的全部变更。

```bash
git switch release/1.2
git cherry-pick -x <commit-D>
```

结果：

```text
main:        A --- B --- C --- D
                   \
release/1.2:        E --- F --- D'
```

D' 通常拥有新的 Commit ID。

`-x` 会在新提交消息中记录原始提交的来源，适合维护分支之间的补丁移植。

#### 一次移植多个提交

```bash
git cherry-pick -x <commit-A> <commit-B> <commit-C>
```

按给定顺序应用提交。提交之间有依赖关系时，应按依赖顺序处理。

#### Cherry-pick 冲突处理

```bash
git status
```

解决冲突后：

```bash
git add src/order/OrderService.java
git cherry-pick --continue
```

其他操作：

```bash
git cherry-pick --abort
git cherry-pick --quit
git cherry-pick --skip
```

其中：

- `--abort`：取消整个正在执行的 Cherry-pick 序列，并尝试恢复原状态。
- `--quit`：退出操作状态，但保留当前中间结果。
- `--skip`：跳过当前提交，继续后续提交。

### 7.2 Cherry-pick 与空提交

这里有两个容易混淆的参数。

#### `--allow-empty`

```bash
git cherry-pick --allow-empty <commit-id>
```

允许保留原本就是空提交的 Commit。

#### `--empty=keep`

```bash
git cherry-pick --empty=keep <commit-id>
```

允许保留因为变更已经存在、移植后变成空结果的提交。

| 情况            | `--allow-empty` | `--empty=keep` |
| ------------- | --------------- | -------------- |
| 原提交本身为空       | 允许保留            | 允许保留           |
| 原提交有变更，但移植后为空 | 不足以保留           | 允许保留           |

常见的 Cherry-pick 空提交处理选项：

```bash
git cherry-pick --empty=drop <commit-id>
git cherry-pick --empty=keep <commit-id>
git cherry-pick --empty=stop <commit-id>
```

其中 `stop` 让 Git 在提交变空时暂停，供开发者决定下一步操作。

这些参数在不同 Git 版本中的支持情况可能存在差异，应以当前安装版本的 `git cherry-pick -h` 为准。

### 7.3 Git Reset

`reset` 的核心是移动当前分支指向的 Commit，并根据模式决定是否重置暂存区和工作区。

假设：

```text
A --- B --- C --- D
                  ↑
                 HEAD
```

执行：

```bash
git reset --soft HEAD~1
```

当前分支回到 C，D 的变更仍然保留在暂存区。

#### 三种常用模式

| 模式        | 移动 HEAD | 重置暂存区 | 重置工作区 |
| --------- | ------- | ----- | ----- |
| `--soft`  | 是       | 否     | 否     |
| `--mixed` | 是       | 是     | 否     |
| `--hard`  | 是       | 是     | 是     |

#### Soft Reset

```bash
git reset --soft HEAD~1
```

适用于撤回最近一次本地提交，同时保留已暂存的修改。

#### Mixed Reset

```bash
git reset --mixed HEAD~1
```

这是 `git reset` 在提交模式下的默认行为。

它将分支移回指定提交，并把暂存区重置到目标提交，但通常保留工作区文件修改。

#### Hard Reset

```bash
git reset --hard HEAD~1
```

会重置分支、暂存区及工作区中受影响的文件。

该操作可能丢弃尚未提交的变更，不应作为通用的冲突恢复命令。

#### Reset 与 Restore 的区别

当目的只是取消某个文件的暂存时，优先使用：

```bash
git restore --staged src/UserService.java
```

而不是通过移动分支历史来完成。

### 7.4 Git Revert

对于已经共享的提交，通常更适合通过 Revert 撤销变更。

```bash
git revert <commit-id>
```

例如：

```text
A --- B --- C --- D
```

撤销 C 后：

```text
A --- B --- C --- D --- R
```

R 是新提交，记录对 C 所引入变更的反向修改。

C 仍然存在于历史中。

#### Revert 冲突处理

```bash
git status
```

解决冲突：

```bash
git add src/order/OrderService.java
git revert --continue
```

取消：

```bash
git revert --abort
```

退出但保留状态：

```bash
git revert --quit
```

跳过当前撤销步骤：

```bash
git revert --skip
```

#### Revert Merge Commit

对于有多个父提交的 Merge Commit，需要指定主线父提交：

```bash
git revert -m 1 <merge-commit-id>
```

`-m 1` 表示以第一个父提交作为主线。

该操作不是简单地删除合并提交，而是创建一个撤销合并引入变更的新提交。它还会影响后续再次合并同一历史时的结果，执行前应确认分支拓扑和业务意图。

### 7.5 三种命令如何选择

| 需求           | 推荐命令               |
| ------------ | ------------------ |
| 将一个修复移植到维护分支 | `cherry-pick`      |
| 撤回尚未共享的本地提交  | `reset`            |
| 撤销已经共享的错误提交  | `revert`           |
| 保留原历史并记录撤销动作 | `revert`           |
| 将几个本地提交重新整理  | `rebase -i`        |
| 仅取消文件暂存      | `restore --staged` |

官方参考：

[git-cherry-pick](https://git-scm.com/docs/git-cherry-pick) · [git-reset](https://git-scm.com/docs/git-reset) · [git-revert](https://git-scm.com/docs/git-revert)

## 第 8 章 远程仓库、Fetch、Pull 与 Push

### 8.1 本地分支与远程跟踪分支

Git 中需要区分：

- 本地分支：例如 `main`、`feature/login`。
- 远程跟踪分支：例如 `origin/main`。
- 远程仓库：例如 `origin`，代表一个远程地址及其配置。

查看远程仓库：

```bash
git remote -v
```

添加远程仓库：

```bash
git remote add origin git@github.com:organization/example-project.git
```

修改地址：

```bash
git remote set-url origin git@github.com:organization/new-project.git
```

### 8.2 Git Fetch

```bash
git fetch origin
```

Fetch 会从远程获取相关对象，并更新对应的远程跟踪引用，但通常不会自动把远程变更整合到当前工作分支。

查看远程新增提交：

```bash
git log --oneline HEAD..origin/main
```

查看本地尚未推送的提交：

```bash
git log --oneline origin/main..HEAD
```

### 8.3 Git Pull 的本质

在常见情况下：

```bash
git pull ≈ git fetch + git merge/rebase
```

`git pull` 首先获取远程更新，然后根据配置或命令行选项进行整合。

常用策略：

| 命令                     | 整合方式   |
| ---------------------- | ------ |
| `git pull --no-rebase` | Merge  |
| `git pull --rebase`    | Rebase |
| `git pull --ff-only`   | 仅允许快进  |

### 8.4 Pull 使用 Merge

```bash
git pull --no-rebase
```

当本地和远程发生分叉时，可能产生 Merge Commit。

如果发生冲突：

```bash
git status
```

解决冲突后：

```bash
git add src/UserService.java
git merge --continue
```

取消：

```bash
git merge --abort
```

### 8.5 Pull 使用 Rebase

```bash
git pull --rebase
```

Git 获取远程更新后，将当前分支的本地提交重新应用到新的上游基础上。

如果发生冲突：

```bash
git status
```

解决冲突后：

```bash
git add src/UserService.java
git rebase --continue
```

取消：

```bash
git rebase --abort
```

重要：`git pull` 本身没有统一的 `--continue` 和 `--abort`。 必须根据实际处于 Merge 还是 Rebase 状态，使用对应命令。

### 8.6 Pull 使用 Fast-forward Only

```bash
git pull --ff-only
```

如果当前分支可以直接快进，Git 更新分支引用。

如果双方已经分叉，命令会拒绝整合，而不是自动选择 Merge 或 Rebase。

适合希望明确控制历史整合方式的团队。

设置默认行为：

```bash
git config --global pull.ff only
```

也可以使用：

```bash
git config --global pull.rebase false
```

默认采用 Merge。

或者：

```bash
git config --global pull.rebase true
```

默认采用 Rebase。

这些配置会影响 `git pull` 的整合策略，命令行选项可用于单次覆盖。建议团队统一约定，避免不同开发者产生意外的历史结构。

### 8.7 Git Push

首次推送功能分支：

```bash
git push -u origin feature/login
```

`-u` 设置上游跟踪关系，后续可以直接使用：

```bash
git push
```

查看分支跟踪状态：

```bash
git branch -vv
```

### 8.8 为什么要谨慎使用 Force Push

Rebase、Amend、Reset 等操作可能改写本地提交历史。

如果原历史已经推送，普通 Push 可能因非快进而被拒绝。

在明确允许改写目标分支、确认没有覆盖他人提交的情况下，可使用：

```bash
git push --force-with-lease origin feature/login
```

`--force-with-lease` 相比 `--force` 提供额外的远程引用状态检查，但并不能替代团队协作约定。尤其在有后台自动 Fetch 的环境中，默认 Lease 检查也可能不符合预期。

对于受保护的共享主分支，不应通过强制推送解决日常冲突。

### 8.9 远程同步的推荐流程

个人功能分支需要同步主分支：

```bash
git switch feature/login
git status

git fetch origin
git rebase origin/main
```

解决可能的冲突并测试后：

```bash
git push
```

如果功能分支已经共享且团队不允许改写历史，应采用 Merge 或团队约定的集成方式，而不是直接 Rebase 后强制推送。

官方参考：

[git-fetch](https://git-scm.com/docs/git-fetch) · [git-pull](https://git-scm.com/docs/git-pull) · [git-push](https://git-scm.com/docs/git-push)

## 第 9 章 Commit Message 与团队协作规范

### 9.1 为什么需要统一提交规范

提交消息不仅用于说明修改内容，还可以被以下工具和平台使用：

- 代码审查与历史追踪。
- Issue 与 Pull Request 关联。
- 自动生成 Changelog。
- 语义化版本发布。
- Commitlint 提交检查。
- CI/CD 流水线。
- 代码变更统计和问题定位。

Git 本身只保存提交消息，并不要求使用某种特定格式。

### 9.2 Conventional Commits

推荐格式：

```text
<type>(<scope>): <subject>

<body>

<footer>
```

例如：

```text
feat(auth): add refresh token rotation

Implement refresh token rotation and reject reused tokens.
Add regression tests for concurrent refresh requests.

Refs: #123
```

#### 常用 Type

| Type       | 含义           |
| ---------- | ------------ |
| `feat`     | 新增功能         |
| `fix`      | 修复缺陷         |
| `docs`     | 文档修改         |
| `refactor` | 不改变外部行为的代码重构 |
| `perf`     | 性能优化         |
| `test`     | 测试新增或调整      |
| `build`    | 构建系统或依赖变更    |
| `ci`       | CI 配置变更      |
| `chore`    | 常规维护工作       |
| `style`    | 不影响代码语义的格式调整 |
| `revert`   | 撤销变更的提交类型约定  |

其中 `feat`、`fix` 和 `BREAKING CHANGE` 对 Conventional Commits 的语义化版本映射具有明确意义，其他类型通常由团队扩展约定。

### 9.3 一个提交包含多个修改点

一个 Commit 可以包含多个相关修改点。

推荐在正文中逐条说明：

```text
feat(user): improve user management

- Add batch user creation
- Validate username uniqueness
- Optimize pagination queries
- Add unit tests for batch operations

Refs: #456
```

标题概括整体目标，正文描述具体变更，Footer 记录关联信息。

#### 如何判断是否需要拆分提交

适合放在一个提交中的修改：

- 完成同一功能所需的多个文件变更。
- 一次 Bug 修复及其回归测试。
- 一次数据库迁移及相应的应用代码调整。
- 一次接口调整及其配套文档。

建议拆分的修改：

- 两个互不相关的功能。
- 独立的 Bug 修复和无关重构。
- 可以分别发布、撤销或 Cherry-pick 的修改。
- 会使单个提交难以审查的大量无关改动。

提交的基本单位应是一个完整的逻辑变更，而不是一个文件，也不是一次工作时段。

### 9.4 编写多行提交消息

#### 方式一：使用编辑器

```bash
git add -p
git diff --cached
git commit
```

在打开的编辑器中输入标题、正文和 Footer。

#### 方式二：多个 `-m`

```bash
git commit \
  -m "feat(user): improve user management" \
  -m "- Add batch user creation
- Validate username uniqueness
- Optimize pagination queries
- Add unit tests" \
  -m "Refs: #456"
```

每个 `-m` 参数对应一个消息段落，Git 会在段落之间插入空行。

#### 方式三：使用消息文件

`commit-message.txt`：

```text
fix(order): prevent duplicate payments

- Add payment request idempotency validation
- Reject duplicate callbacks
- Add concurrent payment regression tests

Fixes #789
```

执行：

```bash
git commit -F commit-message.txt
```

#### IntelliJ IDEA

IDEA 的 Commit 面板支持多行消息，可直接输入相同结构。

无论使用命令行还是 IDE，提交消息最终都会写入 Git Commit 对象。

### 9.5 Issue 引用：`#123`

在 GitHub 等托管平台中：

```text
fix(auth): handle expired tokens (#123)
```

`#123` 通常会被解析为当前仓库的 Issue 或 Pull Request 引用。

跨仓库引用可以使用平台支持的完整仓库标识，例如 GitHub：

```text
Refs: organization/backend#123
```

`Refs:` 是团队可采用的说明性约定，不是 Git 原生命令。

### 9.6 自动关闭 Issue

GitHub 等平台支持特定关闭关键词，例如：

```text
Fixes #123
Closes #456
Resolves #789
```

完整示例：

```text
fix(auth): prevent refresh token reuse

Reject rotated refresh tokens and invalidate compromised sessions.

Fixes #123
```

在符合平台规则的条件下，提交或 PR 进入默认分支后，关联 Issue 可以自动关闭。

需要区分：

- `Refs: #123`：主要用于引用、关联。
- `Fixes #123`：在支持该机制的平台上可能触发自动关闭。

自动关闭行为由平台实现，并非 Git 原生能力。

### 9.7 GitLab 的 `#` 与 `!`

在 GitLab 中通常使用：

```text
#123    Issue
!456    Merge Request
```

例如：

```text
fix(order): handle payment callback timeout

Refs: #123
See merge request !456
```

平台可能自动建立交叉引用，具体取决于项目和实例配置。

### 9.8 Gitmoji

Gitmoji 使用 Emoji 直观表示提交意图。

| Emoji | 常见含义   | 对应类型示例          |
| ----- | ------ | --------------- |
| ✨     | 新增功能   | `feat`          |
| 🐛    | 修复缺陷   | `fix`           |
| ⚡     | 性能优化   | `perf`          |
| ♻️    | 代码重构   | `refactor`      |
| 📝    | 文档更新   | `docs`          |
| ✅     | 测试更新   | `test`          |
| 🎉    | 项目初始化  | `chore` 或项目约定   |
| 🔒    | 安全相关修改 | `fix`、`chore` 等 |
| 🔧    | 配置调整   | `chore`         |
| 🚀    | 部署相关工作 | `ci`、`chore` 等  |

Gitmoji 与 Conventional Commits 是不同的约定体系。

如果项目已经使用 Commitlint 或自动版本发布工具，建议保留标准 Type 作为标题前缀：

```text
fix(auth): 🐛 prevent token refresh race condition
```

```text
feat(search): ✨ add advanced filtering
```

这样既便于阅读，也较容易兼容基于 Conventional Commits 的解析工具。

不建议在没有团队约定的情况下随意将 Emoji 放到 Type 前面，因为可能导致现有提交检查规则不通过。

### 9.9 Breaking Change

破坏性变更可以在 Type 或 Scope 后添加 `!`：

```text
feat(api)!: change pagination response format
```

也可以通过 Footer 详细说明：

```text
feat(api)!: change pagination response format

Replace page and pageSize fields with cursor-based pagination.

BREAKING CHANGE: API consumers must migrate to cursor and limit.
```

这类提交应明确说明：

- 哪些接口或行为不再兼容。
- 受影响的使用方。
- 必要的迁移步骤。

### 9.10 Commit Message 与语义化版本

按照 Conventional Commits 的常见版本映射：

| 变更              | SemVer 影响 |
| --------------- | --------- |
| `fix`           | PATCH     |
| `feat`          | MINOR     |
| Breaking Change | MAJOR     |

实际发布版本仍由项目的版本策略和自动化工具配置决定。

对于 `0.x.y` 版本，SemVer 对不稳定开发阶段有额外约定，不应机械地认为所有破坏性变更都会直接升级主版本号。

### 9.11 CI 控制标记

例如：

```text
docs: update contribution guide [skip ci]
```

某些 CI 平台会识别 `[skip ci]` 等标记，并跳过部分流水线。

这不是 Git 原生功能，而且不同平台支持的语法、匹配位置和行为可能不同。

不应在涉及重要验证的代码变更中随意跳过 CI。

### 9.12 推荐的完整消息模板

```text
<type>(<scope>): <subject>

- <related change 1>
- <related change 2>
- <related change 3>

Refs: #<issue-number>
```

对于真正修复并完成的 Issue，可按平台规则使用：

```text
Fixes #<issue-number>
```

需要说明破坏性变更时：

```text
BREAKING CHANGE: <migration instructions>
```

### 9.13 团队分支工作流

#### GitHub Flow

典型流程：

```text
main
  │
  ├── feature/login
  │      │
  │      └── Pull Request ── Review ── Merge
  │
  └── main
```

适合持续集成、频繁交付的项目。

#### GitFlow

通常包括：

- `main`：正式发布历史。
- `develop`：开发集成。
- `feature/*`：功能分支。
- `release/*`：发布准备。
- `hotfix/*`：紧急修复。

适合具有明确发布周期、需要维护多个版本的项目，但分支和合并管理成本相对较高。

#### Trunk-based Development

强调围绕主干进行高频、小批量集成。

常结合：

- 短生命周期分支。
- 自动化测试。
- Feature Flag。
- 持续集成。
- 小范围、可快速回滚的变更。

没有一种分支模型适合所有团队，应根据发布节奏、测试能力和维护分支数量选择。

参考：

[Conventional Commits](https://www.conventionalcommits.org/zh-hans/v1.0.0/) · [Gitmoji](https://gitmoji.dev/) · [Semantic Versioning](https://semver.org/lang/zh-CN/) · [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) · [Trunk-based Development](https://trunkbaseddevelopment.com/)

## 第 10 章 Git 操作状态管理与冲突恢复

Git 在执行 Merge、Rebase、Cherry-pick、Revert 等操作时，可能因为冲突或需要人工确认而暂停。

此时应先确认 Git 当前所处的操作状态，再选择继续、取消、退出或跳过。

### 10.1 四种状态控制选项

| 选项           | 作用                    |
| ------------ | --------------------- |
| `--continue` | 继续当前暂停的操作             |
| `--abort`    | 取消操作，并尝试恢复到开始前的状态     |
| `--quit`     | 退出操作状态，但保留当前工作区及暂存区状态 |
| `--skip`     | 跳过当前提交，继续处理后续提交       |

并非所有 Git 命令都支持全部选项。

### 10.2 完整命令对照表

| 操作           | 继续                           | 取消                        | 退出并保留                    | 跳过                       |
| ------------ | ---------------------------- | ------------------------- | ------------------------ | ------------------------ |
| Merge        | `git merge --continue`       | `git merge --abort`       | `git merge --quit`       | 不支持                      |
| Rebase       | `git rebase --continue`      | `git rebase --abort`      | `git rebase --quit`      | `git rebase --skip`      |
| Cherry-pick  | `git cherry-pick --continue` | `git cherry-pick --abort` | `git cherry-pick --quit` | `git cherry-pick --skip` |
| Revert       | `git revert --continue`      | `git revert --abort`      | `git revert --quit`      | `git revert --skip`      |
| Pull（Merge）  | `git merge --continue`       | `git merge --abort`       | `git merge --quit`       | 不支持                      |
| Pull（Rebase） | `git rebase --continue`      | `git rebase --abort`      | `git rebase --quit`      | `git rebase --skip`      |

### 10.3 标准冲突处理流程

典型命令：

```bash
git status
git diff --name-only --diff-filter=U
```

解决文件冲突后：

```bash
git add src/auth/LoginService.java
```

运行必要测试，然后执行当前操作对应的 `--continue`。

例如：

```bash
git rebase --continue
```

如果后续提交再次产生冲突，重复处理，直到操作完成。

### 10.4 如何判断当前正在执行什么操作

优先执行：

```bash
git status
```

Git 通常会提示：

```text
You are currently rebasing branch ...
```

或：

```text
You have unmerged paths.
```

或：

```text
You are currently cherry-picking commit ...
```

也可以检查相关特殊引用：

```bash
git rev-parse -q --verify MERGE_HEAD
git rev-parse -q --verify CHERRY_PICK_HEAD
git rev-parse -q --verify REVERT_HEAD
```

这些命令仅用于辅助诊断，不能替代 `git status`。不同 Git 操作的内部状态文件及引用可能因版本和执行模式而不同。

### 10.5 `--abort` 与 `--quit` 的区别

假设 Rebase 发生冲突，已经人工修改了一部分文件。

执行：

```bash
git rebase --abort
```

Git 会尝试回到 Rebase 开始前的分支和文件状态。

执行：

```bash
git rebase --quit
```

Git 会退出 Rebase 状态，但保留当前中间状态，包括当前 HEAD、工作区和暂存区内容。

因此：

- 想放弃本次 Rebase，优先使用 `--abort`。
- 想保留当前中间结果，才考虑 `--quit`。

`--quit` 不等于“暂停以后还能直接继续”。退出后原有操作序列通常不再保持可继续状态。

### 10.6 `--skip` 的风险

例如：

```bash
git rebase --skip
```

会跳过当前正在重放的提交。

如果该提交包含业务修复，跳过可能导致功能缺失。

使用前可以查看当前补丁：

```bash
git rebase --show-current-patch
```

再确认：

- 当前提交是否已由上游等价变更覆盖。
- 当前提交是否已不再需要。
- 跳过后是否仍能通过测试。
- 是否需要在提交消息或 PR 中说明原因。

### 10.7 Rebase 中的空提交暂停

例如：

```bash
git rebase --empty=stop origin/main
```

当某个提交重放后变为空时，Git 会暂停。

可以根据实际情况选择继续创建空提交、跳过该提交，或者取消整个 Rebase。

如果希望明确保留空提交，应根据当前 Git 版本的提示及操作状态，使用相应的提交选项，而不是未经检查直接执行 `--skip`。

### 10.8 冲突处理的工程规范

建议遵循以下顺序：

1. 确认操作类型。
2. 检查冲突文件。
3. 理解双方变更意图。
4. 人工整合冲突内容。
5. 检查冲突标记是否清除。
6. 运行必要的编译、静态检查和测试。
7. 暂存解决后的文件。
8. 执行对应的 `--continue`。
9. 完成后检查提交历史和工作区状态。

例如：

```bash
git diff --check
git status
git log --oneline --graph --decorate -10
```

不要把 `git reset --hard` 当作通用冲突取消命令。

## 第 11 章 Git 历史恢复与问题定位

### 11.1 Git Reflog

Reflog 记录本地引用的移动历史。

```bash
git reflog
```

例如：

```text
a1b2c3d HEAD@{0}: rebase (finish): returning to refs/heads/feature
e4f5a6b HEAD@{1}: rebase (pick): fix authentication
c7d8e9f HEAD@{2}: rebase (start): checkout main
```

当 Reset、Rebase 或 Amend 后需要寻找旧提交时，Reflog 非常有用。

但 Reflog 主要是本地记录，具有过期及清理机制，不是永久备份。

### 11.2 恢复错误 Reset 前的提交

假设执行了：

```bash
git reset --hard HEAD~2
```

发现需要找回原先的提交。

先查看：

```bash
git reflog
```

找到操作前的 Commit ID 后，建议先创建恢复分支：

```bash
git branch recovery/before-reset <old-commit-id>
```

确认内容：

```bash
git log --oneline recovery/before-reset
git diff HEAD recovery/before-reset
```

这种方式比直接再次 Hard Reset 更容易控制风险。

### 11.3 ORIG_HEAD

某些 Merge、Reset、Rebase 等操作会更新 `ORIG_HEAD`，保存操作前的位置。

查看：

```bash
git show ORIG_HEAD
```

但它可能被后续操作覆盖。

对于需要长期保留的恢复点，应创建分支或 Tag。

### 11.4 Git Bisect

当项目某个功能在历史版本中从正常变为异常，可以使用二分查找定位引入问题的提交。

开始：

```bash
git bisect start
```

标记当前版本异常：

```bash
git bisect bad
```

标记已知正常版本：

```bash
git bisect good <known-good-commit>
```

Git 会选择中间提交供测试。

如果当前提交正常：

```bash
git bisect good
```

如果异常：

```bash
git bisect bad
```

反复执行，直到定位到引入问题的提交。

完成后：

```bash
git bisect reset
```

#### 自动化 Bisect

可以使用测试脚本：

```bash
git bisect run ./scripts/check-regression.sh
```

脚本应使用适合 Bisect 的退出码：

- `0`：测试通过。
- `1` 至 `127`（不含 `125`）：测试失败。
- `125`：无法测试当前提交，应跳过。
- 特定其他退出码可能导致 Bisect 终止。

自动化测试应尽可能稳定、可重复。

### 11.5 Git Fsck

```bash
git fsck --full
```

用于检查 Git 对象数据库的连通性与完整性。

查找不可达对象：

```bash
git fsck --unreachable
```

某些情况下可以帮助发现失去分支引用的 Commit，但并不能保证所有丢失的历史都可恢复。

### 11.6 Git Blame

```bash
git blame src/auth/LoginService.java
```

用于查看文件各行最后一次被修改的提交及作者信息。

查看指定行范围：

```bash
git blame -L 20,60 src/auth/LoginService.java
```

Blame 的作用是追踪变更历史，不应将其简单理解为责任归属工具。定位问题时仍需结合需求背景、上下文和提交历史。

参考：

[git-reflog](https://git-scm.com/docs/git-reflog) · [git-bisect](https://git-scm.com/docs/git-bisect) · [git-fsck](https://git-scm.com/docs/git-fsck)

## 第 12 章 Git 底层原理

### 12.1 Git 的对象模型

Git 主要使用四类对象：

| 对象     | 作用                  |
| ------ | ------------------- |
| Blob   | 存储文件内容              |
| Tree   | 描述目录结构及文件对象引用       |
| Commit | 记录项目快照、父提交、作者及提交消息  |
| Tag    | 注解标签对象，记录标签元数据及目标对象 |

对象通过内容计算得到标识符，并以对象之间的引用构成 Git 的数据结构。

### 12.2 Blob、Tree 与 Commit 的关系

示意图省略了子目录 Tree、父 Commit 等引用关系。

Git 保存的是项目快照，而不是仅存储一条条文件修改指令。

实际存储时，Git 还会通过 Packfile、增量压缩等机制提高空间效率。

### 12.3 Commit DAG

Git 的提交历史是有向无环图（DAG）。

```text
A --- B --- C ------- M
       \             /
        D --- E ----
```

每个 Commit 可以引用一个或多个父提交。

分支只是指向这些 Commit 的引用。

这解释了：

- 为什么创建分支通常很快。
- 为什么 Merge Commit 可以有两个父提交。
- 为什么 Rebase 会创建新的 Commit。
- 为什么删除分支不一定立即删除对象。
- 为什么 Reflog 有时可以恢复已失去分支引用的提交。

### 12.4 查看 Git 对象

查看对象类型：

```bash
git cat-file -t HEAD
```

查看对象内容：

```bash
git cat-file -p HEAD
```

查看当前提交的 Tree：

```bash
git ls-tree HEAD
```

查看 Git 对象数据库统计：

```bash
git count-objects -v
```

这些命令有助于理解 Git 如何组织数据。

### 12.5 Index 的作用

Index 是 Git 用来准备下一次提交的暂存区数据结构。

它不仅记录文件路径，还保存对应的对象信息和必要的元数据。

在冲突状态下，Index 可以记录同一路径的不同阶段版本。

查看：

```bash
git ls-files --stage
```

在三方合并冲突中，常见阶段包括：

| Stage | 含义            |
| ----- | ------------- |
| 1     | Merge Base 版本 |
| 2     | 当前操作一侧的版本     |
| 3     | 另一侧版本         |

在 Rebase 等操作中，不能机械地把 Stage 2 永远理解为“自己的功能分支”，因为操作方向会影响两侧的含义。

### 12.6 Git Garbage Collection

Git 会清理不再需要的对象，并优化对象存储。

查看相关命令：

```bash
git gc --help
```

不建议为了恢复空间而在尚未确认历史安全的情况下执行激进的对象清理操作。

尤其是在刚刚误删分支、错误 Reset 或需要通过 Reflog 恢复历史时，应先完成恢复。

参考：

[Pro Git：Git 对象](https://git-scm.com/book/zh/v2/Git-内部原理-Git-对象) · [git-cat-file](https://git-scm.com/docs/git-cat-file) · [git-gc](https://git-scm.com/docs/git-gc)

## 第 13 章 Git 工程化实践

### 13.1 Git Hooks

Git Hooks 可以在特定 Git 操作发生时执行脚本。

常见 Hooks：

| Hook                 | 用途             |
| -------------------- | -------------- |
| `pre-commit`         | 提交前运行格式检查、静态检查 |
| `prepare-commit-msg` | 准备提交消息         |
| `commit-msg`         | 验证提交消息格式       |
| `pre-push`           | 推送前执行检查        |
| `post-merge`         | 合并完成后的本地操作     |

例如，团队可以通过 `commit-msg` Hook 检查 Conventional Commits 格式。

但本地 Hooks 可以被绕过，不能代替服务端的权限控制和 CI 验证。

### 13.2 Commitlint

Commitlint 可以校验提交消息是否符合团队规范。

例如：

```text
feat(auth): add refresh token rotation
```

可以通过规则检查。

而：

```text
update code
```

可能因缺少 Type、Scope 等约定字段而被拒绝。

实际规则由团队配置决定，不是 Git 内置要求。

### 13.3 Git Worktree

Worktree 允许一个 Git 仓库同时拥有多个工作目录。

例如：

```bash
git worktree add ../project-hotfix -b hotfix/login main
```

这会创建另一个工作目录并检出 `hotfix/login` 分支。

查看：

```bash
git worktree list
```

移除：

```bash
git worktree remove ../project-hotfix
```

适合以下场景：

- 同时维护功能分支和紧急修复分支。
- 避免频繁 Stash 和 Switch。
- 并行测试不同版本。
- 在多个工作目录中执行不同任务。

### 13.4 Git LFS

Git LFS 用于管理较大的二进制文件。

安装后：

```bash
git lfs install
```

跟踪指定文件类型：

```bash
git lfs track "*.psd"
```

提交 `.gitattributes`：

```bash
git add .gitattributes
git commit -m "build: configure Git LFS for design assets"
```

Git LFS 在 Git 中保存指针文件，并通过独立的 LFS 存储机制管理实际内容。

需要确认远程平台的 LFS 支持情况、容量限制和费用。

### 13.5 Git Submodule

Submodule 用于在一个仓库中引用另一个 Git 仓库的特定提交。

添加：

```bash
git submodule add \
  https://github.com/organization/shared-library.git \
  libs/shared-library
```

克隆包含 Submodule 的仓库：

```bash
git clone --recurse-submodules \
  git@github.com:organization/example-project.git
```

已有仓库初始化：

```bash
git submodule update --init --recursive
```

Submodule 会增加依赖更新和协作成本。对于普通 Java、Node.js 项目，优先考虑 Maven、Gradle、npm、pnpm 等包管理机制；只有在需要保留独立仓库及精确提交引用时，再考虑 Submodule。

### 13.6 Commit Signing

Git 支持使用 GPG、SSH 等机制对提交签名。

签名可以帮助验证提交内容未被篡改，以及提交与某个签名密钥之间的关联。

但签名并不自动证明某个人的真实世界身份；仍需要可信的密钥管理和验证流程。

查看提交签名：

```bash
git log --show-signature -1
```

### 13.7 受保护分支

对于团队仓库，建议在 GitHub、GitLab 等平台配置：

- 禁止未经授权的强制推送。
- 要求通过 Pull Request 或 Merge Request 合并。
- 要求必要的代码审查。
- 要求 CI 检查通过。
- 限制直接推送主分支。
- 对重要发布操作建立权限边界。

这些规则应在代码托管平台上实施，而不只是依赖开发者本地 Git 配置。

### 13.8 CI/CD 与 Git 历史

常见流水线触发条件：

- Push 到指定分支。
- 创建或更新 Pull Request。
- 创建 Tag。
- 发布 Release。
- 手动触发工作流。

空提交：

```bash
git commit --allow-empty -m "ci: trigger deployment validation"
```

在基于 Push 事件触发的流水线中，可以用于显式产生一次新的提交事件。

但如果 CI 平台提供手动触发能力，通常更推荐使用平台原生机制，而不是依赖空提交。

### 13.9 大型项目的 Git 规范

对于长期维护的项目，建议明确：

| 领域   | 建议                               |
| ---- | -------------------------------- |
| 分支策略 | 统一主干和功能分支管理方式                    |
| 提交消息 | 采用 Conventional Commits          |
| 提交粒度 | 一个提交对应一个逻辑变更                     |
| 历史整理 | 限制对共享提交进行 Rebase、Amend           |
| 冲突处理 | 使用对应操作的 `--continue` 和 `--abort` |
| 代码审查 | 小批量提交，清晰描述变更目的                   |
| 自动化  | 在 CI 中验证构建、测试和规范                 |
| 发布管理 | 使用 Tag 和明确的版本策略                  |
| 权限   | 保护主分支和发布分支                       |
| 恢复能力 | 了解 Reflog、Bisect 和备份机制           |

参考：

[Git Hooks](https://git-scm.com/docs/githooks) · [Git Worktree](https://git-scm.com/docs/git-worktree) · [Git LFS](https://git-lfs.com/) · [Git Submodule](https://git-scm.com/docs/git-submodule)

## 第 14 章 附录：命令速查与场景索引

### 14.1 常用命令速查

| 需求          | 命令                                     |
| ----------- | -------------------------------------- |
| 初始化仓库       | `git init -b main`                     |
| 克隆仓库        | `git clone <url>`                      |
| 查看状态        | `git status`                           |
| 查看差异        | `git diff`                             |
| 查看暂存差异      | `git diff --cached`                    |
| 交互式暂存       | `git add -p`                           |
| 创建提交        | `git commit`                           |
| 创建空提交       | `git commit --allow-empty -m "..."`    |
| 修改最近提交      | `git commit --amend`                   |
| 查看历史        | `git log --oneline --graph --decorate` |
| 创建分支        | `git switch -c <branch>`               |
| 切换分支        | `git switch <branch>`                  |
| 合并分支        | `git merge <branch>`                   |
| 变基分支        | `git rebase <branch>`                  |
| 交互式变基       | `git rebase -i HEAD~4`                 |
| 移植提交        | `git cherry-pick <commit>`             |
| 撤销提交        | `git revert <commit>`                  |
| 获取远程更新      | `git fetch origin`                     |
| 拉取并变基       | `git pull --rebase`                    |
| 仅快进拉取       | `git pull --ff-only`                   |
| 推送分支        | `git push -u origin <branch>`          |
| 查看 Reflog   | `git reflog`                           |
| 启动二分定位      | `git bisect start`                     |
| 临时保存修改      | `git stash push -u -m "..."`           |
| 查看 Worktree | `git worktree list`                    |

### 14.2 冲突恢复速查

```bash
# Merge
git merge --continue
git merge --abort
git merge --quit

# Rebase
git rebase --continue
git rebase --abort
git rebase --quit
git rebase --skip

# Cherry-pick
git cherry-pick --continue
git cherry-pick --abort
git cherry-pick --quit
git cherry-pick --skip

# Revert
git revert --continue
git revert --abort
git revert --quit
git revert --skip
```

### 14.3 空提交速查

```bash
# 主动创建空提交
git commit --allow-empty -m "ci: trigger validation"

# Cherry-pick 原本就是空的提交
git cherry-pick --allow-empty <commit-id>

# Cherry-pick 后变为空，仍保留
git cherry-pick --empty=keep <commit-id>

# Rebase 后变为空，仍保留
git rebase --empty=keep main

# Rebase 后变为空，暂停处理
git rebase --empty=stop main
```

### 14.4 Git Revision 速查

| 表达式        | 作用                  |
| ---------- | ------------------- |
| `HEAD`     | 当前提交                |
| `HEAD^`    | 第一个父提交              |
| `HEAD^2`   | 第二个父提交              |
| `HEAD~3`   | 沿第一父提交链回退三次         |
| `HEAD@{1}` | HEAD 的上一个 Reflog 位置 |
| `@{u}`     | 当前分支的上游             |
| `A..B`     | B 可达但 A 不可达的提交集合    |
| `A...B`    | 两侧提交集合的对称差          |
| `HEAD^!`   | 仅选择 HEAD            |
| `HEAD^@`   | 展开 HEAD 的所有父提交      |

需要注意：`git diff` 对 `..`、`...` 的解释与 `git log` 不完全相同。

### 14.5 实际开发场景索引

| 场景               | 推荐处理                                     |
| ---------------- | ---------------------------------------- |
| 新电脑配置 Git        | 配置 `user.name`、`user.email`、SSH Key      |
| 个人与公司项目身份隔离      | 仓库级配置或 `includeIf`                       |
| 一个提交包含多个相关修改点    | 标题概括目标，正文使用列表                            |
| 提交关联 Issue       | `Refs: #123`                             |
| 提交完成 Issue       | 根据平台规则使用 `Fixes #123`                    |
| 希望提交标题带 Emoji    | 保留 Conventional Commits Type，Emoji 放在描述中 |
| 提交后发现消息错误        | 尚未共享时使用 `commit --amend`                 |
| 本地分支落后于主分支       | Fetch 后按团队约定 Rebase 或 Merge              |
| Merge 发生冲突       | 解决后 `git merge --continue`               |
| Rebase 发生冲突      | 解决后 `git rebase --continue`              |
| 想放弃 Rebase       | `git rebase --abort`                     |
| 想保留 Rebase 中间结果  | `git rebase --quit`                      |
| 需要跳过 Rebase 当前提交 | 确认变更可丢弃后 `git rebase --skip`             |
| 将修复移植到维护分支       | `git cherry-pick -x`                     |
| 撤销共享提交           | `git revert`                             |
| 撤回本地提交但保留修改      | `git reset --soft` 或 `--mixed`           |
| 误操作后找回旧提交        | `git reflog`，先建立恢复分支                     |
| 查找引入 Bug 的提交     | `git bisect`                             |
| 并行维护多个分支         | `git worktree`                           |
| 标记发布版本           | `git tag`                                |
| 触发基于 Push 的流水线   | 根据平台能力手动触发，必要时使用空提交                      |

### 14.6 官方与权威资料汇总

#### Git 官方文档

- [Git 命令参考总目录](https://git-scm.com/docs)
- [Pro Git 中文版](https://git-scm.com/book/zh/v2)
- [git-config](https://git-scm.com/docs/git-config)
- [git-commit](https://git-scm.com/docs/git-commit)
- [gitrevisions](https://git-scm.com/docs/gitrevisions)
- [git-merge](https://git-scm.com/docs/git-merge)
- [git-rebase](https://git-scm.com/docs/git-rebase)
- [git-cherry-pick](https://git-scm.com/docs/git-cherry-pick)
- [git-revert](https://git-scm.com/docs/git-revert)
- [git-reset](https://git-scm.com/docs/git-reset)
- [git-pull](https://git-scm.com/docs/git-pull)
- [git-reflog](https://git-scm.com/docs/git-reflog)

#### 提交规范与团队协作

- [Conventional Commits 1.0.0](https://www.conventionalcommits.org/zh-hans/v1.0.0/)
- [Gitmoji](https://gitmoji.dev/)
- [Semantic Versioning](https://semver.org/lang/zh-CN/)
- [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow)
- [GitLab Issue 引用](https://docs.gitlab.com/user/project/issues/crosslinking_issues/)
- [Trunk-based Development](https://trunkbaseddevelopment.com/)
- [IntelliJ IDEA Shelve](https://www.jetbrains.com/help/idea/shelving-and-unshelving-changes.html)

## 结语

Git 的学习重点不在于记住尽可能多的命令，而在于理解几条核心原则：

第一，区分工作区、暂存区、提交对象和分支引用。 这是理解 Add、Restore、Reset 和 Commit 的基础。

第二，理解提交图与引用。 HEAD、Parent、Reflog、Merge 和 Rebase 都建立在这些概念之上。

第三，区分创建新历史与改写旧历史。 Merge、Cherry-pick、Revert、Reset 和 Rebase 的选择，取决于是否需要保留共享历史以及变更的实际目的。

第四，提交应当具有明确的逻辑边界。 规范的 Author、Email、Commit Message、Issue 关联和代码审查流程，共同提高项目的可追溯性。

第五，遇到冲突时先判断状态，再选择操作。 `--continue`、`--abort`、`--quit`、`--skip` 分别解决不同问题，不能互相替代。

掌握这些原则后，Git 不再只是代码提交工具，而是一套可以支持长期维护、多人协作、版本发布、问题定位和历史恢复的工程基础设施。
