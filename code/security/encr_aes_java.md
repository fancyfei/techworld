# AES 加密解密示例

本示例使用 OpenSSL 生成 256 位随机密钥，再使用 Java 11 及以上版本的标准 API 完成 AES-GCM 加密和解密。AES-GCM 同时提供机密性、完整性保护和密文认证，解密时能够发现错误密钥或被修改的密文。

示例使用随机生成的密钥，不使用人工口令直接充当 AES 密钥。通信双方需要通过安全方式共享并保管同一把密钥。

## 示例流程与参数

完整过程如下：

```text
OpenSSL 生成 32 字节随机密钥
  ↓
Java 读取原始密钥字节并构造 AES 密钥
  ↓
每次加密生成新的 12 字节 IV
  ↓
使用 AES-GCM 加密明文，生成密文和认证标签
  ↓
按“IV + 密文 + 认证标签”的顺序封装
  ↓
将封装结果编码为 Base64，便于显示和传输
  ↓
解码并拆分封装数据，使用同一密钥完成认证和解密
```

本示例使用的格式和参数如下：

| 项目               | 取值                                |
| ------------------ | ----------------------------------- |
| 加密算法           | AES                                 |
| 密钥长度           | 256 位，即 32 字节                  |
| 密钥文件           | `aes_256.key`                       |
| 密钥文件格式       | 原始二进制，不是 PEM 或 Base64 文本 |
| 工作模式           | GCM                                 |
| 填充方式           | 无填充                              |
| IV 长度            | 12 字节，即 96 位                   |
| 认证标签长度       | 128 位，即 16 字节                  |
| 传输封装格式       | `IV + 密文 + 认证标签`              |
| 封装结果的显示格式 | Base64                              |

AES 使用同一密钥加密和解密。IV 不需要保密，但在同一密钥下不得重复使用。认证标签用于验证密文和 IV 是否完整、是否由持有正确密钥的一方生成。

## OpenSSL 生成 AES 密钥

### 1. 生成 32 字节随机密钥

执行：

```bash
openssl rand -out aes_256.key 32
```

命令中的参数含义为：

- `rand`：使用 OpenSSL 的随机数生成器产生随机字节。
- `-out aes_256.key`：将随机字节写入指定文件。
- `32`：生成 32 字节，对应 256 位 AES 密钥。

该文件保存的是原始二进制密钥，没有 PEM 页眉，也不是可读的十六进制或 Base64 文本。Java 示例会直接读取文件中的全部字节。

文件长度必须正好是 32 字节。代码在构造密钥前会检查长度，避免把截断文件或其他内容误当作 AES-256 密钥。

## Java 加解密实现

### 1. 将密钥文件构造为 AES 密钥

读取原始密钥文件只需要两步：

1. 使用 `Files.readAllBytes` 读取全部字节。
2. 检查长度后，使用 `SecretKeySpec` 构造 AES 密钥。

```java
byte[] keyBytes = Files.readAllBytes(Path.of("aes_256.key"));
if (keyBytes.length != 32) {
    throw new IllegalArgumentException("AES-256 密钥必须是 32 字节");
}
SecretKey key = new SecretKeySpec(keyBytes, "AES");
```

### 2. 生成 IV 并设置 GCM 参数

Java 通过下面的名称创建 AES-GCM 加密器：

```java
Cipher.getInstance("AES/GCM/NoPadding");
```

`NoPadding` 表示不执行分组填充。GCM 可以处理不同字节长度的明文，不需要把明文补齐到 16 字节的整数倍。

每次加密都生成新的 12 字节 IV：

```java
byte[] iv = new byte[12];
SECURE_RANDOM.nextBytes(iv);
```

随后使用 `GCMParameterSpec` 指定认证标签长度和 IV：

```java
new GCMParameterSpec(128, iv);
```

其中 `128` 的单位是比特，表示认证标签为 128 位；IV 则使用本次加密生成的 12 字节随机值。

**同一密钥和同一 IV 不能用于两次不同的 GCM 加密。** 本示例通过每次调用 `SecureRandom` 生成新的随机 IV 来满足这一要求，不能使用写死的固定 IV。

### 3. 封装 IV、密文和认证标签

Java 的 AES-GCM 加密结果已经包含密文和末尾的认证标签：

```text
Cipher.doFinal 的输出 = 密文 + 认证标签
```

解密还需要本次加密使用的 IV。示例将 IV 放在加密结果之前，形成完整的传输数据：

```text
封装结果 = 12 字节 IV + 密文 + 16 字节认证标签
```

IV 可以公开，因此可以直接与密文一起保存或传输。密钥不能加入这个封装结果。

解密时先读取前 12 字节作为 IV，剩余部分作为 GCM 的密文和认证标签，再使用相同密钥初始化解密器。

### 4. 完整 Java 代码

