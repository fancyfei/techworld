# Java 生态的复杂与繁荣

Java 生态是围绕语言、运行时和类库形成的平台，各自遵循顶层规范。

![spec](java_eco_spec.png)

- **Java 语言**规定语法、类型和编程规则。
- **Java SE**定义标准 API、语言规范和 JVM 规范等平台契约。
- **JVM**是执行字节码的运行时，负责内存管理、垃圾回收、线程和即时编译。
- **JDK**面向开发者，包含编译器、运行时、标准类库及诊断、打包工具。
- **OpenJDK**是 Java SE 的开源实现项目，也是多数 JDK 发行版的上游。同样都是Oracle主导。

按职责划分，Java 生态可以分为运行时、工程工具、应用框架、基础库、分布式组件和行业方案。各层通过接口与依赖组合成完整应用。

## 运行时底座

### JDK 版本与发行版

LTS 表示厂商为特定 JDK 版本提供较长周期的维护。截至 2026 年，JDK 25 是最新 LTS；JDK 21 因虚拟线程等能力成为重要升级节点；JDK 17 是 Spring Boot 3 及后续代际的重要兼容基线；Java 8 仍承载大量存量系统。

OpenJDK 提供上游源码，实际安装的是具体发行版：

- **Eclipse Temurin**：Adoptium 社区构建，覆盖常见操作系统和架构。
- **Amazon Corretto**：由 AWS 维护，可用于云端和本地环境。
- **Oracle JDK**：提供 Oracle 的构建、许可与商业支持体系。
- **Alibaba Dragonwell、Tencent Kona**：分别由阿里和腾讯维护，包含面向自身业务需求的增强。

发行版关注点还涉及许可证、更新周期、支持平台和容器镜像。

### JVM 能力与多语言

JVM 通过内存管理、GC、JIT 和线程机制支撑应用运行。JFR、JMC、转储和诊断命令构成运行时观测基础。Java 21 的虚拟线程降低了阻塞任务的线程成本，Spring 等上层框架可以直接利用这项能力，数据库连接池和下游容量仍按原有方式管理。

JVM 也承载其他语言：

- **Kotlin**：与 Java 互操作性较好，常见于 Android 和 Spring 服务端开发。
- **Scala**：融合面向对象与函数式编程，在 Spark、Kafka 等数据生态中常见。
- **Groovy**：支持动态特性和 DSL，常见于 Gradle、Spock 和 Jenkins Pipeline。
- **Clojure**：JVM 上的 Lisp 方言，强调不可变数据和函数式编程。

## 工程化主线

Maven 和 Gradle 负责依赖解析、编译、测试、打包与发布。

- Maven 以 POM、坐标和标准生命周期组织工程；
- Gradle 以任务图为核心，支持增量构建和构建缓存，在 Android 与复杂定制构建中常见。

Maven Central 是公共构件仓库，Gradle 等工具也能使用其中的依赖。`mvnw`、`gradlew` 可以固定团队的构建工具版本。

IDE 方面：

- IntelliJ IDEA 提供完整的 Java 导航、重构、调试和框架支持；
- VS Code 通过扩展支持多语言混合开发；
- Eclipse 仍见于 Jakarta EE、存量项目和特定工具链。

常用辅助组件包括：

- **Lombok**：在编译期生成样板代码。
- **MapStruct**：生成对象映射实现。
- **Checkstyle**：检查编码规范。
- **SpotBugs**：从字节码中发现潜在缺陷。
- **SonarQube**：持续汇总质量、重复代码和安全问题。

## Spring 技术版图

### 应用组装

Spring Framework 以 IoC 管理对象及依赖，以 AOP 承载事务、安全等横切能力。

Spring Boot 在此基础上提供 Starter、自动配置、外部化配置和内嵌服务器，将框架与类库组装为可独立运行的应用。

Spring 的核心价值也体现在项目组合。Web、数据、安全、批处理和分布式能力采用一致的编程模型，并共享配置、测试和观测体系。Starter 按实际能力引入，配置与密钥由环境注入，Actuator 只暴露必要端点并接入访问控制。

### Web 组件

- **Spring MVC**：基于 Servlet 模型，适合常规模块化业务和同步调用。
- **Spring WebFlux**：基于 Reactor 提供响应式 Web 编程模型，面向非阻塞数据流。

虚拟线程可以承载 Spring MVC 中的阻塞任务，WebFlux 则保留事件驱动和背压模型。两者是不同的并发路线。

### 企业应用组件

