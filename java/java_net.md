# Java 网络体系

## 1. Java 网络开发要解决的三个问题

Java 网络开发围绕三个问题展开：建立连接、传输数据、管理连接生命周期。

JDK 提供了从底层 Socket 到上层 HTTP 客户端的完整 API：直接使用 `Socket`、`ServerSocket`、`DatagramSocket` 操作 TCP 和 UDP；使用 `HttpClient` 或 Apache HttpClient、OkHttp 等客户端发送 HTTP 请求；使用 Netty 等网络框架处理高并发连接、自定义协议和长连接通信。

这些 API 的差异体现在协议层次、连接管理方式、线程模型和功能范围。

本文介绍 Java 网络体系的分层结构、核心网络 API、基于 BIO/NIO 构建的网络组件，以及实际项目中的客户端选型。BIO、NIO 自身的原理不在本文范围内。

## 2. Java 网络体系

### 2.1 网络分层

Java 网络通信不是由 Java API 独立完成的。Java 提供编程接口，JVM、操作系统网络栈和底层网络设备共同完成实际的数据收发。

![java_net_api_layer](java_net_api_layer.png)

这是逻辑分层，不代表每个请求都经过一条固定的调用链。

各层的职责：

- **Socket**：应用程序访问网络通信能力的抽象。
- **TCP**：可靠、有序的字节流传输。
- **UDP**：数据报传输。
- **IP**：网络寻址与数据包转发。
- **HTTP**：请求、响应、方法、状态码和头部等应用层语义。
- **TLS**：通信加密、完整性保护和身份认证。
- **NIO**：Java 的非阻塞 I/O、通道、缓冲区 API，属于编程接口，不是网络协议。

### 2.2 Java 网络 API 体系

Java 网络体系按抽象程度分为三个层次：

1. **基础网络 API**：解决地址、连接、数据读写等底层通信问题。
2. **网络组件**：封装连接管理、事件调度、协议编解码和请求执行。
3. **应用通信框架**：将 HTTP、WebSocket、RPC 等通信能力组织为业务开发接口。

| 分类            | 代表 API 或组件                                    | 核心职责                       |
| --------------- | -------------------------------------------------- | ------------------------------ |
| 地址与名称解析  | `InetAddress`、`InetSocketAddress`                 | 主机名、IP 地址、端口          |
| TCP 通信        | `Socket`、`ServerSocket`                           | TCP 客户端与服务端             |
| UDP 通信        | `DatagramSocket`、`DatagramPacket`                 | UDP 数据报收发                 |
| 通道与选择器    | `SocketChannel`、`ServerSocketChannel`、`Selector` | 非阻塞网络 I/O                 |
| HTTP 客户端     | `java.net.http.HttpClient`                         | HTTP 请求与响应                |
| 安全通信        | `SSLContext`、`SSLSocket`（JSSE）                  | TLS 加密和证书验证             |
| 网络框架        | Netty                                              | 连接管理、事件处理、协议编解码 |
| HTTP 客户端实现 | Apache HttpClient、OkHttp                          | 连接复用、请求执行             |
| Web 服务端      | Tomcat、Jetty、Undertow                            | HTTP 协议处理与请求接入        |
| 应用框架        | Spring MVC、Spring WebFlux                         | 请求分发与业务接入             |

基础 API 提供能力，网络组件封装通用机制，应用框架组织业务接口。三者是不同层次的抽象，不是相互替代的关系。

## 3. 网络地址与名称解析

网络通信首先需要确定目标。Java 使用 `InetAddress`、`InetSocketAddress`、`URI` 和 `URL` 表达不同层次的地址信息。

### 3.1 InetAddress

`InetAddress` 表示 IP 地址，并提供主机名解析能力。

```
InetAddress address = InetAddress.getByName("example.com");
```

一个域名可能对应多个 IP 地址，也可能同时具有 IPv4 和 IPv6 地址。名称解析成功只说明域名可解析，端口是否可连接、服务是否可用，要到连接阶段才能确定。

名称解析受 JDK、操作系统及名称服务缓存影响，可能产生网络延迟和缓存行为，不能视为内存级操作。

### 3.2 InetSocketAddress

`InetSocketAddress` 表示网络端点，由 IP 地址（或主机名）和端口组成。

```
InetSocketAddress remote =
        new InetSocketAddress("example.com", 8080);
```

