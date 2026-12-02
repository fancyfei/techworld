# 持续集成（CI）

写代码前后绕不开的几样工具。

## Git

- [Git 核心概念与流程](git.md)，分布式版本控制是什么。本地就有完整历史，远程仓库只负责共享。
- [Git 核心概念](git_concept.md)，仓库、对象、快照、引用这几层结构，理解了就不容易乱。
- [Git 分支管理策略](git_branch.md)，长期分支和短期分支怎么分。Git Flow、GitHub Flow、GitLab Flow 各自的适用场景。
- [Git 操作最佳实践](git_operate.md)，原子提交、提交信息怎么写、分支怎么用，都是日常习惯问题。

## Maven

- [Maven 设计思想](maven.md)，靠 POM 描述项目。约定优于配置，统一目录结构和构建生命周期。
- [Maven 依赖管理](maven_dependency.md)，坐标、scope、传递依赖和版本冲突，还有 `dependencyManagement` 统一版本。
- [Nexus 仓库部署](maven_nexus_install.md)，为什么要搭私服。本地仓库、中央仓库、私服三者的关系。
- [Nexus 配置使用](maven_nexus_setting.md)，仓库建好之后怎么配。settings.xml、代理、发布和拉取。

## SonarQube

- [SonarQube 概述](sonar.md)，静态代码扫描平台。查 bug、漏洞、坏味道、重复率和覆盖率，卡质量门禁。
- [SonarQube 安装配置](sonar_install.md)，服务端加扫描器两部分的部署，数据库和用户权限要注意。
- [Sonar 与 GitLab 集成](sonar_gitlab.md)，两边互相授权，让 MR 里直接看到扫描结果。