# Git 操作的最佳实践

## 提交与分支

### 使用原子提交

**原子提交**是一次只包含一个完整、相对独立的逻辑修改的提交。

- 同一功能涉及的代码、测试和文档可以放在一次提交中。
- 一个任务可以拆成多次提交，不要求整个任务只有一次提交。
- 无关的功能、修复和格式调整分开提交。
- 每次提交尽量保持项目可构建、可验证，便于评审、定位和回退。

提交前检查修改范围和暂存内容：

```bash
git status
git diff
git diff --cached
```

`git diff` 查看尚未暂存的修改，`git diff --cached` 查看已经暂存、准备提交的修改。

### 写清提交说明

提交说明应反映修改意图，而不是只重复文件名或命令。

- 标题概括修改内容。
- 需要补充背景时，在正文说明修改原因和实现约束。
- 关联需求或缺陷时，补齐需求或任务编号。

```bash
git commit -m "修复订单金额为负数时的校验"
```

### 使用主题分支完成任务

**主题分支**是为一个功能、修复或实验任务创建的短期分支，不要求它是私有分支。

```bash
git switch -c feature/<任务名>
git add <文件>
git commit -m "<提交说明>"
git push -u origin feature/<任务名>
```

开发完成后，通过代码托管平台发起合并请求：

- GitHub 使用 Pull Request。
- GitLab 使用 Merge Request。

合并请求经过评审和自动检查后合入目标分支。合并完成后删除主题分支，保留提交历史和评审记录。

## 同步远程更新

### 区分 fetch 与 pull

`fetch` 和 `pull` 都能获取远程更新，但对当前分支的处理不同。

| 命令        | 获取远程更新 | 整合到当前分支 | 典型用途                                           |
| ----------- | ------------ | -------------- | -------------------------------------------------- |
| `git fetch` | 是           | 否             | 先检查远程提交和差异，再决定如何整合               |
| `git pull`  | 是           | 是             | 获取远程更新，并按配置通过合并或变基整合到当前分支 |

`fetch` 不会把远程修改合并进当前分支，因此不需要为了执行 `fetch` 而暂存工作区。`pull` 也不是不安全的命令，关键是明确它将采用哪种整合方式。

以 `main` 为例，获取后可以检查远程新增提交和差异：

```bash
git fetch origin
git log --oneline HEAD..origin/main
git diff HEAD..origin/main
```

确认整合方式后，可以直接执行：

```bash
git pull
```

开始新任务和推送本地提交前同步远程更新，可以减少长期分叉。推送因远程新增提交而被拒绝时，先获取并整合远程修改，再推送结果，不使用强制推送绕过正常同步。

### 只在需要时使用 stash

**`git stash`**用于临时保存本地未提交的修改，并恢复工作区到当前提交的状态。

本地修改不妨碍 `pull` 时，不需要先执行 `stash`。当 Git 提示远程更新会覆盖本地修改时，可以按以下流程处理：

```bash
git stash push -m "临时保存当前修改"
git pull
git stash pop
```

`git stash pop` 在恢复成功后删除对应的 stash 条目。恢复发生冲突时，条目会保留，解决冲突后仍需手动删除。

需要保留 stash 条目作为备份时，使用：

```bash
git stash apply
```

确认修改已经恢复后，再执行：

```bash
git stash drop
```

`stash` 只改变修改保存和恢复的方式，不会自动减少代码冲突。

### 处理整合冲突

合并或变基发生冲突时，按当前操作完成相应流程：

1. 使用 `git status` 查看冲突文件和操作状态。
2. 编辑冲突文件，确定最终内容并移除冲突标记。
3. 使用 `git add <冲突文件>` 标记冲突已解决。
4. 合并操作使用 `git commit` 完成提交；变基操作使用 `git rebase --continue` 继续。

`git stash pop` 发生冲突时，解决文件冲突后继续原有开发即可。对应 stash 条目未自动删除时，确认内容完整后执行 `git stash drop`。