它常用于 Socket 连接、服务端绑定和通道注册。

服务端绑定 `0.0.0.0` 表示监听所有 IPv4 网络接口。该地址只用于监听，不能作为远程连接的目标地址。

### 3.3 URI 与 URL

`URI` 用于标识和解析资源标识符，`URL` 在 `URI` 之上提供资源定位能力。

主流 HTTP 客户端使用 `URI` 描述请求目标，再由客户端完成连接和请求发送。

URI 合法只保证语法正确；域名是否存在、网络是否可达，要到网络访问阶段才能确定。地址解析与网络访问是两个独立阶段。

## 4. Java 核心网络 API

### 4.1 Socket：TCP 与 UDP

`Socket` 是 TCP 客户端的基础 API，负责建立连接，并通过输入流和输出流收发数据。

`ServerSocket` 监听端口并接收客户端连接，每次 `accept()` 返回一个新的 `Socket`，用于与对应客户端通信。

TCP 传输的是有序字节流，不保留应用程序每次写入的消息边界。自定义 TCP 协议必须自行定义消息边界，常见方式包括固定长度、分隔符和长度字段。

`DatagramSocket` 和 `DatagramPacket` 用于 UDP 数据报收发。UDP 不保证数据到达和传输顺序，适用于数据报通信、局域网发现、部分实时数据传输等场景；需要可靠传输时，由应用协议自行实现确认、重传和排序，或者改用可靠传输协议。

### 4.2 NIO 网络 API

Java NIO 提供面向网络的通道和选择器 API。

| API                   | 核心职责                      |
| --------------------- | ----------------------------- |
| `SocketChannel`       | TCP 客户端或已连接的 TCP 通道 |
| `ServerSocketChannel` | TCP 服务端监听通道            |
| `DatagramChannel`     | UDP 数据报通道                |
| `Selector`            | 管理多个通道的可选择 I/O 事件 |
| `SelectionKey`        | 表示通道注册关系与关注事件    |
| `ByteBuffer`          | 管理网络数据读写缓冲区        |

`DatagramChannel` 将 UDP 通信纳入 NIO 通道体系，可以配合 `Selector` 使用。

NIO 为构建事件驱动网络组件提供了基础，但连接状态、消息边界、写缓冲区、背压和异常处理仍需应用或框架管理。背压（backpressure）指下游处理速度跟不上上游数据到达速度时向上游施加的限速机制，缺少背压会导致缓冲区持续增长直至内存耗尽。

### 4.3 HTTP 客户端：JDK HttpClient

JDK 11 起，`java.net.http.HttpClient` 提供标准 HTTP 客户端能力，支持 HTTP/1.1、HTTP/2、同步请求、异步请求及 WebSocket 客户端功能。

| API              | 核心职责                     |
| ---------------- | ---------------------------- |
| `HttpClient`     | 客户端配置与请求发送         |
| `HttpRequest`    | 请求 URI、方法、头部和请求体 |
| `HttpResponse`   | 响应状态码、头部和响应体     |
| `BodyPublishers` | 生成请求体                   |
| `BodyHandlers`   | 定义响应体的接收方式         |
| `WebSocket`      | WebSocket 客户端通信         |

`HttpClient` 只负责 HTTP 传输，不做对象序列化。JSON 的序列化和反序列化通常配合 Jackson、Gson 等工具完成。

第三方客户端（Apache HttpClient、OkHttp）和 Spring 的客户端抽象（`RestClient`、`WebClient`、OpenFeign）见 5.3。

### 4.4 TLS：JSSE 与 SSLContext

Java 通过 JSSE（Java Secure Socket Extension）提供 TLS 安全通信能力。

| API                | 核心职责                         |
| ------------------ | -------------------------------- |
| `SSLContext`       | 创建和配置 TLS 通信环境          |
| `SSLSocket`        | 基于 Socket 进行 TLS 通信        |
| `SSLSocketFactory` | 创建安全 Socket                  |
| `KeyManager`       | 提供本地身份认证所需的密钥和证书 |
| `TrustManager`     | 判断对端证书是否可信             |

HTTPS 是 HTTP 在 TLS 保护下进行的通信。证书信任与客户端身份认证是两个不同的问题：前者验证服务端身份，后者让服务端验证客户端身份。

