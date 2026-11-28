# HTTPS，以及其握手、证书认证与加密传输

HTTPS 是通过 TLS 保护 HTTP 通信的协议组合。TLS 在传输层连接之上提供机密性、完整性和对端认证，HTTP 的方法、状态码和语义仍由 HTTP 自身定义。

## HTTP 与 TLS

早期 HTTPS 使用 SSL。TLS 是 SSL 的继任协议，主要版本包括：

- SSL 3.0 于 1996 年发布，现已弃用。
- TLS 1.0 于 1999 年发布，TLS 1.1 随后发布，两者现已弃用。
- TLS 1.2 于 2008 年发布。
- TLS 1.3 于 2018 年发布，重新设计了握手、密钥派生和密码套件。

TLS 1.3 保留的对称记录保护算法均为 AEAD。静态 RSA 和静态 DH 密码套件已从 TLS 1.3 中移除，基于公钥的密钥建立机制提供前向保密。

TLS 1.3 主要由以下协议和机制组成：

| 协议/机制          | 核心职责                         | 主要消息                                        |
| ------------------ | -------------------------------- | ----------------------------------------------- |
| Handshake Protocol | 握手协商、密钥建立、身份认证     | ClientHello、ServerHello、Certificate、Finished |
| Record Protocol    | 消息封装、分片、加密和完整性保护 | TLS Record                                      |
| Alert Protocol     | 错误通知和连接关闭               | Alert、Close Notify                             |
| Change Cipher Spec | 兼容旧实现的机制                 | ChangeCipherSpec                                |

## Record Protocol

Record Protocol 是 TLS 的基础承载机制，负责将上层协议消息封装成 TLS Record。

主要职责：

- 接收 Handshake、Alert、Application Data 等内容。
- 将数据切分为适当大小的记录。
- 根据当前连接状态进行加密和认证。
- 接收端完成解密、认证和消息还原。

TLS 1.3 加密记录的基本结构：

```
TLSCiphertext
+----------------------+
| opaque_type          |  外层类型：application_data
+----------------------+
| legacy_record_version|  兼容字段
+----------------------+
| length               |  密文长度
+----------------------+
| encrypted_record     |  加密后的内容
+----------------------+
```

加密内容内部还包含：

```
TLSInnerPlaintext
+----------------------+
| content              |  实际消息内容
+----------------------+
| type                 |  内层消息类型
+----------------------+
| zero_padding         |  可选填充
+----------------------+
```

TLS 1.3 将加密记录的外层类型统一为 `application_data`，实际内容类型放在加密后的内部结构中。

## TLS 1.3 握手

TLS 1.3 握手的核心任务是：

1. 协商 TLS 版本、密码套件等参数。
2. 通过密钥交换建立共享秘密。
3. 验证服务端身份。
4. 验证握手消息完整性。
5. 派生应用数据加密密钥。

TCP 连接建立后，一次简化的 TLS 1.3 完整握手如下：

1. **ClientHello**：客户端发送支持的 TLS 版本、密码套件、签名算法、随机数和 `key_share` 等扩展。
2. **ServerHello**：服务器选择参数并返回自己的 `key_share`。双方据此计算 (EC)DHE 共享秘密，并通过密钥调度派生握手密钥。
3. **EncryptedExtensions**：服务器发送协商得到的扩展参数。此后的握手消息使用握手密钥加密。
4. **Certificate**：服务器发送终端实体证书及必要的中间证书。
5. **CertificateVerify**：服务器使用证书对应的私钥，对包含握手上下文和证书信息的 transcript hash 进行签名。
6. **Finished**：服务器使用握手密钥派生的 MAC 密钥，对握手 transcript hash 计算认证值。
7. **客户端验证**：客户端验证证书链、目标主机名、CertificateVerify 和 Finished。
8. **客户端 Finished**：客户端发送自己的 Finished，服务器完成验证后，双方使用应用流量密钥保护 HTTP 数据。

