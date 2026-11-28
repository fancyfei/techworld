# RSA 加密解密示例

本示例使用 OpenSSL 3.x 生成一对 2048 位 RSA 密钥，再使用 Java 11 及以上版本的标准 API 完成公钥加密和私钥解密。加密方案采用 RSA-OAEP，哈希函数和掩码生成函数均使用 SHA-256。

示例只加密短消息。大文件和长消息应使用混合加密：使用 AES 等对称算法加密数据，再使用 RSA 保护对称密钥。

## 示例流程与参数

完整过程如下：

```text
OpenSSL 生成 PKCS#8 私钥
  ↓
从私钥中提取 SubjectPublicKeyInfo 公钥
  ↓
Java 读取两个 PEM 文件并还原公钥、私钥对象
  ↓
使用公钥和 RSA-OAEP 加密短消息
  ↓
将密文编码为 Base64，便于显示和传输
  ↓
使用私钥和相同的 OAEP 参数解密密文
```

本示例使用的格式和参数如下：

| 项目         | 取值                            |
| ------------ | ------------------------------- |
| RSA 模长     | 2048 位                         |
| 私钥文件     | `private_pkcs8.pem`             |
| 私钥结构     | 未加密的 PKCS#8                 |
| 公钥文件     | `public_spki.pem`               |
| 公钥结构     | SubjectPublicKeyInfo，简称 SPKI |
| 加密方案     | RSAES-OAEP                      |
| OAEP 哈希    | SHA-256                         |
| 掩码生成函数 | MGF1-SHA-256                    |
| 密文显示格式 | Base64                          |

公钥可以公开，用于加密；私钥必须由接收方保密，用于解密。Base64 只是编码方式，不提供保密性。

## OpenSSL 生成密钥

### 1. 生成 RSA 私钥

执行：

```bash
openssl genrsa -out private_pkcs8.pem 2048
```

命令中的两个关键参数为：

- `-out private_pkcs8.pem`：指定私钥输出文件。
- `2048`：指定 RSA 模长为 2048 位。

OpenSSL 3.x 的 `genrsa` 默认输出 PKCS#8 PEM 私钥。文件页眉为：

```text
-----BEGIN PRIVATE KEY-----
```

该命令生成的私钥未使用口令加密，文件内容虽然经过 PEM 编码，但任何获得文件的人都可以还原私钥。私钥文件应限制访问权限，不应提交到代码仓库。

如果文件页眉是 `BEGIN RSA PRIVATE KEY`，表示它是传统 PKCS#1 私钥，不能直接交给本文的 `PKCS8EncodedKeySpec` 解析。

### 2. 从私钥中提取公钥

执行：

```bash
openssl rsa -in private_pkcs8.pem -pubout -out public_spki.pem
```

各参数含义为：

- `-in private_pkcs8.pem`：读取已有私钥。
- `-pubout`：输出与私钥对应的公钥。
- `-out public_spki.pem`：指定公钥输出文件。

RSA 私钥数据中包含模数和公钥指数，因此可以从私钥还原公钥。这里不是重新生成一对密钥。

输出文件采用 SubjectPublicKeyInfo 结构，页眉为：

```text
-----BEGIN PUBLIC KEY-----
```

Java 使用 `X509EncodedKeySpec` 解析这种公钥。这里的 `X509EncodedKeySpec` 是 Java 对 SPKI 公钥编码的 API 名称，不表示公钥文件必须是 X.509 证书。

### 3. 检查密钥文件

检查私钥是否有效：

```bash
openssl pkey -in private_pkcs8.pem -check -noout
```

查看公钥信息：

```bash
openssl pkey -pubin -in public_spki.pem -text -noout
```

公钥输出中应显示 2048 位模长，通常还能看到公钥指数 `65537`。

## Java 加解密实现

### 1. 将 PEM 文件解析为密钥对象

PEM 文件由页眉、页脚和 Base64 文本组成。Java 标准密钥 API 不直接读取这些文本标记，需要先执行三个步骤：

1. 读取 PEM 文本，删除页眉、页脚和空白字符。
2. 对剩余的 Base64 文本解码，得到 DER 二进制数据。
3. 使用与密钥结构对应的 `KeySpec`，通过 `KeyFactory` 生成密钥对象。

两个文件对应的 Java 类型不同：

| 密钥 | 文件结构             | Java `KeySpec`        | 生成的接口   |
| ---- | -------------------- | --------------------- | ------------ |
| 公钥 | SubjectPublicKeyInfo | `X509EncodedKeySpec`  | `PublicKey`  |
| 私钥 | 未加密的 PKCS#8      | `PKCS8EncodedKeySpec` | `PrivateKey` |

`KeySpec` 与文件结构不匹配时，通常会抛出 `InvalidKeySpecException`。带口令保护的 `ENCRYPTED PRIVATE KEY` 也不能直接交给 `PKCS8EncodedKeySpec`，需要先完成口令解密。

### 2. 设置 RSA-OAEP 参数

Java 加密器通过下面的名称创建：

```java
Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
```

其中 `ECB` 是 JCA 转换名称的一部分，不表示可以对长消息进行 RSA 分块加密。

代码还显式构造 `OAEPParameterSpec`：