自定义 TLS 配置必须保留证书链校验和主机名验证。信任所有证书或关闭主机名验证会使连接失去对中间人攻击的防护，只允许出现在本地调试场景。

### 4.5 WebSocket

WebSocket 在完成握手后建立持久的双向通信连接，适用于实时推送、消息通知、在线协作等场景。

JDK 11 起提供标准 WebSocket 客户端 API，核心接口包括 `WebSocket`、`WebSocket.Builder` 和 `WebSocket.Listener`。

WebSocket 只提供通信通道；心跳、断线重连、身份认证、消息去重和业务可靠性需要应用自行实现。

## 5. 网络组件与客户端选型

### 5.1 Netty

Netty 是构建网络应用的通用框架，常用于自定义 TCP 协议、RPC、消息网关、游戏通信和长连接推送。它将底层 I/O、连接生命周期、事件调度、协议编解码和业务处理组织为统一的框架模型。

主要组件：

| 组件              | 核心职责                  |
| ----------------- | ------------------------- |
| `Bootstrap`       | 客户端启动配置            |
| `ServerBootstrap` | 服务端启动配置            |
| `Channel`         | 网络连接及其 I/O 操作抽象 |
| `EventLoop`       | I/O 事件和任务调度        |
| `ChannelPipeline` | 管理入站、出站处理器      |
| `ChannelHandler`  | 处理连接事件、数据和异常  |
| `ByteBuf`         | 网络数据缓冲区            |

Netty 的价值在于提供了完整的网络编程抽象，而不是简单封装 NIO（默认基于 NIO，也可切换 epoll、kqueue 等本地传输）。使用 Netty 仍需正确处理协议边界、资源生命周期、业务线程调度和背压。

### 5.2 HTTP 服务端组件

Java HTTP 服务端通常不直接使用原始 `ServerSocket` 编写，而是使用专门的服务端组件：

- **JDK HttpServer**：轻量级 HTTP 服务端，适合简单服务、工具和本地调试。
- **Tomcat、Jetty、Undertow**：负责 HTTP 协议处理、连接管理和请求接入。
- **Spring MVC**：通过 `DispatcherServlet` 分发 HTTP 请求，组织控制器和业务处理。
- **Spring WebFlux**：响应式 Web 处理模型，可运行在 Reactor Netty 等服务器上。

典型的 Spring MVC 请求链路：

客户端 -> TCP / TLS -> Web 服务器与 Servlet 容器 -> Filter 链 -> DispatcherServlet -> Controller -> Service / Repository -> HTTP 响应

容器负责网络接入和 HTTP 请求处理，Spring MVC 负责请求分发。业务代码通常不需要自己管理底层 TCP 连接。

### 5.3 客户端选型

Java 项目中常见的网络客户端：

| 客户端                 | 定位               | 适用场景                          |
| ---------------------- | ------------------ | --------------------------------- |
| JDK `HttpClient`       | 标准 HTTP 客户端   | 普通 HTTP/HTTPS、HTTP/2、异步请求 |
| Spring `RestClient`    | 同步 HTTP 客户端   | Spring 项目中的常规业务调用       |
| Spring `WebClient`     | 响应式 HTTP 客户端 | 响应式组合、非阻塞及流式处理      |
| Spring Cloud OpenFeign | 声明式 HTTP 客户端 | 微服务接口调用                    |
| Apache HttpClient      | 第三方 HTTP 客户端 | 需要细粒度控制 HTTP 行为的项目    |
| OkHttp                 | 第三方 HTTP 客户端 | JVM、Android 和 WebSocket 场景    |
| Netty                  | 通用网络框架       | 自定义协议、RPC、长连接和网络服务 |

第三方客户端提供连接复用、请求执行、认证、拦截器等能力，具体功能取决于版本与配置。Spring 的 `RestClient`、`WebClient` 和 OpenFeign 属于更高层的调用抽象，与底层 Socket API 不在同一层次。

选型原则：

- 普通业务接口调用：优先使用成熟 HTTP 客户端。
- 自定义 TCP 协议、长连接服务：使用 Netty。
- 简单的 TCP、UDP 通信：直接使用 JDK 基础 API。
- 需要控制底层协议、连接生命周期或事件处理机制时，才直接使用 Socket 或 NIO。

网络 API 解决的是通信问题本身。超时、重试、连接复用、协议边界、资源释放和业务幂等性，仍需结合具体场景设计。