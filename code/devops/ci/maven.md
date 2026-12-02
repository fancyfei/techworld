# Maven 的设计思想和项目管理机制

Maven 是基于项目对象模型（Project Object Model，POM）的项目管理和构建工具，主要用于 Java 项目。它通过 `pom.xml` 描述项目，并提供统一的目录结构、构建生命周期和依赖仓库机制。

Java 生态中常见的构建工具包括 Ant、Maven 和 Gradle。Maven 的核心能力包括：

- **依赖管理**：声明项目依赖，解析传递依赖，并从仓库获取构件。
- **标准化构建**：通过统一的生命周期完成编译、测试、打包、安装和部署。
- **插件机制**：将具体的构建任务交给插件目标执行。
- **多模块构建**：将多个相关模块组织为一组项目统一构建。

**约定优于配置**是 Maven 的重要设计理念。

Maven 为源码目录、资源目录和构建输出目录等提供默认约定。项目遵循这些约定时，只需要编写少量配置。

## 项目对象模型

- 这个模型，是Maven 对项目的结构化描述，包含项目身份、依赖和构建配置等信息。每个 Maven 项目使用 `pom.xml` 声明自己的 POM。

### 项目坐标

Maven 使用以下三个基本字段定位项目构件：

- `groupId`：项目所属组织或团体的标识，通常采用反向域名，例如 `com.example`。
- `artifactId`：项目或模块的标识，例如 `demo`。
- `version`：项目版本，例如 `1.0.0`。

三者组成基本坐标，格式为 `groupId:artifactId:version`。

一个独立项目的最小 `pom.xml` 如下：

```xml
<project ...>
    <modelVersion>4.0.0</modelVersion>
    <groupId>com.example</groupId>
    <artifactId>demo</artifactId>
    <version>1.0.0</version>
</project>
```

`packaging` 用于指定打包方式，常见值包括 `jar`、`war` 和 `pom`。未指定时，默认使用 `jar`。

### Super POM

所有 POM 都继承 Maven 提供的 Super POM。Super POM 定义了源码目录、资源目录、构建输出目录和中央仓库等默认配置。

项目 POM、父 POM 和 Super POM 合并后形成实际生效的配置。

可以使用以下命令查看：

```bash
mvn help:effective-pom
```

## 标准目录结构

Maven 项目的常见目录结构如下：

```text
demo
├── pom.xml
├── src
│   ├── main
│   │   ├── java          # 主体 Java 源码
│   │   ├── resources     # 主体资源文件
│   │   └── webapp        # Web 应用资源，主要用于 WAR 项目
│   └── test
│       ├── java          # 测试 Java 源码
│       └── resources     # 测试资源文件
└── target                # 构建生成的文件和目录
```

这些目录并非都必须创建。普通 Java 项目通常只需要 `src/main/java`、`src/main/resources`、`src/test/java` 和 `src/test/resources` 中实际使用的目录。`target` 由构建过程生成。

> Spring Boot 可执行 JAR 项目使用默认配置时：
>
> - 静态资源可放在 `src/main/resources/static`，
> - 页面模板可放在 `src/main/resources/templates`，
> - 应用配置文件通常直接放在 `src/main/resources`，
> - Web 资源在`src/main/webapp`，该目录适用于 WAR 打包。使用 JAR 打包时不应依赖此目录。

## 构建生命周期

构建生命周期是一组有序的构建阶段。每个阶段称为一个 phase，表示构建过程中的一个步骤。

Maven 内置三套生命周期：

- `default`：处理项目的编译、测试、打包、安装和部署。
- `clean`：清理上一次构建生成的文件。
- `site`：生成和发布项目站点文档。

### default 生命周期的常用阶段

1. `validate`：验证项目结构是否正确，必要信息是否完整。
2. `process-resources`：复制并处理主体资源文件，使其进入构建输出目录。
3. `compile`：编译主体源码。
4. `process-test-resources`：复制并处理测试资源文件。
5. `test-compile`：编译测试源码。
6. `test`：运行单元测试。
7. `package`：按照项目的打包方式生成 JAR、WAR 等构件。
8. `verify`：检查构建结果，验证构件是否满足质量要求。
9. `install`：将构件安装到本地仓库，供本机其他项目使用。
10. `deploy`：将构件发布到配置的远程仓库，供其他开发者和项目使用。

