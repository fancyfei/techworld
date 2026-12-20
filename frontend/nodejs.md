# Node.js 架构与工作机制

Node.js 是基于 Chrome V8 引擎的 JavaScript 运行时。它在 V8 之上提供文件、网络、进程等系统能力，让 JavaScript 脱离浏览器，运行在服务器、桌面与命令行中。

而且，Node.js 也是前端工具链的底层底座，如`npm`、`Webpack`、`ESLint`，都运行在 Node.js 之上。

## Node.js 的定位

### 定义

Node.js 是运行时，语言是 JavaScript，语法由 ECMAScript 规范定义；V8 是执行引擎；Node.js 在 V8 之上补齐系统能力。

> Chrome 和 Node.js 都用 V8，差别只在宿主 API：浏览器提供 DOM 与 BOM，Node.js 提供文件、网络、进程接口。

### 发展

- 2009 年：Ryan Dahl 创立 Node.js。利用 V8 的高性能和事件驱动思想，解决传统服务器的同步阻塞模型在高并发下效率问题。
- 2010 年：npm 发布，模块的发布与安装成本大幅下降。
- 此后：形成 Current 与 LTS 双轨发布节奏，偶数大版本进入长期支持。

## 分层架构

![arch](node_arch.png)

运行时按职责分为四块：

1. **应用层**：用户代码与核心模块（`fs`、`http` 等）。
2. **V8**：执行 JavaScript，同时充当 JS 与 C++ 之间的双向桥梁。
3. **绑定层（Node API）**：把 JS 调用转成 C++ 实现，并向下发起系统调用。
4. **Libuv**：事件队列、事件循环与线程池。

### V8

V8 承担两件事。

- 执行 JavaScript，通过即时编译把代码编译为机器码。
- 桥接 JS 与 C++：JS 调用 C++ 模块、底层回调 JS，都经 V8 完成。JS 能使用文件、网络这些原生不具备的能力，依赖这套机制。

### Libuv

Libuv 用 C 语言编写，是 Node.js 的异步 I/O 引擎。

- **驱动事件循环**：Node.js 的中央调度器。
- **抹平操作系统差异**：网络 I/O 统一封装各平台的多路复用接口，Linux 的 epoll、macOS 的 kqueue、Windows 的 IOCP。
- **提供系统级功能**：异步 TCP/UDP、文件系统、DNS、定时器、子进程、线程池。

> 网络 I/O 由操作系统的多路复用机制直接承载，不占用线程池。文件系统、DNS 等操作系统不提供异步接口的操作，由线程池承接。

### 周边第三方库

| 库      | 职责                             |
| ------- | -------------------------------- |
| llhttp  | HTTP 协议解析（旧版为 http_parser） |
| c-ares  | 异步 DNS 解析                    |
| nghttp2 | HTTP/2 协议                      |
| zlib    | 压缩与解压                       |
| OpenSSL | 加密与解密                       |

这些库与 Libuv 一样，经绑定层挂接进运行时，对上层透明。

## 设计思想

### 事件循环

程序发起 I/O 时只登记一个回调，执行线程立即返回去执行其他代码。I/O 完成后由系统通知，事件循环取出对应回调执行。回调中往往又发起新的 I/O、注册新的回调，驱动下一轮循环。

编程模型随之变化：不书写流程，而是注册对事件的响应。

### 非阻塞 I/O

I/O 操作不占住执行线程，请求一经发出，程序立即继续执行。三个文件同时读取，总耗时取决于最慢的那个，而不是三者之和。

```javascript
const fs = require('fs');

fs.readFile('a.txt', (err, data) => console.log('a 完成'));
fs.readFile('b.txt', (err, data) => console.log('b 完成'));
fs.readFile('c.txt', (err, data) => console.log('c 完成'));

console.log('同步代码最先执行');
```

三次调用立即返回，同步代码最先打印，三个回调按完成先后执行。

### 模块化

核心能力以模块形式组织，按需加载。每个文件天然是一个模块，通过 `require` 或 `import` 引入依赖，全局空间保持干净。CommonJS 与 ESM 两套规范 Node.js 同时支持。

核心模块有：

| 模块            | 职责                       |
| --------------- | -------------------------- |
| fs              | 文件系统读写               |
| net / http      | TCP 通信与 HTTP 服务       |
| events          | 事件发布订阅机制           |
| stream          | 流式数据处理               |
| timers          | setTimeout / setInterval   |
| path / os / util | 路径、系统信息、工具函数   |

### 异步编程模型

异步执行是常态，组织异步代码的方式经历三个层次。

- **回调函数**：早期的标准写法，异步操作完成时执行，是事件循环投递结果的载体。多层嵌套形成回调地狱，错误处理逐层分散。
- **Promise**：把一次异步操作封装为对象，以状态描述结果，支持链式组合。
- **async/await**：基于 Promise 的语法糖，让异步代码以同步顺序书写，错误用 try/catch 统一捕获。

### 并发模型

Node.js 的并发由单线程事件循环 + 操作系统 I/O 多路复用 + libuv 线程池共同支撑，并在需要多核算力时提供多进程/多线程扩展：

- 单线程事件循环 + I/O 多路复用 主线程跑 JS，网络等 I/O 交由 epoll / kqueue / IOCP 监听，就绪后回调入队。
- libuv 线程池，C 层维护默认大小为 4（可设 UV_THREADPOOL_SIZE）的工作线程。
- 多进程（child_process / cluster），启动多个独立 Node.js 进程，各自拥有独立 V8 实例与内存空间，利用多核 CPU。
- 工作线程（worker_threads），在同一进程内开启多个 JS 线程，支持 MessageChannel 或 SharedArrayBuffer 共享内存。

JS 代码始终在一个线程上执行，没有线程切换开销，也不需要锁。高并发依赖的不是多线程，而是一个线程承接大量连接，连接数不随线程数线性膨胀。

这套模型适合 I/O 密集型应用。CPU 密集的计算会阻塞事件循环。

## 生态

| 领域     | 代表项目                  | 说明                                                       |
| -------- | ------------------------- | ---------------------------------------------------------- |
| 包管理   | npm                       | 模块发布、安装与版本管理                                   |
| Web 框架 | Express、Koa、NestJS      | Express 应用最广，Koa 以洋葱模型中间件著称，NestJS 面向企业级后端架构 |
| 构建工具 | Webpack、Vite、Babel、ESLint | 前端工程化底座，构建与检查都运行在 Node.js 之上           |
| 全栈同构 | Next.js、Nuxt             | 服务端渲染与同构应用                                       |
| 桌面     | Electron                  | 基于 Node.js 与 Chromium，VS Code、Slack 采用              |
| 实时通信 | Socket.io                 | 长连接与事件推送                                           |

社区也涌现了 **Deno**，Go 语言编写，主打安全优先、原生 TypeScript、贴近 Web 标准。还有 **Bun**，基于 JavaScriptCore 引擎、Zig 编写，主打启动速度、执行性能以及一体化开发工具链，旨在减少前端/全栈工程中拼凑大量独立工具的复杂度。
