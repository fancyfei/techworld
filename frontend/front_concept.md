# 前端开发的核心概念

前端开发主要处理浏览器中的页面结构、视觉样式、用户交互和数据展示。随着应用规模扩大，还需要组织界面职责、拆分模块、管理依赖，并处理异步任务和状态变化。

## 前端开发的范围

### 1 三剑客

HTML、CSS 和 JavaScript 分别承担结构、样式和行为：

- **HTML** 定义页面包含的内容及其结构，例如标题、表单、按钮和图片。
- **CSS** 控制布局、颜色、字体、动画和不同屏幕尺寸下的呈现方式。
- **JavaScript** 响应用户操作，修改页面内容，处理数据，并调用浏览器提供的 API。

三者共同构成浏览器端应用的基础。框架和构建工具可以改变编写方式，但最终仍由浏览器处理 HTML、CSS 和 JavaScript。

### 2 DOM

DOM（Document Object Model，文档对象模型）把文档表示为可由 JavaScript 操作的对象结构。通过 DOM API，可以查询元素、修改文本和属性、调整样式，以及创建或删除节点。

### 3 事件

浏览器通过事件报告用户操作和系统状态，例如点击、输入、提交表单和页面加载完成。`addEventListener()` 用于注册事件监听器：

```js
const button = document.querySelector("#save");

button.addEventListener("click", () => {
  console.log("保存按钮被点击");
});
```

事件监听器把用户操作与业务逻辑连接起来。业务逻辑执行后，再通过 DOM 更新界面。

### 3 网络请求

浏览器通常通过 HTTP 获取 HTML、CSS、JavaScript、图片和接口数据。`fetch()` 可以请求接口，并在不重新加载整个页面的情况下更新局部内容。

### 4 页面渲染

页面渲染是浏览器把文档结构和样式转换为屏幕像素的过程。DOM 内容、CSS 样式或视口尺寸变化后，浏览器可能重新计算布局和绘制结果。频繁修改 DOM、执行耗时过长的 JavaScript，都可能延迟界面更新。

> 技术从静态文档和整页刷新，演进到 DOM 动态更新、单页应用，再到按页面需求组合客户端渲染、服务端渲染和静态生成。

## 界面架构模式

### 1 数据和UI分离

MVC、MVP 和 MVVM 都用于分离数据、业务逻辑与界面职责：

- **Model（模型）** 保存业务数据和相关规则，不负责具体的界面呈现。
- **View（视图）** 展示界面，并接收点击、输入等用户操作。

三种模式的主要区别在于：谁处理用户操作，谁更新 View，以及 Model 与 View 如何保持同步。

### 2 MVC

MVC（Model-View-Controller，模型—视图—控制器）使用 Controller 接收用户操作并更新 Model，View 根据 Model 的状态呈现界面。

Controller 负责协调输入和业务处理，不应堆积所有业务规则。部分实现允许 Model 在变化时通知 View，具体数据流取决于所用框架和应用设计。

### 3 MVP

MVP（Model-View-Presenter，模型—视图—呈现器）使用 Presenter 协调 View 与 Model。Presenter 从 Model 获取或修改数据，再通过 View 的接口更新界面。

View 通常只保留界面行为和用户事件转发，界面逻辑集中在 Presenter 中。该结构便于把界面逻辑与具体控件实现分离。

### 4 MVVM

MVVM（Model-View-ViewModel，模型—视图—视图模型）使用 ViewModel 暴露界面所需的状态和操作，View 通过数据绑定与 ViewModel 同步。

ViewModel 不直接操作具体界面元素。数据绑定机制负责把状态变化反映到 View，并把用户输入传回 ViewModel。John Gossman 于 2005 年在微软提出 MVVM，其早期应用与 WPF 的数据绑定能力密切相关。

### 5 三种模式的职责差异

| 模式 | 中间层职责                         | 界面更新方式                              |
| ---- | ---------------------------------- | ----------------------------------------- |
| MVC  | Controller 接收输入并协调 Model    | View 读取 Model，或由 Controller 协调更新 |
| MVP  | Presenter 处理界面逻辑并调用 Model | Presenter 通过 View 接口更新界面          |
| MVVM | ViewModel 保存界面状态和操作       | 数据绑定同步 View 与 ViewModel            |