```java
new OAEPParameterSpec(
        "SHA-256",
        "MGF1",
        MGF1ParameterSpec.SHA256,
        PSource.PSpecified.DEFAULT
);
```

四个参数依次指定：

- OAEP 哈希函数为 SHA-256。
- 掩码生成函数使用 MGF1。
- MGF1 内部哈希也使用 SHA-256。
- 不设置额外的编码输入参数。

显式指定 MGF1 的哈希可以避免不同 JCE 提供者采用不同默认值。加密方和解密方必须使用相同的 OAEP 参数。

OAEP 编码包含随机种子，同一个公钥多次加密同一段明文，得到的密文通常不同。2048 位 RSA 的密文长度固定为 256 字节。

使用 SHA-256 时，2048 位 RSA-OAEP 的单次明文长度上限为：

```text
256 - 2 × 32 - 2 = 190 字节
```

该限制按 UTF-8 编码后的字节数计算，不是按字符数计算。超过上限时，加密器会抛出 `IllegalBlockSizeException`，不应通过简单切分长消息来替代混合加密。

### 3. 完整 Java 代码

```java
import javax.crypto.Cipher;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;

public class RsaOaepExample {

    private static final OAEPParameterSpec OAEP_SHA256 =
            new OAEPParameterSpec(
                    "SHA-256",
                    "MGF1",
                    MGF1ParameterSpec.SHA256,
                    PSource.PSpecified.DEFAULT
            );

    public static void main(String[] args) throws Exception {
        // RSA 密钥工厂负责把 DER 编码还原为公钥和私钥对象。
        KeyFactory keyFactory = KeyFactory.getInstance("RSA");

        PublicKey publicKey = keyFactory.generatePublic(
                new X509EncodedKeySpec(readPem(Path.of("public_spki.pem")))
        );
        PrivateKey privateKey = keyFactory.generatePrivate(
                new PKCS8EncodedKeySpec(readPem(Path.of("private_pkcs8.pem")))
        );

        // RSA-OAEP 只能加密短消息，长度限制按字节计算。
        byte[] plaintext = "Hello, RSA-OAEP!".getBytes(StandardCharsets.UTF_8);

        // 使用接收方公钥加密。
        byte[] ciphertext = encrypt(plaintext, publicKey);

        // Base64 仅用于显示和传输二进制密文。
        String ciphertextBase64 = Base64.getEncoder().encodeToString(ciphertext);
        System.out.println("密文（Base64）：" + ciphertextBase64);

        // 使用接收方私钥和相同的 OAEP 参数解密。
        byte[] decrypted = decrypt(
                Base64.getDecoder().decode(ciphertextBase64),
                privateKey
        );
        System.out.println("解密结果：" + new String(decrypted, StandardCharsets.UTF_8));
    }

    private static byte[] encrypt(byte[] plaintext, PublicKey publicKey)
            throws Exception {
        Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        cipher.init(Cipher.ENCRYPT_MODE, publicKey, OAEP_SHA256);
        return cipher.doFinal(plaintext);
    }

    private static byte[] decrypt(byte[] ciphertext, PrivateKey privateKey)
            throws Exception {
        Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-256AndMGF1Padding");
        cipher.init(Cipher.DECRYPT_MODE, privateKey, OAEP_SHA256);
        return cipher.doFinal(ciphertext);
    }

    private static byte[] readPem(Path path) throws Exception {
        String pem = Files.readString(path, StandardCharsets.US_ASCII);

        // 去除 PEM 页眉、页脚和换行，保留 Base64 内容。
        String base64 = pem
                .replaceAll("-----BEGIN [A-Z ]+-----", "")
                .replaceAll("-----END [A-Z ]+-----", "")
                .replaceAll("\\s", "");

        // 解码后得到 Java KeySpec 所需的 DER 数据。
        return Base64.getDecoder().decode(base64);
    }
}
```

`encrypt` 和 `decrypt` 分别创建并初始化 `Cipher`。加密初始化接收公钥，解密初始化接收私钥，两者传入相同的 `OAEP_SHA256` 参数。`doFinal` 完成实际运算。

**运行结果**：

```text
密文（Base64）：<Base64 编码的密文>
解密结果：Hello, RSA-OAEP!
```

OAEP 使用随机种子，因此每次输出的密文可以不同，解密结果应保持一致。密文需要先按 Base64 解码为原始字节，再交给 RSA 解密器，不能直接对 Base64 文本执行解密。

## 常见错误定位

| 异常或现象                  | 重点检查项                                                   |
| --------------------------- | ------------------------------------------------------------ |
| `InvalidKeySpecException`   | 私钥是否为未加密 PKCS#8，公钥是否为 SPKI；PEM 页眉是否已正确移除 |
| `IllegalBlockSizeException` | 明文是否超过 190 字节；解密输入是否为原始密文字节，而不是 Base64 文本 |
| `BadPaddingException`       | 公私钥是否配对；OAEP 哈希和 MGF1 参数是否一致；密文是否被修改或截断 |
| 解密结果乱码                | 加密前和解密后是否使用相同的字符编码，本示例均为 UTF-8       |
| 每次密文不同                | OAEP 的正常现象，由随机编码种子导致                          |