执行某个阶段时，Maven 会依次执行同一生命周期中位于它之前的阶段以及该阶段。例如，执行 `mvn package` 会运行 `default` 生命周期中从 `validate` 到 `package` 的相关阶段。

以下命令先执行 `clean` 生命周期，再执行 `default` 生命周期直到 `package` 阶段：

```bash
mvn clean package
```

生成的构件位于 `target` 目录。该命令不会将构件安装到本地仓库。

### 生命周期与插件目标

生命周期阶段负责定义构建顺序，插件目标负责完成具体工作。阶段可以绑定一个或多个插件目标。

`jar` 打包方式下的常见默认绑定包括：

- `process-resources` 阶段执行 `resources:resources`，处理主体资源。
- `compile` 阶段执行 `compiler:compile`，编译主体源码。
- `test` 阶段执行 `surefire:test`，运行单元测试。
- `package` 阶段执行 `jar:jar`，生成 JAR 构件。

不同打包方式可以绑定不同的插件目标。项目也可以在 `pom.xml` 中配置插件，并将插件目标绑定到指定阶段。

## 仓库

构件是 Maven 仓库中发布和获取的文件单元，常见形式包括 JAR、WAR 和 POM 文件。

项目在 `pom.xml` 的 `<dependencies>` 中声明依赖：

```xml
<dependencies>
    <dependency>
        <groupId>com.example</groupId>
        <artifactId>demo-util</artifactId>
        <version>1.0.0</version>
    </dependency>
</dependencies>
```

Maven 根据依赖坐标获取构件，并根据依赖的 POM 继续解析传递依赖。

### 仓库类型

- **本地仓库**：保存从远程仓库下载的构件，以及通过 `mvn install` 安装的本机构件。默认位置为 `${user.home}/.m2/repository`，可以在 `settings.xml` 中通过 `<localRepository>` 修改。
- **中央仓库**：Maven 默认配置的远程仓库，地址为 `https://repo.maven.apache.org/maven2/`。
- **其他远程仓库**：项目或用户额外配置的构件仓库，用于获取中央仓库之外的构件。
- **私有仓库**：由组织自行管理的远程仓库，可以代理和缓存其他远程仓库，也可以托管内部构件。

Maven 获取依赖时，先检查本地仓库。本地不存在所需构件时，再从配置的远程仓库下载，并保存到本地仓库供后续构建使用。

`mvn install` 将当前项目的构件安装到本地仓库，`mvn deploy` 将构件发布到 `<distributionManagement>` 配置的远程仓库。

## 多模块构建

### POM 继承

子项目通过 `<parent>` 声明父 POM，继承其中可继承的配置。父 POM 常用于统一维护属性、依赖版本和插件配置。

父 POM 的 `<dependencyManagement>` 用于集中管理依赖版本等约束，不会自动将依赖加入子项目。子项目仍需在 `<dependencies>` 中声明实际使用的依赖，声明时可以省略已由 `<dependencyManagement>` 管理的版本。

子 POM 可以使用 `<relativePath>` 指定本地父 POM 的查找位置。未指定时，Maven 默认检查 `../pom.xml`。本地文件无法按坐标匹配父 POM 时，Maven 会从仓库解析父 POM。

### 多模块构建

多模块构建通过聚合项目组织一组模块。聚合项目的 `<packaging>` 为 `pom`，并通过 `<modules>` 列出模块：

```xml
<packaging>pom</packaging>
<modules>
    <module>demo-common</module>
    <module>demo-service</module>
    <module>demo-web</module>
</modules>
```

模块值通常是相对于聚合项目目录的模块目录，也可以指向模块的 POM 文件。在聚合项目上执行构建命令时，Maven 会构建列入的模块，并根据模块之间的依赖关系确定构建顺序。

POM 继承与多模块聚合是两种独立关系：

- 继承用于复用父 POM 中的配置。
- 聚合用于统一构建一组模块。
- 一个项目可以同时是父项目和聚合项目，也可以只承担其中一种角色。
