# 前端开发的核心概念

前端开发主要处理浏览器中的页面结构、视觉样式、用户交互和数据展示。随着应用规模扩大，还需要组织界面职责、拆分模块、管理依赖，并处理异步任务和状态变化。

## 一. 前端开发的范围

### 1.1 HTML、CSS 与 JavaScript

HTML、CSS 和 JavaScript 分别承担结构、样式和行为：

- **HTML** 定义页面包含的内容及其结构，例如标题、表单、按钮和图片。
- **CSS** 控制布局、颜色、字体、动画和不同屏幕尺寸下的呈现方式。
- **JavaScript** 响应用户操作，修改页面内容，处理数据，并调用浏览器提供的 API。

三者共同构成浏览器端应用的基础。框架和构建工具可以改变编写方式，但最终仍由浏览器处理 HTML、CSS 和 JavaScript。

### 1.2 DOM 与浏览器事件

DOM（Document Object Model，文档对象模型）把文档表示为可由 JavaScript 操作的对象结构。通过 DOM API，可以查询元素、修改文本和属性、调整样式，以及创建或删除节点。

浏览器通过事件报告用户操作和系统状态，例如点击、输入、提交表单和页面加载完成。`addEventListener()` 用于注册事件监听器：

```js
const button = document.querySelector("#save");

button.addEventListener("click", () => {
  console.log("保存按钮被点击");
});
```

事件监听器把用户操作与业务逻辑连接起来。业务逻辑执行后，再通过 DOM 更新界面。

### 1.3 网络请求与页面渲染

浏览器通常通过 HTTP 获取 HTML、CSS、JavaScript、图片和接口数据。`fetch()` 可以请求接口，并在不重新加载整个页面的情况下更新局部内容。

页面渲染是浏览器把文档结构和样式转换为屏幕像素的过程。DOM 内容、CSS 样式或视口尺寸变化后，浏览器可能重新计算布局和绘制结果。频繁修改 DOM、执行耗时过长的 JavaScript，都可能延迟界面更新。

> 技术从静态文档和整页刷新，演进到 DOM 动态更新、单页应用，再到按页面需求组合客户端渲染、服务端渲染和静态生成。

## 二. 界面架构模式

### 2.1 Model 与 View

MVC、MVP 和 MVVM 都用于分离数据、业务逻辑与界面职责：

- **Model（模型）** 保存业务数据和相关规则，不负责具体的界面呈现。
- **View（视图）** 展示界面，并接收点击、输入等用户操作。

三种模式的主要区别在于：谁处理用户操作，谁更新 View，以及 Model 与 View 如何保持同步。

### 2.2 MVC

MVC（Model-View-Controller，模型—视图—控制器）使用 Controller 接收用户操作并更新 Model，View 根据 Model 的状态呈现界面。

Controller 负责协调输入和业务处理，不应堆积所有业务规则。部分实现允许 Model 在变化时通知 View，具体数据流取决于所用框架和应用设计。

### 2.3 MVP

MVP（Model-View-Presenter，模型—视图—呈现器）使用 Presenter 协调 View 与 Model。Presenter 从 Model 获取或修改数据，再通过 View 的接口更新界面。

View 通常只保留界面行为和用户事件转发，界面逻辑集中在 Presenter 中。该结构便于把界面逻辑与具体控件实现分离。

### 2.4 MVVM

MVVM（Model-View-ViewModel，模型—视图—视图模型）使用 ViewModel 暴露界面所需的状态和操作，View 通过数据绑定与 ViewModel 同步。

ViewModel 不直接操作具体界面元素。数据绑定机制负责把状态变化反映到 View，并把用户输入传回 ViewModel。John Gossman 于 2005 年在微软提出 MVVM，其早期应用与 WPF 的数据绑定能力密切相关。

### 2.5 三种模式的职责差异

| 模式 | 中间层职责                         | 界面更新方式                              |
| ---- | ---------------------------------- | ----------------------------------------- |
| MVC  | Controller 接收输入并协调 Model    | View 读取 Model，或由 Controller 协调更新 |
| MVP  | Presenter 处理界面逻辑并调用 Model | Presenter 通过 View 接口更新界面          |
| MVVM | ViewModel 保存界面状态和操作       | 数据绑定同步 View 与 ViewModel            |