这些模式描述职责划分，不规定类或文件的数量。实际项目可以按组件、页面或业务领域组合使用。

> 多数现代前端应用以组件为界面组织单元，再采用所选框架推荐的状态管理和数据流方案，项目无需强制是 MVC、MVP 或 MVVM。
>
> 从手工操作 DOM，演进到通过经典模式分离职责，再演进到组件化和声明式 UI。

##  模块化与工程化

### 1 模块的作用

模块把相关实现放在独立边界内，并显式声明依赖和公开接口。模块化可以减少全局命名冲突，控制代码之间的依赖，使功能能够独立复用和测试。

模块系统主要解决三个问题：

- 如何声明当前模块依赖的其他模块。
- 如何公开当前模块提供的变量、函数或类。
- 如何解析、加载和执行这些依赖。

### 2 两种主流的模块系统

ES 模块（ESM）是 JavaScript 的标准模块系统，使用 `export` 导出，使用 `import` 导入：

```js
// math.js
export function add(a, b) {
  return a + b;
}

// app.js
import { add } from "./math.js";

console.log(add(1, 2));
```

现代浏览器可以直接加载 ES 模块，Node.js 也提供支持。

> 在Node.js中，你需要在 `package.json` 中设置 `"type": "module"` 来启用ES模块支持。

CommonJS 是 Node.js 原生支持的另一种模块系统，使用 `require()` 加载模块，使用 `exports` 或 `module.exports` 导出内容：

```js
// math.cjs
exports.add = (a, b) => a + b;

// app.cjs
const { add } = require("./math.cjs");
```

CommonJS 也可以用在前端 Web 项目，需要通过工具如Browserify或Webpack进行转换。

### 3 早期模块化方案

AMD、CMD 和 UMD 主要用于理解早期浏览器项目或兼容旧库：

| 规范 | 主要形式                                                     | 典型用途                           |
| ---- | ------------------------------------------------------------ | ---------------------------------- |
| AMD  | 通过 `define()` 声明依赖和模块工厂，支持异步加载             | RequireJS 等浏览器模块加载器       |
| CMD  | 通过 `define(function(require, exports, module) {})` 定义模块，在使用处声明依赖 | Sea.js 相关项目                    |
| UMD  | 同一段包装代码兼容 CommonJS、AMD 和全局变量                  | 向多种运行环境分发的 JavaScript 库 |

UMD 是兼容多种模块环境的包装方式，webpack 等构建工具可以生成 UMD 产物。

### 4 包

包是按约定组织的可分发代码单元。一个包通常包含代码、说明文件和描述包信息的 `package.json`。

`package.json` 记录项目名称、版本、入口、脚本和依赖范围。依赖可能继续依赖其他包，最终形成依赖树。

锁文件记录安装时解析出的具体依赖版本和依赖树。npm 使用 `package-lock.json`，Yarn 使用 `yarn.lock`。团队通常把锁文件纳入版本控制，以减少不同开发环境和部署环境之间的依赖差异。

### 5 包管理器

NPM（Node Package Manager）最初是作为Node.js的一部分被创建的，它是世界上最大的软件注册和管理体系。

npm 包含命令行工具、软件包仓库和相关服务：

- npm 命令行工具负责安装、发布和管理包；
- npm Registry 负责存储和分发包。默认使用公共仓库，也可以配置其他兼容仓库。
- 使用`package-lock.json`来确保依赖的一致性。

Yarn 是独立的 JavaScript 包管理器，由Facebook、Google、Exponent和Tilde共同开发的，目的是为了解决NPM的一些性能和安全性问题。

同样处理依赖解析、安装、缓存和锁文件（`yarn.lock`）。Yarn 提供了更快的安装速度，一致的安装行为和更严格的依赖管理。

pnpm（Performant npm）是包管理器的第三种选择。核心目标是解决磁盘空间浪费和依赖隔离问题。他在项目依赖上用了一种更聪明的方式：硬链接（Hard Link）+ 符号链接（Symlink）。

### 6 构建工具

构建工具处理开发代码与浏览器可运行产物之间的转换，常见任务包括：

