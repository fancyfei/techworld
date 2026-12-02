# Maven仓库-Nexus的配置使用

Maven 作为 Java 项目管理工具，一方面管理Jar包，另外可以通过插件，做整个项目的开发、打包、测试、部署等一系列管理。

Nuexus3不只是做Maven仓库了，同时也能够支持npm、Docker、YUM、Helm等格式数据的存储和发布，并且能够与Jekins、SonaQube和Eclipse等工具进行集成。

## 仓库配置

安装完成后，就有几个默认的仓库，一般情况够用了。

![type](nexus_respository_type.png)

系统中有三种类型的仓库，不管是Maven，还是npm、Docker都可配置这几类：

- proxy，代理一个已配置的远程仓库，并缓存下载的构件。
- hosted，本地私有的库了，管理公司或团队内部的包。还会再分为 releases 和 snapshots 两个，前者用于稳定版，后者用于开发测试版。并且一般情况下前者都不请允许同版本号覆盖Jar包的。
- group，组合多个 Proxy、Hosted 或其他 Group，通过一个 URL 对外提供内容。

默认安装包含以下 Maven 仓库：

| 仓库              | 类型   | 用途                                 |
| ----------------- | ------ | ------------------------------------ |
| `maven-central`   | Proxy  | 代理中央仓库。                       |
| `maven-releases`  | Hosted | 保存内部发布的 Release 构件。        |
| `maven-snapshots` | Hosted | 保存内部开发的 Snapshot 构件。       |
| `maven-public`    | Group  | 组合上述仓库，为客户端提供统一地址。 |

客户端通常使用 `maven-public` 的地址：

```text
https://nexus.example.com/repository/maven-public/
```

### 创建仓库

在 **Settings → Repository → Repositories** 中可以创建和管理仓库。

通用配置包括：

- **Name**：仓库名称，在同一个 Nexus 实例中必须唯一。
- **Online**：仓库是否提供访问。
- **Blob Store**：保存二进制构件的存储位置，可使用本地 File 或 S3 等已支持的存储类型。
- **Cleanup Policies**：可选的清理策略，用于删除符合条件的构件。

不同类型还需要以下配置：

- **Proxy**
  - **Remote storage**：远程仓库 URL。
  - **Version policy**：根据远程内容选择 `Release`、`Snapshot` 或 `Mixed`。
  - 阿里云公共代理仓库可使用 `https://maven.aliyun.com/repository/public`。
- **Hosted**
  - **Version policy**：区分 Release 和 Snapshot 构件。
  - **Deployment policy**：控制是否允许重复部署。默认的 `Disable redeploy` 禁止重复部署同一构件；`Allow redeploy` 允许覆盖；`Read-only` 禁止部署。
- **Group**
  - **Members**：选择加入 Group 的成员仓库，并调整成员顺序。

Group 按成员列表的顺序查找构件。多个成员包含相同坐标的构件时，成员顺序会影响返回结果。

## 用户权限

安装完成后，默认用户密码是admin/admin123，首次登陆会提示修改密码。

系统中默认的角色和用户都有两种，admin、anonymous，管理员和匿名游客。一般情况可以把匿名访问功能关闭。

仓库的权限有：add:上传权限、browse:浏览权限、delete:删除、edit:编辑、read:读取详细信息。

Nexus 通过三层配置控制访问：

1. **Privilege**：允许执行的具体操作。
2. **Role**：一组 Privilege 的集合。
3. **User**：被分配一个或多个 Role 的账号。

仓库访问权限使用以下形式：

```text
nx-repository-view-{format}-{repository}-{action}
```

发布构件时，通常创建专用账号，并只授予目标 Hosted 仓库所需的权限。管理员账号不用于日常项目发布。

## 项目的Maven仓库

### 配置位置的职责

Maven 的项目配置和用户配置分别承担不同职责：

- **项目 `pom.xml`**：声明项目仓库、插件仓库和构件发布位置，随项目共享。
- **用户 `${user.home}/.m2/settings.xml`**：保存当前用户的 Mirror、认证信息和 Profile。
- **全局 `${maven.home}/conf/settings.xml`**：保存 Maven 安装级别的公共配置。

全局与用户 `settings.xml` 会合并，用户配置优先。POM 仓库与 Settings 仓库属于不同配置来源。

### 使用 Mirror 接入 Nexus

Mirror 将匹配仓库的下载请求重定向到指定 URL。以下配置将所有仓库请求导向 `maven-public`：

```xml
<mirrors>
    <mirror>
        <id>nexus</id>
        <name>Nexus Public Group</name>
        <mirrorOf>*</mirrorOf>
        <url>https://nexus.example.com/repository/maven-public/</url>
    </mirror>
</mirrors>
```

`<mirror>` 必须位于 `settings.xml` 的 `<mirrors>` 中。

`mirrorOf` 的常用写法包括：

- `central`：只匹配 ID 为 `central` 的默认中央仓库。
- `*`：匹配所有仓库。
- `external:*`：匹配除本机地址和 `file://` 仓库之外的远程仓库。
- `*,!repo1`：匹配除 `repo1` 之外的所有仓库。逗号两侧不要添加空格。

一个仓库最多应用一个 Mirror。Maven 不会聚合同一仓库的多个 Mirror，也不会在多个 Mirror 之间依次回退。

配置多个 Mirror 时，匹配规则如下：

1. 先查找 `mirrorOf` 与仓库 ID 完全匹配的 Mirror。
2. 没有完全匹配时，选择第一个符合通配规则的 Mirror 声明。
3. 高级通配规则的匹配结果与 Mirror 在 `settings.xml` 中的声明顺序有关。