## 合并与变基

`merge` 和 `rebase` 都用于整合分支修改，但会形成不同的提交历史。

### 合并保留集成关系

`git merge` 可以把另一条分支的提交历史整合到当前分支。产生分叉时，合并提交会记录两条历史线路的集成关系。

```bash
git merge <分支名>
```

合并提交可以关联主题分支和合并请求，默认的 `Merge ...` 提交说明不属于需要刻意消除的干扰信息。团队需要保留集成节点时，可以直接保留这类提交。

### 变基重放本地提交

`git rebase` 把当前分支上的提交重新应用到新的基线上，形成较线性的历史。重放会生成新的提交，原提交哈希不会继续作为新提交的标识。

它适用于：

- 把尚未共享的主题分支更新到最新基线。
- 在公开提交前整理本地提交历史。
- 团队明确采用线性历史的集成流程。

例如，把主题分支更新到远程 `main` 的最新状态：

```bash
git switch feature/example
git fetch origin
git rebase origin/main
```

**不要变基已经公开且他人可能基于其开发的提交。**改写这类提交会破坏协作者已有的历史关系。

变基并非只用于司令官与副官工作流。普通主题分支同样可以使用，是否采用由团队的提交历史规范决定。

## 仓库与环境配置

### 配置项目文件

`.gitignore` 用于忽略不应纳入版本控制的未跟踪文件，常见对象包括：

- 构建产物和依赖目录。
- 日志、缓存和临时文件。
- 本地环境配置。

已经被 Git 跟踪的文件，不会仅因为写入 `.gitignore` 就停止跟踪。需要停止跟踪但保留本地文件时，执行并提交以下变更：

```bash
git rm --cached <文件>
```

`README.md` 用于说明项目用途、安装方法和使用方式。它是常见的项目文档入口，不是 Git 运行所必需的文件。

### 选择 HTTPS 或 SSH

远程仓库常用 HTTPS 和 SSH 两种连接方式：

- HTTPS 使用代码托管平台支持的账户凭据或访问令牌完成认证。
- SSH 使用密钥对完成认证，公钥内容添加到代码托管平台，私钥保留在本地。

`ssh-agent` 是管理私钥认证的本机代理程序，可以缓存已解锁的私钥。私钥可以设置口令，是否需要重复输入口令取决于密钥配置和 `ssh-agent` 的使用情况。

### 修改远程仓库 URL

`git remote set-url` 接收完整的仓库 URL，不接收分支名。根据需要的连接方式选择一种命令：

```bash
git remote set-url origin https://github.com/OWNER/REPOSITORY.git
```

```bash
git remote set-url origin git@github.com:OWNER/REPOSITORY.git
```

修改后检查获取和推送地址：

```bash
git remote -v
```

### 配置 SSH 客户端

`~/.ssh/config` 是 OpenSSH 客户端配置文件，用于设置连接别名、服务器地址和本地密钥，不是远程 Git 仓库的配置文件。

以 GitHub 为例：

```sshconfig
Host github.com
    HostName github.com
    User git
    Port 22
    IdentityFile ~/.ssh/id_ed25519
```

- `Host`：连接别名。
- `HostName`：实际服务器地址。
- `User`：SSH 登录用户。GitHub 使用 `git`，不是账户名。
- `Port`：SSH 服务端口。
- `IdentityFile`：本地私钥路径，不是公钥路径。

配置后可以测试连接：

```bash
ssh -T git@github.com
```

### 配置提交身份

`user.name` 和 `user.email` 写入提交的作者、提交者字段，不负责 SSH 或 HTTPS 认证。

设置当前用户的默认提交身份：

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

在仓库工作树内执行不带 `--global` 的命令，可以覆盖该项目的提交身份：

```bash
git config user.name "Project Name"
git config user.email "project@example.com"
```

项目级命令不要求在项目根目录执行。查看配置值及其来源：

```bash
git config --list --show-origin
```