- 解析并打包模块依赖。
- 转换 JavaScript、TypeScript、CSS 等源文件。
- 压缩代码、拆分产物并处理静态资源。

**构建工具的演进**：

1. 任务自动化阶段

   Grunt、Gulp

   解决文件压缩、合并、复制、编译、监听等重复性任务。

2. 模块打包阶段

   Browserify、Webpack、Rollup

   解决 JavaScript 模块依赖分析、模块打包、代码拆分和资源整合。

3. 现代构建阶段

   Vite、esbuild、SWC、Rspack、Turbopack

   重点优化开发启动速度、热更新、编译性能和生产构建效率。

Webpack 是现代前端开发中最重要的模块打包器之一，它将项目中的所有资源都视为模块，通过依赖图进行静态分析和打包。

Vite 是 Vue、React 等项目广泛使用的现代构建工具。尤其 Vite 8 使用 Rolldown 作为统一的 Rust 构建核心，替代此前开发阶段 esbuild、生产阶段 Rollup 的双核心架构。

> 技术路线从全局脚本，演进到 AMD、CMD 和 CommonJS 配合加载器或打包器，再到以 ESM 为标准、开发阶段按需服务模块、发布阶段优化产物。

## 从异步到响应式编程

### 1 异步

网络请求、定时器和文件读取等操作可能需要等待。异步机制允许程序在等待期间继续处理其他任务，并在操作完成后执行相应回调。

浏览器通过事件循环调度 JavaScript 任务。

异步的主要作用是组织等待和后续处理，避免不必要的阻塞。但是不会让所有代码同时执行，耗时过长的同步计算仍会阻塞页面交互。

### 2 回调

回调函数在事件或异步操作完成后执行。

Promise 表示一个异步操作最终完成或失败的结果，可以通过链式调用组织后续步骤和错误处理。

`async/await` 基于 Promise，用更接近同步代码的形式表达异步流程：

```js
async function loadUsers() {
  try {
    const response = await fetch("/api/users");

    if (!response.ok) {
      throw new Error(`请求失败：${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("用户数据加载失败", error);
    throw error;
  }
}
```

`await` 暂停的是当前 `async` 函数的后续执行，不会阻塞整个浏览器主线程。调用方仍需处理返回的 Promise 及其可能的失败。

### 3 响应式编程

**响应式编程**，核心思想是通过观察和订阅数据流，实现数据的自动更新和页面的实时响应。

他把随时间产生的值或事件组织为数据流，并描述数据流之间的转换和依赖关系。点击序列、输入内容、接口响应和状态变化都可以表示为数据流。

数据流可以经过过滤、转换和合并，再把结果传递给界面或其他处理逻辑。

- RxJS 等库使用 Observable 序列组合异步任务和事件，为这类处理提供统一接口。
- React、Vue和Angular中，都提供了丰富的工具和机制来支持响应式编程。

《反应式宣言》中的即时响应性、回弹性、弹性和消息驱动描述的是反应式系统的架构特征，不能直接作为响应式编程的定义。

> 其他库如 Mobx、Cycle.js 等

## 函数式编程

### 1 核心思路

函数式编程（Functional Programming，简称 FP）核心思路：把数据处理和界面渲染拆成一系列可组合的函数，尽量避免直接改数据和产生“副作用”。

在 JavaScript 中，函数是一等公民，可以赋值给变量、作为参数传递，也可以作为其他函数的返回值：

```js
const numbers = [1, 2, 3];
const doubled = numbers.map((number) => number * 2);

console.log(doubled); // [2, 4, 6]
```

`map()` 接收一个函数，并把该函数应用到数组的每个元素，生成新数组。

### 2 核心概念

- 纯函数：同样的输入永远得到同样的输出，而且不修改外部变量，也不悄悄干别的事。像 Array.prototype.slice()、map()、filter() 就是典型的纯函数思路。
- 不可变性：数据一旦创建就不直接原地修改，要改就生成一份新的。
- 高阶函数与组合：接收函数或返回函数的叫高阶函数；把小函数像搭积木一样连起来（比如 compose / pipe），就能拼出复杂的处理流程。
- 柯里化：把原本接收多个参数的函数，拆成一连串只接收单个参数的函数，方便复用和预设参数。