- **Spring Data**：为关系数据库、Redis、MongoDB 等提供统一的数据访问抽象。
- **Spring Security**：处理认证、授权、安全防护及 OAuth 等标准协议集成。
- **Spring Actuator**：暴露健康检查、指标和运行时管理端点。
- **Micrometer**：提供指标门面，可对接 Prometheus 等监控系统。
- **Spring Batch**：处理批量读写、分块处理和批任务恢复。
- **Spring Integration**：基于企业集成模式连接文件、消息和外部系统。
- **Spring Modulith**：划分并验证模块化单体的边界，提供模块测试和文档支持。

Spring Cloud 将这套编程模型延伸到服务发现、配置、网关和容错。

另外还有 Spring AI 则提供模型、向量存储、工具调用等 AI 集成抽象。

## 业务应用的组成

### Web 运行层

Tomcat、Jetty、Undertow 是 Servlet 容器，可以承载 Spring MVC 等 Web 应用。

Netty 是常用的异步事件驱动网络框架，为 WebFlux、RPC、网关和中间件提供底层通信能力。

Spring 之外，常见路线包括：

- **Jakarta EE**：提供企业应用规范族，WildFly、Open Liberty、Payara 等是兼容实现；MicroProfile 补充微服务所需规范。Servlet 容器只实现了 Web 层的核心规范
- **Quarkus**：强调容器部署、构建期处理和 GraalVM Native Image 集成。
- **Micronaut**：在编译期处理依赖注入和 AOP 元数据，减少运行时处理。
- **Vert.x**：提供事件驱动工具集，适合异步网络应用，它基于 Netty 构建。

### 数据访问

两个大的分支：

- JPA/Hibernate 以实体和对象关系映射为中心，Spring Data JPA 进一步提供 Repository 抽象。
- MyBatis 由开发者控制 SQL，框架负责参数绑定和结果映射；MyBatis-Plus 增加通用 CRUD、条件构造和分页能力。

数据访问链路上的工具还包含：

- **HikariCP、Druid**：复用数据库连接；Druid 同时提供监控和统计功能。
- **Flyway、Liquibase**：将数据库结构和基础数据变更纳入版本管理。

#### 分库分表

分库将数据分散到多个数据库实例，分表将单表拆分为多张表，两者可以组合使用。

- **ShardingSphere-JDBC**：嵌入应用，在 JDBC 层完成 SQL 解析、分片路由、改写和结果归并，并提供读写分离等能力。
- **ShardingSphere-Proxy**：独立中间件，以独立代理接入应用，对业务代码透明，可服务不同语言。
- **MyCat**：独立中间件，提供数据库代理和分片能力，主要见于存量系统。

TiDB、OceanBase 等分布式数据库从数据库层提供水平扩展，完全可以不需要考虑分库分表。

### 高频基础库

- **Jackson**：处理 JSON，是 Spring 应用中的常见序列化组件。
- **Protobuf**：通过 Schema 定义跨语言二进制数据结构，常用于 gRPC 和消息通信。
- **Guava、Apache Commons**：补充集合、字符串、I/O 等通用能力。
- **Hutool**：集中封装国内业务开发中常见的工具方法。
- **SLF4J、Logback**：前者提供日志门面，后者提供日志实现；Log4j2 是另一种常见实现。
- **Caffeine**：提供 JVM 本地缓存。
- **Lettuce、Redisson**：访问 Redis；Redisson 还提供分布式锁、对象和集合等高层抽象。

### 测试

JUnit 提供测试编程模型和运行平台，Mockito 用于替代协作者，AssertJ 提供流式断言。

Testcontainers 通过容器启动真实数据库和中间件，验证 SQL、驱动及框架集成。

测试按单元与集成分层：前者覆盖业务规则，后者覆盖真实基础设施，完整应用上下文只用于必要的端到端验证。

### 生产观测

生产观测由多类组件协作：

- OpenTelemetry 统一指标、日志和追踪的埋点与传输；
- SkyWalking 提供服务拓扑和链路分析；
- JFR 记录 JVM 的 GC、线程、锁和 I/O 事件；
- Arthas 用于查看运行中进程的类、方法调用和线程状态。

## 分布式协作体系

### 通信与服务治理

REST 通常使用 HTTP 和 JSON，OpenAPI 用于描述接口契约。gRPC 使用 Protobuf 定义跨语言接口，支持流式通信。

服务治理覆盖服务发现、配置、负载均衡、超时、重试、熔断、限流和链路追踪。常见组件分工如下：

