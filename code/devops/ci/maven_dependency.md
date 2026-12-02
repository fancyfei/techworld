# Maven 的依赖管理

Maven 的依赖管理包括依赖声明、范围控制、传递依赖解析和版本统一管理。项目在 `pom.xml` 中声明依赖，Maven 根据依赖坐标解析构件，并构建编译、测试和运行所需的类路径。

核心能力包括：

- **依赖声明**：使用坐标指定项目直接使用的构件。
- **范围控制**：通过 `scope` 控制依赖进入哪些类路径。
- **传递依赖解析**：自动引入直接依赖所需要的其他构件，并调解版本冲突。
- **统一版本管理**：通过 `dependencyManagement` 和 BOM 集中维护依赖版本。

## 依赖声明与仓库解析

### 声明依赖

Maven 使用以下三个基本字段定位依赖构件：

- `groupId`：构件所属组织或团体的标识。
- `artifactId`：构件名称。
- `version`：构件版本。

三者组成基本依赖坐标，格式为 `groupId:artifactId:version`。

项目在 `<dependencies>` 中声明实际使用的依赖：

```xml
<dependencies>
    <dependency>
        <groupId>com.example</groupId>
        <artifactId>demo-util</artifactId>
        <version>1.0.0</version>
    </dependency>
</dependencies>
```

**直接依赖**是当前项目在 `pom.xml` 中显式声明的依赖。

**传递依赖**是直接依赖为了正常工作而声明的其他依赖。项目引入直接依赖时，Maven 会根据该依赖的 POM 继续解析其依赖关系。

### 仓库解析

Maven 获取依赖构件时，先检查本地仓库。本地不存在所需构件时，再从配置的远程仓库下载，并保存到本地仓库供后续构建使用。

常见仓库包括：

- **本地仓库**：保存下载的构件和本机安装的构件，默认位置为 `${user.home}/.m2/repository`。
- **中央仓库**：Maven 默认配置的远程仓库，地址为 `https://repo.maven.apache.org/maven2/`。
- **其他远程仓库**：项目或用户额外配置的构件仓库。
- **私有仓库**：由组织自行管理的远程仓库，可以代理和缓存其他仓库，也可以托管内部构件。

实际访问的远程仓库由 `pom.xml`、`settings.xml` 中的仓库和镜像配置共同决定。仓库管理器也可以统一代理多个远程仓库。

## 依赖范围

依赖范围通过 `<scope>` 指定，控制依赖可用的类路径以及是否向下游项目传递。

**类路径**是 Java 编译器或运行时查找类和资源的路径集合。Maven 分别维护主体源码编译、测试编译与执行、应用运行等场景所需的类路径。

| scope | 主要作用 | 传递规则 |
| --- | --- | --- |
| `compile` | 默认范围。依赖进入主体编译、测试和运行时类路径。 | 可以传递给下游项目。 |
| `provided` | 依赖进入主体编译和测试类路径，运行时期望由 JDK 或容器提供。 | 不传递给下游项目。 |
| `runtime` | 主体编译不需要该依赖，测试执行和应用运行时需要。 | 可以传递，下游通常以运行时范围使用。 |
| `test` | 依赖只用于测试源码编译和测试执行。 | 不传递给下游项目。 |
| `system` | 通过 `systemPath` 指定的本地文件路径加载 JAR，Maven 不从仓库下载。 | 不传递给下游项目。 |

下面的依赖只用于测试：

```xml
<dependency>
    <groupId>com.example</groupId>
    <artifactId>demo-test</artifactId>
    <version>1.0.0</version>
    <scope>test</scope>
</dependency>
```

`import` 不是普通的类路径范围。它只支持 `<dependencyManagement>` 中 `<type>` 为 `pom` 的依赖，用于导入另一份 POM 中的托管依赖配置。

## 传递依赖与版本选择

### 传递依赖

假设项目 A 依赖项目 B，项目 B 依赖项目 C：

```text
A → B → C
```

B 是 A 的直接依赖，C 是 A 的传递依赖。Maven 构建 A 时，会将符合范围和排除规则的 C 一并纳入依赖解析。

父 POM 的依赖继承与传递依赖是两种不同机制：

- **POM 继承**：子 POM 继承父 POM 的 `<dependencies>` 配置，这些依赖成为子项目的直接依赖。
- **依赖传递**：Maven 根据项目已经声明的依赖，继续解析这些依赖自身声明的依赖。

### 版本冲突调解

同一个 `groupId` 和 `artifactId` 通过不同依赖路径引入不同版本时，Maven 通过依赖调解选择版本。

基本规则包括：

1. **最近定义优先**：选择依赖树中距离当前项目最近的版本。
2. **同深度时先声明者优先**：多个版本的路径深度相同时，选择最先声明的依赖路径中的版本。
3. **直接依赖可以固定版本**：在当前项目中显式声明该构件，使其成为距离最近的直接依赖。

下面的依赖树中，D 有两个版本：

```text
A
├── B
│   └── C
│       └── D 2.0
└── E
    └── D 1.0
```

