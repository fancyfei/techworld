# RSA加解密的数学原理和方案

RSA 是 Ron Rivest、Adi Shamir 和 Leonard Adleman 于 1977 年提出的公钥密码算法。RSA 的安全性依赖大整数分解等数学问题的计算难度，可用于公钥加密和数字签名。

RSA加密算法是一种非对称加密算法，是目前最常用的公钥加密算法，被ISO推荐为公钥数据加密标准。

## 用途

RSA 的主要用途包括：

- **公钥加密**：使用接收方公钥加密少量数据，接收方使用私钥解密。
- **数字签名**：使用签名者私钥生成签名，验证者使用公钥确认签名和消息。
- **密钥保护**：在协议中保护会话密钥或配合其他机制建立密钥材料。

RSA 不适合直接加密大文件或长消息。实际系统通常生成随机的对称密钥，用 AES 等算法加密数据，再用 RSA 保护对称密钥，这种组合称为混合加密。

新系统通常使用至少 2048 位的 RSA 模长，并根据协议、数据保护期限和合规要求选择更长的密钥。增大模长会提高计算成本，密钥长度也不能弥补不安全填充、随机数或密钥管理带来的问题。

## 数学原理

以常见的双素数 RSA 为例，密钥生成过程如下：

1. 选择两个不同的大素数 `p` 和 `q`。
2. 计算模数 `n = p × q`，`n` 的位长度就是 RSA 模长。
3. 计算 `λ(n) = lcm(p - 1, q - 1)`。
4. 选择满足 `1 < e < λ(n)` 且与 `λ(n)` 互素的公钥指数 `e`，常见取值为 65537。
5. 计算私钥指数 `d`，使 `e × d ≡ 1 (mod λ(n))`。
6. 公钥由 `(n, e)` 组成，私钥的核心参数由 `(n, d)` 组成。

实际私钥通常还保存 `p`、`q` 和中国剩余定理相关参数，以提高私钥运算效率。

RSA 的数学原语为：

```text
加密：c = m^e mod n
解密：m = c^d mod n
```

这里的 `m` 和 `c` 是有限范围内的整数。业务数据必须先经过规定的编码和填充，不能直接把这些公式当作完整的安全加密方案。

## 算法举例

一个小规模教学示例如下。该示例只用于展示计算关系，没有实际安全性：

1. 取 `p = 53`、`q = 59`，得到 `n = 3127`、`λ(n) = 1508`。
2. 取 `e = 3`，计算得到 `d = 503`。
3. 公钥为 `(3127, 3)`，私钥核心参数为 `(3127, 503)`。
4. 明文代表值 `m = 89` 时，密文为 `c = 89^3 mod 3127 = 1394`。
5. 计算 `1394^503 mod 3127`，恢复明文代表值 `89`。

## 加解密方案

RSA 加密和签名使用不同的编码方案：

- **RSAES-OAEP**：公钥加密方案，使用哈希、掩码生成函数和随机种子编码消息。
- **RSAES-PKCS1-v1_5**：旧式加密方案，主要出现在兼容场景中。
- **RSASSA-PSS**：带随机盐的概率签名方案。
- **RSASSA-PKCS1-v1_5**：确定性 RSA 签名方案，仍广泛存在于既有证书和协议中。

设 RSA 模数的字节长度为 `k`，哈希输出长度为 `hLen`，单块消息上限为：

| 加密方案         | 明文长度上限            | 密文长度 |
| ---------------- | ----------------------- | -------- |
| RSAES-PKCS1-v1_5 | `k - 11` 字节           | `k` 字节 |
| RSAES-OAEP       | `k - 2 × hLen - 2` 字节 | `k` 字节 |

因此，117 字节明文和 128 字节密文只对应“1024 位模长＋RSAES-PKCS1-v1_5”的情况，不能作为 RSA 的固定限制。

RSA 签名也不是对原始消息直接执行私钥加密。签名方案先对消息计算哈希并进行规定编码，再执行 RSA 私钥运算；验证过程使用公钥运算并检查编码和消息哈希。

## 密钥

RSA 相关格式承担不同职责：

- **ASN.1**：描述密钥、证书等数据结构的语法。
- **DER**：将 ASN.1 数据结构编码为确定的二进制数据。
- **PEM**：将 DER 数据 Base64 编码，并添加页眉和页脚，便于文本存储和传输。
- **PKCS#1**：定义 RSA 公私钥结构以及 RSA 加密、签名方案。
- **PKCS#8**：定义通用的私钥信息容器，可以封装 RSA 或其他算法的私钥。
- **PKCS#12**：用于打包私钥、证书及相关对象的容器，常见后缀为 `.p12` 或 `.pfx`。
- **X.509**：定义公钥证书格式，不是 RSA 私钥格式。

文件后缀不能可靠判断内容。`.pem`、`.key`、`.crt` 和 `.cer` 的具体含义取决于文件中的编码与页眉，应通过工具检查实际结构。

## OpenSSL 示例

OpenSSL 3.x 的 `genrsa` 默认生成 PKCS#8 私钥：

```bash
# 生成 2048 位 RSA 私钥，默认输出 PKCS#8 PEM
openssl genrsa -out private_pkcs8.pem 2048

# 提取 SubjectPublicKeyInfo 格式的公钥
openssl rsa -in private_pkcs8.pem -pubout -out public_spki.pem

# 另存为传统 PKCS#1 RSA 私钥
openssl rsa -in private_pkcs8.pem -traditional -out private_pkcs1.pem

# 提取 PKCS#1 RSAPublicKey 格式的公钥
openssl rsa -in private_pkcs8.pem -RSAPublicKey_out -out public_pkcs1.pem
```

## Java 使用生成的密钥加解密

下面的代码省略 PEM 文本读取和 Base64 解码，只保留加解密核心调用：

```java
KeyFactory keyFactory = KeyFactory.getInstance("RSA");

// SPKI 公钥使用 X509EncodedKeySpec 解析。
PublicKey publicKey = keyFactory.generatePublic(
        new X509EncodedKeySpec(readPem(Path.of("public_spki.pem")))
);

// 未加密的 PKCS#8 私钥使用 PKCS8EncodedKeySpec 解析。
PrivateKey privateKey = keyFactory.generatePrivate(
        new PKCS8EncodedKeySpec(readPem(Path.of("private_pkcs8.pem")))
);

// 加密和解密必须使用相同的 OAEP 参数，这里显式指定 SHA-256 和 MGF1-SHA-256。
OAEPParameterSpec oaep = new OAEPParameterSpec(
        "SHA-256", "MGF1", MGF1ParameterSpec.SHA256,
        PSource.PSpecified.DEFAULT
);

// Cipher 按字节处理数据；2048 位 RSA 配合 OAEP-SHA-256 时，单次明文上限为 190 字节。
byte[] plaintext = "Hello, RSA-OAEP!".getBytes(StandardCharsets.UTF_8);

// 使用公钥加密，输出二进制密文；Base64 只用于显示和传输密文。
Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
cipher.init(Cipher.ENCRYPT_MODE, publicKey, oaep);
byte[] ciphertext = cipher.doFinal(plaintext);

// 使用对应私钥解密，OAEP 参数与加密时保持一致。
cipher.init(Cipher.DECRYPT_MODE, privateKey, oaep);
byte[] decrypted = cipher.doFinal(ciphertext);
```

私钥文件应限制访问权限。需要加密保存私钥时，可以在生成或转换命令中选择 OpenSSL 支持的加密选项，并妥善保护口令。上述 Java 读取方法针对未加密私钥，不能直接解析带口令保护的 PEM 私钥。