```java
import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.util.Base64;

public class AesGcmExample {

    private static final int AES_KEY_BYTES = 32;
    private static final int GCM_IV_BYTES = 12;
    private static final int GCM_TAG_BITS = 128;
    private static final int GCM_TAG_BYTES = GCM_TAG_BITS / 8;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    public static void main(String[] args) throws Exception {
        // 读取 OpenSSL 生成的原始二进制密钥。
        byte[] keyBytes = Files.readAllBytes(Path.of("aes_256.key"));
        if (keyBytes.length != AES_KEY_BYTES) {
            throw new IllegalArgumentException("AES-256 密钥必须是 32 字节");
        }
        SecretKey key = new SecretKeySpec(keyBytes, "AES");

        byte[] plaintext = "Hello, AES-GCM!".getBytes(StandardCharsets.UTF_8);

        // 每次加密都会生成新的 IV，并返回“IV + 密文 + 认证标签”。
        byte[] encryptedPackage = encrypt(plaintext, key);

        // Base64 仅用于显示和传输二进制封装结果。
        String packageBase64 = Base64.getEncoder().encodeToString(encryptedPackage);
        System.out.println("加密结果（Base64）：" + packageBase64);

        // 先解码 Base64，再拆分 IV、密文和认证标签。
        byte[] decrypted = decrypt(
                Base64.getDecoder().decode(packageBase64),
                key
        );
        System.out.println("解密结果：" + new String(decrypted, StandardCharsets.UTF_8));
    }

    private static byte[] encrypt(byte[] plaintext, SecretKey key)
            throws Exception {
        // 同一密钥下不得重复使用 IV。
        byte[] iv = new byte[GCM_IV_BYTES];
        SECURE_RANDOM.nextBytes(iv);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(
                Cipher.ENCRYPT_MODE,
                key,
                new GCMParameterSpec(GCM_TAG_BITS, iv)
        );

        // GCM 加密结果包含密文和末尾的认证标签。
        byte[] ciphertextWithTag = cipher.doFinal(plaintext);

        // 解密需要 IV，将其与密文、认证标签一起封装。
        return ByteBuffer
                .allocate(GCM_IV_BYTES + ciphertextWithTag.length)
                .put(iv)
                .put(ciphertextWithTag)
                .array();
    }

    private static byte[] decrypt(byte[] encryptedPackage, SecretKey key)
            throws Exception {
        // 最短合法数据由 IV 和认证标签组成，对应空明文。
        if (encryptedPackage.length < GCM_IV_BYTES + GCM_TAG_BYTES) {
            throw new IllegalArgumentException("AES-GCM 加密数据长度不足");
        }

        ByteBuffer buffer = ByteBuffer.wrap(encryptedPackage);

        byte[] iv = new byte[GCM_IV_BYTES];
        buffer.get(iv);

        byte[] ciphertextWithTag = new byte[buffer.remaining()];
        buffer.get(ciphertextWithTag);

        Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(
                Cipher.DECRYPT_MODE,
                key,
                new GCMParameterSpec(GCM_TAG_BITS, iv)
        );

        // doFinal 先验证认证标签，验证失败时抛出 AEADBadTagException。
        return cipher.doFinal(ciphertextWithTag);
    }
}
```

`encrypt` 每次生成新的 IV，因此同一密钥多次加密相同明文，得到的封装结果通常不同。`decrypt` 从封装数据中还原 IV，不需要另外保存或传入 IV。

如果密钥错误、IV 错误、认证标签被修改或密文内容被篡改，`doFinal` 会抛出 `AEADBadTagException`，不会返回未通过认证的明文。

**运行结果**：

```text
加密结果（Base64）：<Base64 编码的 IV、密文和认证标签>
解密结果：Hello, AES-GCM!
```

Base64 解码后的数据长度等于：

```text
12 字节 IV + 明文字节长度 + 16 字节认证标签
```

GCM 不需要填充，因此密文部分的字节长度与明文相同。每次运行生成新的随机 IV，Base64 密文可以不同，解密结果应保持一致。

## 常见错误定位

| 异常或现象                                             | 重点检查项                                                   |
| ------------------------------------------------------ | ------------------------------------------------------------ |
| `IllegalArgumentException: AES-256 密钥必须是 32 字节` | 密钥文件是否为 OpenSSL 生成的原始 32 字节文件，是否误存为十六进制或 Base64 文本 |
| `AEADBadTagException`                                  | 密钥是否正确，IV 是否与本次加密匹配，密文或认证标签是否被修改、截断 |
| `IllegalArgumentException: AES-GCM 加密数据长度不足`   | 解密前是否完成 Base64 解码，封装数据是否完整                 |
| 解密结果乱码                                           | 加密前和解密后是否使用相同的字符编码，本示例均为 UTF-8       |
| 每次密文不同                                           | 随机 IV 和 GCM 加密过程导致的正常现象                        |
| 密钥泄露后密文可被解密或伪造                           | AES 使用共享密钥，密钥文件必须与密文分开保护                 |