A 到 D 2.0 的路径为 `A → B → C → D`，A 到 D 1.0 的路径为 `A → E → D`。后者路径更短，因此构建 A 时选择 D 1.0。

如果 A 的 `pom.xml` 直接声明 D 2.0，D 就成为 A 的直接依赖，路径缩短为 `A → D`，因此选择 D 2.0。

同一 POM 不应重复声明同一依赖。出现重复配置时，先清理声明，再通过有效 POM 和依赖树检查实际结果。

### 控制传递依赖

#### 使用 optional 控制向下游传递

依赖发布方可以使用 `<optional>true</optional>` 将依赖标记为可选：

```xml
<dependency>
    <groupId>com.example</groupId>
    <artifactId>demo-cache</artifactId>
    <version>1.0.0</version>
    <optional>true</optional>
</dependency>
```

假设项目 Y 将 Z 声明为可选依赖。项目 X 依赖 Y 时，X 不会通过 Y 自动获得 Z。X 需要 Z 时，应在自己的 `pom.xml` 中显式声明。

可选依赖适用于并非所有下游项目都需要的功能，例如可插拔的缓存实现或数据库驱动。

#### 使用 exclusions 排除传递依赖

依赖使用方可以在某个直接依赖上配置 `<exclusions>`，排除经该依赖路径引入的指定构件：

```xml
<dependency>
    <groupId>com.example</groupId>
    <artifactId>demo-service</artifactId>
    <version>1.0.0</version>
    <exclusions>
        <exclusion>
            <groupId>com.example</groupId>
            <artifactId>demo-legacy</artifactId>
        </exclusion>
    </exclusions>
</dependency>
```

`<exclusion>` 使用 `groupId` 和 `artifactId` 标识目标构件，不需要指定版本。

`optional` 和 `exclusions` 的控制位置不同：

- `optional` 由依赖发布方声明，控制该依赖是否继续传递给下游项目。
- `exclusions` 由依赖使用方声明，排除特定依赖路径上的传递依赖。

同一个构件由多条依赖路径引入时，需要分别检查这些路径。只排除其中一条路径，不会排除其他路径引入的构件。

## dependencyManagement 与 BOM

### 统一管理依赖版本

`<dependencyManagement>` 用于集中管理依赖版本等约束，本身不会把其中的构件加入项目的实际依赖。

两种配置的职责不同：

- `<dependencies>`：声明项目实际使用的依赖。
- `<dependencyManagement>`：声明依赖版本等约束，供当前项目、子项目和传递依赖解析使用。

多模块项目通常在父 POM 中集中配置依赖版本：

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>com.example</groupId>
            <artifactId>demo-util</artifactId>
            <version>1.0.0</version>
        </dependency>
    </dependencies>
</dependencyManagement>
```

子项目仍需显式声明实际使用的依赖，可以省略已经由父 POM 管理的版本：

```xml
<dependencies>
    <dependency>
        <groupId>com.example</groupId>
        <artifactId>demo-util</artifactId>
    </dependency>
</dependencies>
```

未被子项目声明的托管依赖不会自动成为子项目的实际依赖。

子项目可以在 `<dependencies>` 中显式指定版本，覆盖从父 POM 继承的托管版本。当前 POM 的 `<dependencyManagement>` 配置也优先于父 POM 中的对应托管配置。

`<dependencyManagement>` 还可以指定传递依赖使用的版本。调整这类版本前，需要检查完整依赖树，确认相关库与指定版本兼容。

### 使用 import 导入 BOM

**BOM（Bill of Materials，物料清单）**是集中提供依赖版本约束的 POM。使用方导入 BOM 后，可以按照其中的托管版本声明依赖。

导入 BOM 时，需要在 `<dependencyManagement>` 中同时使用 `<type>pom</type>` 和 `<scope>import</scope>`：

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>com.example</groupId>
            <artifactId>demo-bom</artifactId>
            <version>1.0.0</version>
            <type>pom</type>
            <scope>import</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

导入的是 BOM 中 `<dependencyManagement>` 的托管配置。项目仍然要在自己的 `<dependencies>` 中声明实际使用的构件，导入操作不会把 BOM 管理的全部构件加入项目。

## 依赖排查

### 查看依赖树

在项目目录执行：

```bash
mvn dependency:tree
```

输出包含直接依赖、传递依赖、依赖范围和解析版本。可以沿着输出中的依赖路径定位版本来源，检查冲突调解和排除结果。

### 查看有效 POM

执行以下命令查看合并后的项目配置：

```bash
mvn help:effective-pom
```

有效 POM 包含当前 POM、父 POM、Super POM 和 BOM 导入等机制共同形成的配置。可以用它核对实际继承的依赖、托管版本和插件配置。

排查依赖版本时，可以按以下顺序操作：

1. 使用 `mvn dependency:tree` 找到构件的引入路径和解析版本。
2. 使用 `mvn help:effective-pom` 核对直接依赖与 `dependencyManagement` 配置。
3. 根据依赖来源调整直接依赖、托管版本或 `<exclusions>`。
4. 再次查看依赖树，确认最终版本和传递范围。
