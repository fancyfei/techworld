# SSH的配置

背景：两台 CentOS `192.168.16.100` 和 `192.168.16.101`

##  SSH 服务

安装：

```shell
# CentOS 7
yum install -y openssh-server openssh-clients

# CentOS 8 / Stream / Rocky / Alma 等兼容分支
dnf install -y openssh-server openssh-clients
```

启动服务并设置开机自启，systemctl start sshd

放行防火墙， 默认 SSH 端口为 `22`：firewall-cmd --permanent --add-service=ssh

## 配置两台服务器之间的 SSH 免密登录

`192.168.16.100`-> `192.168.16.101`免密。

1. **在 `192.168.16.100` 上生成 SSH 密钥对**

   ```
   ssh-keygen -t ed25519 -C "root@192.168.16.100"
   ```

   - 提示保存路径时直接按 `Enter`（默认保存在 `~/.ssh/id_ed25519`）。
   - passphrase（密码短语）这步完全免密可直接按 `Enter` 留空。
   - *(注：若老旧环境不支持 `ed25519`，可改用 `ssh-keygen -t rsa -b 4096`。)*

2. **将公钥拷贝到 `192.168.16.101`**

   ```shell
   ssh-copy-id root@192.168.16.101
   ```

   首次连接会提示确认指纹，输入 `yes` 并输入 `192.168.16.101` 的 `root` 密码即可。

   也可以手工复制文本如 `ssh-ed25519 AAAA... root@192.168.16.100`到101到~/.ssh/authorized_keys。

3. **验证免密登录** 在 `192.168.16.100` 上执行：

   ```shell
   ssh root@192.168.16.101 "hostname && ip -4 addr show | grep 192.168.16"
   ```

   无需输入密码即可返回 `192.168.16.101` 的主机名与 IP 信息，说明配置成功。

   如果需要101 -> 100，以上步骤反向操作。

## `/etc/ssh/sshd_config` 常见配置与安全加固

编辑 `/etc/ssh/sshd_config`，关注以下常用项：

```shell
# 默认监听端口（如需修改端口，请先在防火墙放行新端口）
Port 22

# 允许密钥登录
PubkeyAuthentication yes

# 禁止空密码登录
PermitEmptyPasswords no

# 建议在密钥免密验证稳定后再关闭密码登录（若关闭，请务必保留至少一个可用会话以防锁死）
# PasswordAuthentication no

# 限制最大认证尝试次数，降低暴力破解风险
MaxAuthTries 3

# 防止客户端长时间无操作断开连接（每 60 秒发送一次保活探测，最多 3 次）
ClientAliveInterval 60
ClientAliveCountMax 3
```

修改完成后，**先检查语法，再重载配置**（危险）：

```shell
sshd -t && systemctl reload sshd
```