使用 `mirrorOf=*` 时，目标 Nexus Group 必须包含或代理项目所需的全部构件。Group 无法提供的构件会导致依赖解析失败，Maven 不会绕过 Mirror 直接访问原仓库。

### 仓库查询顺序

依赖构件先查询本地仓库。本地未命中时，远程仓库 URL 按以下来源顺序参与查询：

1. 有效 Settings：全局 `settings.xml`，然后是用户 `settings.xml`。
2. 本地有效项目 POM：当前 `pom.xml`、各级父 POM，然后是 Super POM。
3. 依赖路径中各构件的有效 POM。

每个来源中，已激活 Profile 内的仓库按 Profile 的生效顺序参与查询。实际下载前先应用 Mirror 配置，因此最终访问地址可能被 Mirror 替换。

### repositories 与 pluginRepositories

两类配置分别控制不同的下载内容：

- `<repositories>`：项目依赖构件。
- `<pluginRepositories>`：Maven 插件及其相关构件。

使用 Nexus 统一管理下载时，两类地址都需要覆盖。

pom.xml中的配置，其中的url是nexus中仓库url。

```xml
<project>
<!--方式1，repo参数-->
  <repositories>
    <repository>
      <id>nexus-central</id>
      <name>my central</name>
      <url>http://xxx:8081/repository/maven-public/</url>
      <releases><enabled>true</enabled></releases>
      <snapshots><enabled>false</enabled></snapshots>
    </repository>
  </repositories>
  <!--... pluginRepositories ...-->
<!--方式2，profile参数-->
  <profiles>
    <profile>
      <id>spring</id>
      <repositories><!--同上--></repositories>
      <!--... pluginRepositories ...-->
    </profile>
  </profiles>
</project>
```

settings.xml的仓库地址，加入镜像结节配置，其中的url是nexus中仓库url。

```xml
<!--方式1，镜像代理，mirrorOf=*情况，最高优先级-->
<mirror>
  <id>nexus-central</id>
  <mirrorOf>central</mirrorOf>
  <name>my central</name>
  <url>http://xxx:8081/repository/maven-public/</url>
</mirror>
<!--方式2，profile参数，最优先-->
<profiles>
  <profile>
    <id>spring</id>
    <repositories><!--同上--></repositories>
    <!--... pluginRepositories ...-->
  </profile>
</profiles>
```

只在 `<profiles>` 中声明 Profile 不会保证其生效。Settings Profile 可以通过 `<activeProfiles>` 激活，也可以在命令行中激活：

```bash
mvn -Pnexus package
```

POM 中也可以声明 `<repositories>` 和 `<pluginRepositories>`，适合需要随项目共享的仓库配置。用户 Mirror、账号和密码仍放在 `settings.xml` 中。

### 检查有效配置

查看合并后的 Settings：

```bash
mvn help:effective-settings
```

查看继承和 Profile 合并后的项目 POM：

```bash
mvn help:effective-pom
```

这两个命令分别用于核对 Mirror、服务器、已激活 Profile，以及项目最终使用的仓库配置。

## 部署自己的Jar包

### 配置

首先需要在setting.xml文件加入server配置认证信息，否则没有权限上传jar。

```xml
<server>
  <id>nexus</id>
  <username>admin</username>
  <password>admin123</password>
</server>
```

再在项目的pom.xml文件中加入distributionManagement。

```xml
<distributionManagement>  
  <repository>    
    <id>nexus</id>    
    <url>http://xxx:8081/repository/maven-releases/</url> 
  </repository>  
  <snapshotRepository>  
    <!--上传快照-->  
    <id>nexus</id>    
    <name>Nexus Snapshot</name>    
    <url>http://xxx:8081/repository/maven-snapshots/</url>  
  </snapshotRepository> 
  <site>   
    <id>nexus</id>    
    <name>Nexus Sites</name>   
    <url>dav:http://xxx:8081/repository/maven-snapshots/</url>  
  </site>
</distributionManagement>
```

`<repository>` 用于 Release 包，`<snapshotRepository>` 用于 Snapshot 包。两个仓库使用相同的 `id` 时，可以共用前面的 `<server>` 认证配置。

### 项目的上传

项目中mvn deploy即可。

Maven 根据项目版本选择目标仓库。例如，`1.0.0` 发布到 Releases，`1.0.0-SNAPSHOT` 发布到 Snapshots。

`<distributionManagement>` 中的 `<site>` 用于发布项目站点，与 JAR 构件发布无关，不需要指向 `maven-snapshots`。

### Jar文件直接上传

使用 `deploy:deploy-file`

```shell
mvn deploy:deploy-file \
-DgroupId=xxx.xxx \
-DartifactId=xxx \
-Dversion=0.0.1 \
-Dpackaging=jar \
-Dfile=D:\xxx.jar \
-Durl=http://xxx:8081/repository/nexus/ \
-DrepositoryId=nexus
```

关键参数包括：

- `-Dfile`：待上传的本地文件。
- `-DgroupId`、`-DartifactId`、`-Dversion`、`-Dpackaging`：构件坐标和打包类型。
- `-Durl`：目标 Hosted 仓库 URL。Release 版本使用 `maven-releases`，Snapshot 版本使用 `maven-snapshots`。
- `-DrepositoryId`：与 `settings.xml` 中 `<server>` 的 `<id>` 对应。

### 通过管理界面上传

在 Nexus 管理界面的 **Upload** 页面选择目标 Hosted 仓库，再填写构件坐标并上传文件。Proxy 用于代理远程内容，Group 用于组合成员内容，两者都不是手工上传的目标仓库。