![TLS 1.3 完整握手](https_process.png)

**密钥协商的整体过程**，分为两个阶段：

- **密钥交换**：通过 ECDHE 让双方独立计算出相同的共享秘密。
- **密钥派生**：通过 HKDF 将共享秘密转换成不同用途的流量密钥。

握手阶段完成密钥协商和身份认证后，客户端与服务端就可以使用协商得到的应用流量密钥进行加密通信。

TLS 1.3 的数据加密主要由 Record Protocol 完成。

**对称加密机制**，TLS 1.3 使用对称加密保护应用数据。

TLS 1.3 支持的主要 AEAD 算法：

| 算法              | 类型         | 特点                              |
| ----------------- | ------------ | --------------------------------- |
| AES-128-GCM       | AES + GCM    | 常用，适合支持 AES 硬件加速的平台 |
| AES-256-GCM       | AES + GCM    | 使用更长的密钥                    |
| ChaCha20-Poly1305 | 流加密 + MAC | 适合缺少 AES 硬件加速的设备       |

TLS 1.3 不再支持 TLS 1.2 中的一些传统加密模式，例如 CBC。

**AEAD：认证加密**，（Authenticated Encryption with Associated Data），同时提供：

- Confidentiality：数据机密性。
- Integrity：数据完整性。
- Authentication：密文真实性验证。

它将加密和完整性认证结合在一起。

**Nonce 机制**，AEAD 加密需要 Nonce。TLS 1.3 并不是每条记录都重新生成一个独立的随机 Nonce，而是通过流量密钥派生的 IV 和记录序列号构造 Nonce。

TLS 1.3 一个重要变化是：握手消息不再像 TLS 1.2 那样大量以明文传输。

| 握手阶段 | 消息                | 是否加密 |
| -------- | ------------------- | -------- |
| 初始阶段 | ClientHello         | 否       |
| 初始阶段 | ServerHello         | 否       |
| 握手阶段 | EncryptedExtensions | 是       |
| 握手阶段 | Certificate         | 是       |
| 握手阶段 | CertificateVerify   | 是       |
| 握手阶段 | Finished            | 是       |
| 应用阶段 | Application Data    | 是       |

## 证书认证

证书认证包含两个相互关联的步骤：

- **验证证书及信任链**：客户端检查证书签名、有效期、主机名、服务器认证用途和 CA 约束，并根据策略处理吊销状态。
- **验证私钥持有证明**：客户端使用服务器证书中的公钥验证 CertificateVerify，确认对端持有对应私钥，并确认签名覆盖本次握手。

服务器证书中的 RSA 或 ECDSA 公钥用于签名验证。证书认证与 (EC)DHE 密钥建立是不同职责，不能将 TLS 1.3 描述为“用证书公钥加密会话密钥”。

如果服务器请求客户端证书，客户端也需要发送 Certificate 和 CertificateVerify。常见浏览场景通常只认证服务器。

## TLS 1.2 RSA 密钥传输的历史说明

旧式 TLS 1.2 RSA 密钥传输与 TLS 1.3 不同，其典型过程为：

1. 客户端和服务器分别发送 `ClientHello.random` 与 `ServerHello.random`。
2. 服务器发送 RSA 证书。
3. 客户端生成 pre-master secret，使用服务器 RSA 公钥加密后发送。
4. 服务器使用私钥解密，双方再使用 pre-master secret、ClientHello.random 和 ServerHello.random，通过 PRF 派生 master secret 及工作密钥。
5. 双方使用对称算法保护应用数据。

这里的 RSA 用于密钥传输，服务器长期私钥泄露会影响历史会话的保密性，因此该方式不具备前向保密。

TLS 1.3 已删除这种 RSA 密钥传输。RFC 10015 进一步将 TLS 1.2 的 RSA 密钥交换标记为弃用，但这不等于禁止在 TLS 中使用 RSA 证书或 RSA 签名。理解旧流程时应区分“RSA 密钥传输”和“RSA 签名认证”。