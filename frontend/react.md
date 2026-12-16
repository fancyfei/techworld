# React 框架的核心概念

React 是用于构建用户界面的 JavaScript 库，由 Meta 于 2013 年开源，是现在前端开发的主流技术之一。核心聚焦于用户界面构建，凭借组件化、声明式的特性。

## React 要解决的问题

早期的MVC / MVVM 框架在大型 Web 应用中存在 UI 复杂、状态变化频繁、界面更新难以维护 的问题。因此，React 做了最为重要的创新是虚拟 DOM 以及组件化架构。

它的核心抽象是状态到视图的映射：开发者描述某个状态下界面应有的样子，React 负责把界面从旧状态变到新状态。

### 定位

React 只负责视图层。路由、数据请求、构建打包、样式方案都不在 React 核心范围内，由生态中的独立库或框架提供。

最适合交互复杂、状态变化频繁、需要长期维护和组件复用的前端项目，本身更偏重 UI 与状态渲染。

React 已从浏览器扩展到多维场景：官方维护 `react-dom`（Web）与 React Native（移动端原生），社区实现覆盖终端和画布等场景。

### 技术演进

1. 组件化与虚拟 DOM（2013）：确立 JSX 语法与生命周期模型，通过内存树比对屏蔽底层 DOM 操作。
2. Fiber 架构（2017，React 16）：重写核心协调算法，将不可中断的递归渲染改造为可中断、可恢复的链表遍历，奠定并发渲染基础。
3. Hooks 范式（2019，React 16.8）：彻底打破 Class 组件对状态和生命周期的垄断，让函数组件具备完整能力，大幅提升逻辑复用度。
4. 服务端融合（2022，React 18/19）：引入并发调度、自动批处理、Transitions，并推出 React Server Components（RSC）与 Actions，跨越前后端边界。

### 最小示例

```jsx
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <button onClick={() => setCount(count + 1)}>
      已点击 {count} 次
    </button>
  );
}
```

`Counter` 是一个组件。`useState` 提供状态 `count` 和更新函数 `setCount`。点击事件触发 `setCount`，React 重新执行组件函数并把差异应用到 DOM。

## 核心概念

### 组件

组件是 React 的基本构建单元，每个组件可以拥有自己的状态、属性和渲染逻辑，通过组合形成完整界面。

React 则用 JSX 把渲染结构、状态与交互逻辑内聚在同一个组件单元中。

### 虚拟 DOM

Virtual DOM：以轻量的 JavaScript 对象树描述 UI 结构，用 Diff 算法提高渲染的效率。开发者描述 UI，框架负责计算和执行 UI 变化。

它的核心价值是为声明式渲染提供合理的下限性能保障。

> 同时作为抽象层，使 React 可以脱离浏览器环境，渲染到移动端（React Native）。

### JSX

JSX 是 JavaScript 的语法糖，允许在代码中直接书写界面结构：

```jsx
const element = <h1 className="title">Hello</h1>;
```

JSX 编译后等价于 `React.createElement('h1', { className: 'title' }, 'Hello')` 调用，返回描述界面结构的普通对象。

JSX 在 JavaScript 中直接编写声明式模板，组件内渲染逻辑与 UI 标记紧耦合，共同维护 UI 完整性。

### 管理状态

React 的状态管理是组件化和声明式 UI 的核心组成部分。设计模型是：UI = f(props, state)，组件根据当前的 Props 和 State 计算 UI。

- **props**：父组件传入的只读数据，组件不能修改。
- **state**：组件自身维护的可变数据，通过 `useState` 等 Hook 声明，状态变更触发组件重新渲染。

### 单向数据流

数据自顶向下通过 `props` 传递。子组件通过父组件传入的回调函数向上传递交互意图，不直接修改父组件状态。单向流动让状态变化的来源可追溯。

子组件向上事件通知：子组件调用父组件提供的回调函数。

### Hooks

Hooks 是函数组件中接入状态和副作用等能力的接口，React 16.8 引入。

最常见的内置 Hooks 有：

- `useState`：声明组件状态。
- `useEffect`：把渲染之外的副作用（订阅、请求、定时器）接入组件生命周期。
- `useContext`：读取跨层级传递的上下文数据。
- 自定义 Hook：把可复用的状态逻辑抽成函数，在多个组件间共享。

Hooks 必须写在组件函数顶层，不能放在条件语句或循环内。React 依赖调用顺序定位每个 Hook 对应的状态，顺序错乱会导致状态错位。

## 整体分层架构

![arch](react_arch.png)