这些模式描述职责划分，不规定类或文件的数量。实际项目可以按组件、页面或业务领域组合使用。

> 多数现代前端应用以组件为界面组织单元，再采用所选框架推荐的状态管理和数据流方案，项目无需强制是 MVC、MVP 或 MVVM。
>
> 从手工操作 DOM，演进到通过经典模式分离职责，再演进到组件化和声明式 UI。

## 三. 模块化与工程化

### 3.1 模块的作用

模块把相关实现放在独立边界内，并显式声明依赖和公开接口。模块化可以减少全局命名冲突，控制代码之间的依赖，使功能能够独立复用和测试。

模块系统主要解决三个问题：

- 如何声明当前模块依赖的其他模块。
- 如何公开当前模块提供的变量、函数或类。
- 如何解析、加载和执行这些依赖。

### 3.2 ES 模块与 CommonJS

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

CommonJS 是 Node.js 原生支持的另一种模块系统，使用 `require()` 加载模块，使用 `exports` 或 `module.exports` 导出内容：

```js
// math.cjs
exports.add = (a, b) => a + b;

// app.cjs
const { add } = require("./math.cjs");
```

CommonJS 并不只属于后端。浏览器项目可以通过打包工具处理 CommonJS 代码，但浏览器本身不直接提供 Node.js 的 `require()` 模块加载机制。

### 3.3 AMD、CMD 与 UMD

AMD、CMD 和 UMD 主要用于理解早期浏览器项目或兼容旧库：

| 规范 | 主要形式                                                     | 典型用途                           |
| ---- | ------------------------------------------------------------ | ---------------------------------- |
| AMD  | 通过 `define()` 声明依赖和模块工厂，支持异步加载             | RequireJS 等浏览器模块加载器       |
| CMD  | 通过 `define(function(require, exports, module) {})` 定义模块，在使用处声明依赖 | Sea.js 相关项目                    |
| UMD  | 同一段包装代码兼容 CommonJS、AMD 和全局变量                  | 向多种运行环境分发的 JavaScript 库 |

UMD 是兼容多种模块环境的包装方式，webpack 等构建工具可以生成 UMD 产物。

### 3.4 包、package.json 与锁文件

包是按约定组织的可分发代码单元。一个包通常包含代码、说明文件和描述包信息的 `package.json`。

`package.json` 记录项目名称、版本、入口、脚本和依赖范围。依赖可能继续依赖其他包，最终形成依赖树。

锁文件记录安装时解析出的具体依赖版本和依赖树。npm 使用 `package-lock.json`，Yarn 使用 `yarn.lock`。团队通常把锁文件纳入版本控制，以减少不同开发环境和部署环境之间的依赖差异。

### 3.5 npm 与 Yarn

npm 包含命令行工具、软件包仓库和相关服务。npm 命令行工具负责安装、发布和管理包；npm Registry 负责存储和分发包。默认使用公共仓库，也可以配置其他兼容仓库。

Yarn 是独立的 JavaScript 包管理器，同样处理依赖解析、安装、缓存和锁文件。缓存只是其功能之一，不能把 Yarn 简单理解为“带缓存的 npm”。

安装到 `node_modules` 的包仍须通过符合运行环境的模块机制导入。能否直接使用 `require()`，取决于代码运行在 Node.js 还是浏览器中，以及包提供的模块格式和构建工具配置。

### 3.6 构建工具及历史工具

构建工具处理开发代码与浏览器可运行产物之间的转换，常见任务包括：

- 解析并打包模块依赖。
- 转换 JavaScript、TypeScript、CSS 等源文件。
- 压缩代码、拆分产物并处理静态资源。

webpack、Vite 等工具承担其中不同范围的工作，它们不是包管理器，也不是 CommonJS 的实现者。Node.js 则是 JavaScript 运行时，既可用于服务端开发，也广泛用于运行前端构建和开发工具。

