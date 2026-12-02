- # Jenkins 安装与配置

  Linux + Jenkins LTS WAR ，安装、初始化、Git 仓库访问和 Maven 工具配置。

  ## 依赖

  ### Java 环境

  Jenkins 2.555.1 及之后的 LTS 版本要求 Controller 和 Agent 使用 Java 21 或 Java 25。更早版本应按照对应版本的支持策略选择 Java。

  安装略。

  ### 运行用户和目录

  使用专用的 `jenkins` 用户运行服务，不使用 `root`。

  `JENKINS_HOME` 是 Jenkins 保存配置、插件、任务和构建记录的目录。默认为 `/var/lib/jenkins`，一般 WAR 包放在 `/usr/local/jenkins`。

  硬件需求： 4 GB 以上内存、50 GB 以上磁盘空间起步。

  远程访问 Jenkins 时，在防火墙或安全组中放行 TCP 8080 端口，并按需限制来源地址。

  ## 使用 WAR 包安装和启动

  ### 下载 WAR 包

  以下命令下载最新的 LTS WAR 包：

  ```bash
  sudo -u jenkins curl -fL \
    https://get.jenkins.io/war-stable/latest/jenkins.war \
    -o /usr/local/jenkins/jenkins.war
  ```

  ### 启动验证

  先用前台进程验证 Java、目录权限和端口配置：

  ```bash
  sudo -u jenkins env JENKINS_HOME=/var/lib/jenkins \
    java -jar /usr/local/jenkins/jenkins.war --httpPort=8080
  ```

  日志出现 `Jenkins is fully up and running` 后，访问 `http://<服务器IP>:8080` 可以打开解锁页面。

  ### 配置 systemd 服务

  创建 `/etc/systemd/system/jenkins.service`：

  ```ini
  [Unit]
  Description=Jenkins Automation Server
  After=network.target
  
  [Service]
  Type=simple
  User=jenkins
  Group=jenkins
  WorkingDirectory=/var/lib/jenkins
  Environment="JENKINS_HOME=/var/lib/jenkins"
  ExecStart=/usr/bin/java -Xms512m -Xmx2g -Djava.awt.headless=true -jar /usr/local/jenkins/jenkins.war --httpPort=8080
  Restart=on-failure
  RestartSec=10s
  
  [Install]
  WantedBy=multi-user.target
  ```

  查看运行日志：

  ```bash
  sudo journalctl -u jenkins -n 100 --no-pager
  ```

  后续启动、停止和重启使用以下命令：

  ```bash
  sudo systemctl start jenkins
  sudo systemctl stop jenkins
  sudo systemctl restart jenkins
  ```

  ## 初始化

  ### 解锁 Jenkins

  浏览器访问 `http://<服务器IP>:8080`，等待 **Unlock Jenkins** 页面出现。

  初始管理员密码位于 `$JENKINS_HOME/secrets/initialAdminPassword`。

  将密码填入 **Administrator password**，然后选择 **Continue**。

  ### 安装插件

  - **Install suggested plugins**：安装 Jenkins 推荐的插件组合，适合首次部署。
  - **Select plugins to install**：手动选择插件。使用 Git 仓库时选择 Git；需要在 Freestyle 任务中使用 Maven 构建步骤时选择 Maven Integration。

  插件安装后仍可通过 **Manage Jenkins → Plugins** 增删插件。

  ### 创建管理员用户

  在 **Create First Admin User** 页面设置管理员用户名、密码和邮箱，然后保存。

  在 **Instance Configuration** 页面确认 **Jenkins URL**。远程访问时应填写用户实际使用的地址，例如 `http://jenkins.example.com:8080/`。

  完成向导后，使用新创建的管理员用户登录。

  ## 配置 Git 仓库访问

  ### 安装 Git 客户端

  Git 需要安装在执行构建的节点上，并确保运行构建的用户可以调用它。

  ```bash
  # Debian / Ubuntu
  sudo apt update && sudo apt install -y git
  
  # RHEL / Rocky Linux / AlmaLinux 等
  sudo dnf install -y git
  
  git --version
  ```

  使用多个 Agent 时，每个执行 Git 构建的节点都要完成这项检查。

  ### 生成 SSH 密钥对

  在 Controller 上以 `jenkins` 用户生成一组专用密钥。

  ```bash
  sudo -u jenkins mkdir -p /var/lib/jenkins/.ssh
  sudo -u jenkins chmod 700 /var/lib/jenkins/.ssh
  sudo -u jenkins ssh-keygen -t ed25519 \
    -f /var/lib/jenkins/.ssh/jenkins_git_ed25519 \
    -C "jenkins-git"
  ```

  命令生成两个文件：私钥`jenkins_git_ed25519`；公钥：`jenkins_git_ed25519.pub`

  ### 配置仓库 Deploy Key

  在目标代码仓库的 **Deploy Keys** 或部署公钥设置中添加该公钥。

  ### 创建 Jenkins 凭据

  进入 **Manage Jenkins → Credentials → System → Global credentials (unrestricted) → Add Credentials**，填写：

  | 配置项 | 值 |
  | --- | --- |
  | Kind | `SSH Username with private key` |
  | Scope | `Global` |
  | ID | `git-ssh-key` |
  | Username | `git`，或 SSH 仓库地址中实际使用的用户名 |
  | Private Key | 选择 `Enter directly`，粘贴 `jenkins_git_ed25519` 私钥文件的完整内容 |
  | Passphrase | 设置过私钥口令时填写，否则留空 |

  ### 配置主机密钥校验

  进入 **Manage Jenkins → Security → Git Host Key Verification Configuration**。

  Git 服务器数量较少时，可以选择 **Manually provided keys**，粘贴从 Git 服务提供方获取并核对过的主机公钥。使用 **Known hosts file** 时，需要在 Controller 和相关 Agent 上准备有效的 `known_hosts` 文件。

  ### 在任务中验证仓库访问

  创建一个 Freestyle 任务，在 **Source Code Management** 中选择 **Git**：

  - **Repository URL**：填写 SSH 地址，例如 `git@example.com:group/project.git`。
  - **Credentials**：选择上面配置的 `git-ssh-key`。
  - **Branches to build**：按仓库实际分支填写，例如 `*/main`。

  保存后执行 **Build Now**。控制台日志出现代码检出记录且任务不再提示认证或主机密钥错误，说明 Git 配置已生效。

  ## 配置 Maven

  ### 添加 Maven 工具

  进入 **Manage Jenkins → Tools**，在 **Maven installations** 中选择 **Add Maven**。

  工具名称是任务引用 Maven 时使用的逻辑标识，例如 `Maven-3`。

  ### 方式一：自动安装

  1. 设置 **Name** 为 `Maven-3`。
  2. 勾选 **Install automatically**。
  3. 在 **Add Installer** 中选择 **Install from Apache**。
  4. 选择需要使用的 Maven 版本并保存。

  Jenkins 在构建节点引用该工具时按需下载并解压，不是在保存全局配置时立即安装。

  ### 方式二：使用已有 Maven

  在每个构建节点上安装 Maven，并通过 `mvn --version` 确认安装目录和运行状态。

  在 Jenkins 的 Maven 工具配置中：

  1. 设置 **Name** 为 `Maven-3`。
  2. 取消勾选 **Install automatically**。
  3. 将 **MAVEN_HOME** 设置为 Maven 的安装目录，例如 `/opt/maven`。

  ### 在任务中引用并验证

  声明式 Pipeline 可以通过 `tools` 指令引用 Maven：

  ```groovy
  pipeline {
      agent any
  
      tools {
          maven 'Maven-3'
      }
  
      stages {
          stage('Verify Maven') {
              steps {
                  sh 'mvn --version'
              }
          }
      }
  }
  ```

  运行该 Pipeline。控制台能够输出 Maven 和项目 JDK 的版本信息，说明工具引用和环境变量配置已生效。

  Freestyle 任务安装 Maven Integration 插件后，可以在 **Build Steps → Invoke top-level Maven targets** 中选择 `Maven-3`，并在 **Goals** 中填写 `clean package` 等构建目标。