现代 React 架构采用严格解耦的四层设计：

- **React Core（顶层 API）**：暴露 `createElement`、组件定义、Hooks 等开发者直接接触的接口，不包含任何平台渲染细节。
- **Scheduler（调度器）**：独立于 React 的任务调度中心，负责管理任务优先级与时间切片（Time Slicing），确保高优先级交互（如用户输入）不被低优先级渲染阻塞。
- **Reconciler（协调器）**：React 的核心大脑，负责维护 Fiber 树、执行 Diff 算法并标记需要变更的副作用（Flags）。
- **Renderer（渲染器）**：环境适配层（如 `ReactDOM`、`React Native`），接收协调器产出的变更清单，将其转化为具体宿主环境的真实操作。

## 渲染机制

React 渲染机制的核心是：组件状态或属性发生变化后，React 重新计算组件对应的 UI 描述，通过协调机制确定需要变更的内容，最后由 Renderer 将变更 Commit 到宿主环境。

### UI = f(state)

渲染被建模为纯函数：相同的 state 和 props 输入产生相同的界面输出。开发者只声明「当前状态下的界面」，不编写「如何把旧界面改成新界面」的过程代码。

### 虚拟 DOM 与 Diff

每次渲染，React 在内存中生成虚拟 DOM，也就是一棵描述界面结构的轻量对象树，与上一次的树做同层比较，计算出最小变更集合，再批量应用到真实 DOM。

虚拟 DOM 带来两点价值：

- **可预测的更新下限**：更新成本与变更量成正比，与组件树总量无关，开发者无需手动管理 DOM 变更。
- **宿主无关的抽象层**：协调逻辑与具体平台解耦，同一套组件模型可渲染到 Web、移动端原生等不同宿主。

Diff 算法采用同层比较策略，只对同一层级的节点做类型判断，配合 `key` 标识节点身份。列表渲染中 `key` 稳定时，React 能复用已有节点；`key` 缺失或使用索引时，节点会被销毁重建。

### Render 与 Commit 两阶段

一次更新分为两个阶段：

1. **Render 阶段**：遍历组件树，调用组件函数，计算虚拟 DOM 并标记需要变更的节点。该阶段在内存中完成，不触碰真实 DOM，可以中断和重做。
2. **Commit 阶段**：把标记的变更一次性应用到真实 DOM。该阶段同步执行，不可中断，保证用户不会看到中间状态。

### 并发调度

React 16 的 Fiber 架构把渲染工作拆成可中断的工作单元，配合优先级调度，高优先级任务（用户输入）可以打断低优先级渲染（大数据量列表更新）。这一能力在 React 18 随并发渲染特性正式开放。

对外暴露的并发接口：

- `Suspense`：声明加载中的占位界面。
- `useTransition`：把状态更新标记为低优先级，保持当前界面可交互。
- `useDeferredValue`：延后某个值的更新，优先响应其他交互。

## 生态

React 核心保持精简，只提供组件模型和 UI 渲染能力，路由、状态、UI 与工程化能力由生态提供。

### 框架

React 官方文档推荐的全栈框架：

- **Next.js（App Router）**：由 Vercel 维护，支持服务端渲染、静态生成与 Server Components。
- **React Router（v7）**：由 Shopify 维护，Remix 的数据加载与变更能力已并入其中，可与 Vite 组合成全栈框架。
- **Expo**：面向 React Native 的应用框架，覆盖 Android、iOS 与 Web。

仅需客户端路由时，直接使用 `React Router` 或 `TanStack Router`。

> Create React App 已于 2025 年 2 月对新项目弃用，官方建议迁移到上述框架或 Vite 等构建工具。

### 状态管理

按数据归属选择方案：

- **服务端异步状态**：`TanStack Query`、`SWR`，负责缓存、失效与后台同步。
- **客户端全局 UI 状态**：`Zustand`、`Jotai` 等轻量原子化方案，或标准化的 `Redux Toolkit`。

### UI 组件

- **开箱即用组件库**：`Ant Design`、`MUI`，提供完整的视觉风格。
- **无障碍原语 + 原子化 CSS**：`Radix UI` 搭配 `Tailwind CSS`，以及基于二者可复制定制的 `shadcn/ui`。

### 工程化

- **构建**：`Vite` 是当前主流选择；`TypeScript` 提供静态类型约束。
- **检查**：`ESLint` 配合 `eslint-plugin-react-hooks`，校验 Hooks 调用规则与依赖数组。
- **测试**：`Testing Library` 以用户交互视角测试组件行为。