- **Spring Cloud**：提供分布式编程抽象及配套项目。
- **Spring Cloud Gateway**：承担路由、过滤和 API 入口。
- **OpenFeign**：通过接口声明 HTTP 调用。
- **Resilience4j**：提供熔断、限流、重试和隔离。
- **Nacos**：提供服务发现和动态配置。
- **Sentinel**：提供流量控制、熔断降级和系统保护。

Dubbo 将 RPC 与服务发现、路由和治理能力结合，在以 Java 为主的内部系统中常见。围绕 Dubbo 生态，常见分工如下：

- Dubbo Admin / 治理控制台：提供服务查询、元数据查看、路由规则配置与流量治理可视化管理。
- 注册中心（如 Nacos / ZooKeeper）：配合 Dubbo 完成服务注册与发现、地址推送及配置管理。
- Triple / HTTP 协议层：支持多语言互通与云原生网关/代理接入，弥补传统私有 RPC 协议的跨语言边界。

远程调用统一设置超时，重试只用于幂等操作，并配置退避策略与次数上限；调用链使用统一追踪标识，便于定位跨服务故障。

### 缓存组件

缓存分为 JVM 本地缓存和跨实例共享缓存。常见组件包括：

- **Caffeine**：Google 开源组件，提供的高性能本地缓存，支持容量和过期策略，适合保存进程内的短期热点数据。
- **Ehcache**：开源组件，提供堆内、堆外及磁盘缓存能力，也常见于 Hibernate 二级缓存集成。
- **Redis**：独立中间件，提供跨实例共享的键值与多种数据结构，常用于业务缓存、会话和计数等场景。
- **Memcached**：独立中间件，提供简单的分布式键值缓存，适合纯缓存需求，也见于存量系统。
- **Spring Cache**：通过注解抽象缓存操作，可接入 Caffeine、Redis 等底层实现。

多级缓存通常由 Caffeine 保存短期热点数据、Redis 共享跨实例数据，数据库继续承担权威数据源职责。

### 消息与一致性

常见的消息中间件：

- Kafka 以分布式日志为核心，适合事件流、日志回放和数据管道。
- RabbitMQ 提供灵活的交换机和路由模型，常用于业务异步任务。
- RocketMQ 阿里开源产品，在国内业务系统中常见，覆盖顺序、延迟和事务消息。

跨服务一致性通常组合本地消息表、Transactional Outbox、消费幂等、对账和补偿。

Seata 提供分布式事务协调，适用于需要统一事务协调的系统。

周边组件还包括：

- Elasticsearch 的全文检索与聚合分析。
- Quartz 的应用内调度。
- XXL-JOB 的分布式任务管理。
- 以及 Flowable、Camunda 的 BPMN 工作流管理。
- Drools，最成熟的开源规则引擎之一，支持 ReteOO/Phreak 算法、DRL 规则语言与复杂事件处理。

## 生态的场景延伸

### 云原生交付

Maven / Gradle 负责编译与依赖管理，Dockerfile 多阶段构建、Buildpacks 或 Jib 生成分层容器镜像并推送至镜像仓库。

可执行 JAR 和容器镜像是常见交付单元，Kubernetes 负责工作负载编排。

云原生与 Serverless 场景下，常见的优化技术：

- Spring AOT 将部分应用处理前移到构建期。
- GraalVM Native Image 将应用预编译为本地可执行文件，面向快速启动和弹性运行。
- CRaC 通过检查点与恢复减少重复初始化。
- Project Leyden 则沿标准 JVM 路线改进启动和预热。

容器内存设置应同时覆盖堆、元空间、线程栈和直接内存。Native Image 上线前需验证反射、动态代理、资源加载及诊断链路。

### 大数据

Java生态中，大数据组件有：

- Spark 提供通用分布式计算。
- Flink 以有状态流处理为核心。

Java 和 Scala 常用于引擎、连接器、UDF 与作业开发，并与 Kafka、数据湖和数据仓库组合。

### AI 方面

- Spring AI 提供 `ChatClient`、结构化输出、RAG Advisors、工具调用及 MCP 支持。
- LangChain4j 提供声明式 `AiServices` 接口抽象、工具调用与 RAG 组件拼装。
- AgentScope 面向智能体协作与流程编排，用在复杂 Agent 状态与多角色交互场景。

但主战场是 Python ，Java 在这类系统中主要承担业务编排、权限、数据访问和推理服务集成。

### 客户端

Android 使用 ART 运行 DEX 字节码，Java 和 Kotlin 源码需要经过 Android 构建链处理，并非直接运行在标准 JVM 上。

JavaFX 用于跨平台桌面应用。

Swing 仍存在于企业内部程序和存量工具软件中。