Bower 和 spm 主要出现在旧项目中：

- **Bower** 曾用于管理前端组件，现已弃用，不应作为新项目的默认依赖管理方案。
- **spm** 曾服务于 Sea.js 生态的模块构建和包管理，其主仓库已于 2018 年归档。

> 技术路线从全局脚本，演进到 AMD、CMD 和 CommonJS 配合加载器或打包器，再到以 ESM 为标准、开发阶段按需服务模块、发布阶段优化产物。

## 四. 异步与响应式编程

### 4.1 浏览器中的异步任务

网络请求、定时器和文件读取等操作可能需要等待。异步机制允许程序在等待期间继续处理其他任务，并在操作完成后执行相应回调。

浏览器通过事件循环调度 JavaScript 任务。异步不会让所有代码同时执行，也不等于利用多核 CPU；耗时过长的同步计算仍会阻塞页面交互。它的主要作用是组织等待和后续处理，避免不必要的阻塞。

### 4.2 回调、Promise 与 async/await

回调函数在事件或异步操作完成后执行。Promise 表示一个异步操作最终完成或失败的结果，可以通过链式调用组织后续步骤和错误处理。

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

### 4.3 数据流与变化传播

响应式编程把随时间产生的值或事件组织为数据流，并描述数据流之间的转换和依赖关系。点击序列、输入内容、接口响应和状态变化都可以表示为数据流。

数据流可以经过过滤、转换和合并，再把结果传递给界面或其他处理逻辑。RxJS 等库使用 Observable 序列组合异步任务和事件，为这类处理提供统一接口。

《反应式宣言》中的即时响应性、回弹性、弹性和消息驱动描述的是反应式系统的架构特征，不能直接作为响应式编程的定义。

### 4.4 观察者模式与发布—订阅模式

观察者模式和发布—订阅模式都能传播事件，但通信结构不同：

- **观察者模式**：观察者直接向目标对象注册，目标对象保存观察者并直接发出通知。
- **发布—订阅模式**：发布者和订阅者通过事件总线、消息代理或主题通信，双方通常不直接持有彼此。

响应式编程可以使用其中任意一种机制，也可以采用其他实现方式，不能与某一种模式画等号。

## 五. 函数式编程

### 5.1 函数是一等公民

函数式编程把计算组织为函数调用和表达式求值，强调通过函数转换数据。JavaScript 支持其中一部分常见技术，并不要求整个程序都采用函数式风格。

在 JavaScript 中，函数是一等公民，可以赋值给变量、作为参数传递，也可以作为其他函数的返回值：

```js
const numbers = [1, 2, 3];
const doubled = numbers.map((number) => number * 2);

console.log(doubled); // [2, 4, 6]
```

`map()` 接收一个函数，并把该函数应用到数组的每个元素，生成新数组。

### 5.2 纯函数与副作用

纯函数满足两个条件：

- 相同输入始终得到相同输出。
- 调用过程中不修改函数外部可观察的状态。

```js
function add(a, b) {
  return a + b;
}
```

读写全局变量、修改传入对象、操作 DOM、发送网络请求和写入控制台都属于副作用。应用需要副作用才能与外部世界交互，函数式做法是把可预测的数据转换与这些操作分开，而不是消除所有副作用。

### 5.3 不可变数据与函数组合

不可变数据强调不直接修改已有值，而是根据旧值创建新值。这样可以减少共享状态被意外修改的情况：

```js
const user = { name: "Ada", active: false };
const activatedUser = { ...user, active: true };

console.log(user.active);          // false
console.log(activatedUser.active); // true
```

函数组合把一个函数的输出作为另一个函数的输入，用小型函数构建完整的数据转换流程：

```js
const trim = (value) => value.trim();
const upperCase = (value) => value.toUpperCase();
const normalize = (value) => upperCase(trim(value));

console.log(normalize("  Ada  ")); // "ADA"
```

`trim()` 和 `upperCase()` 各自只承担一种转换，`normalize()` 描述它们的执行顺序。
