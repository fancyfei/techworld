# Angular 框架的核心概念

Angular 是由 Google 主导维护的开源前端应用框架，以 TypeScript 为主要开发语言。框架自带路由、表单、HTTP 客户端、构建工具和测试方案，从创建项目到部署上线都由官方工具链覆盖。

框架对项目结构、模块划分和代码风格给出明确约定。同一个团队的不同项目通常保持一致的目录结构和写法，人员交接和多人协作的成本由此降低。

## Angular 的发展

### 定位

Angular 面向大型、长期维护的企业级 Web 应用。它把后端领域成熟的工程化手段引入前端：依赖注入、模块化分层、静态类型检查和编译期优化。

核心能力包括组件与模板、依赖注入、变更检测、路由和表单。代码生成、构建、测试和版本迁移由 Angular CLI 承担。

### 技术演进

| 阶段           | 时间          | 核心变化                                                                                     |
| -------------- | ------------- | -------------------------------------------------------------------------------------------- |
| AngularJS 1.x  | 2010       | 双向数据绑定与脏检查机制，单页应用                                   |
| Angular 2      | 2016  | 基于 TypeScript 和 RxJS 完全重写，确立组件树、模块和层级依赖注入体系                          |
| Angular 4 ~ 8  | 2017 | 跳过 v3 对齐路由包版本号；引入 HttpClient |
| Angular 9 ~ 15 | 2020 | Ivy 编译与渲染引擎成为默认；v14 引入独立组件                                        |
| Angular 16 ~ 19 | 2023 | Signals ；内置控制流与延迟视图落地；构建器切换到 esbuild 与 Vite |
| Angular 20 ~ 22 | 2025 | Zoneless 变更检测；Vitest 成为默认测试运行器；Signal Forms 与 Resource API 稳定；OnPush 成为默认变更检测策略 |

> Angular 2 是重新设计的框架，与 1.x 不兼容。引入 NgModule、组件、DI、RxJS。
>
> 大版本节奏在 v22 之后调整为每 12 个月一次。

### 最小示例

下面的独立组件定义了响应式状态 `count`。点击按钮后，`count` 更新，按钮文本随之更新。

```ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: `<button (click)="count.set(count() + 1)">点击次数：{{ count() }}</button>`,
})
export class CounterComponent {
  count = signal(0);
}
```

组件不需要声明所属的 NgModule。`signal()` 创建可写状态，模板中调用 `count()` 读取当前值，事件绑定中调用 `set()` 写入新值。

## 核心概念

### 组件

组件（Component）是 Angular 的基本构建单元，由 `@Component` 元数据、TypeScript 类、HTML 模板和样式组成。

```javascript
// 旧写法（v2-v14）
@Component({ selector: 'app-hello', templateUrl: './hello.html' })
export class HelloComponent {}

@NgModule({ declarations: [HelloComponent], ... })
export class AppModule {}

// 新写法（v15+）
@Component({
  selector: 'app-hello',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './hello.html',
})
export class HelloComponent {}
```

组件默认是独立组件，通过 `imports` 字段声明模板依赖的指令、管道和其他组件。

组件之间通过输入和输出通信。`input()` 声明只读响应式输入，`output()` 声明事件发射器，`model()` 支持双向绑定。

生命周期钩子：ngOnInit、ngOnChanges、ngAfterViewInit、ngOnDestroy 等。

> Angular 2 重建了组件的核心，v14 开始组件才有独立，逐步弱化 NgModule。
>
> NgModule 就是一个容器，用于存放一些内聚的代码块。早期组织应用的唯一方式。

### 模板

模板是扩展的 HTML，支持插值、属性绑定和事件绑定。可以理解为：HTML 结构 + Angular 模板语法 + 指令 + 数据绑定 + 管道等机制的组合。

数据绑定的四种形态：

- 插值：`{{ value }}`
- 属性绑定：`[src]="url"`
- 事件绑定：`(click)="onClick()"`
- 双向绑定：`[(ngModel)]`，依赖 FormsModule

指令分三类：

- 结构型指令：*ngIf*、ngFor、ngSwitch——改变 DOM 结构
- 属性型指令：[ngClass]、[ngStyle]——改变元素外观/行为
- 组件：自带模板的指令

> v17+：块级控制流 `@if`、`@for`、`@switch`，是模板编译器直接支持的语法，编译期转换为指令实现。

变更检测机制解决了“数据变了之后，如何准确、按序、省力地把界面改对”的工程问题。早期依赖 `Zone.js` 兜底捕获异步变化，演进到如今以 `Signals` 精准定位变更。
### 依赖注入

依赖注入（Dependency Injection, DI）负责创建和装配服务。Angular 内置 IoC 容器，通过 `@Injectable` 声明可注入服务，组件构造函数声明依赖即可获取实例，便于测试与解耦。

三个核心角色：

| 角色         | 说明                                                        | 示例                                              |
| ------------ | ----------------------------------------------------------- | ------------------------------------------------- |
| **Token**    | 标识某个依赖的唯一标识，可以是类、抽象类或 `InjectionToken` | `HttpClient`                                      |
| **Provider** | 告诉容器"遇到这个 Token 时如何造实例"                       | `{ provide: UserService, useClass: UserService }` |
| **Injector** | 容器本身，按 Token 查找并返回实例                           | `injector.get(UserService)`                       |

```javascript
// 旧写法：构造函数注入
export class UserComponent {
  constructor(private user: UserService) {}
}

// 新写法（v14+）：inject() 函数
export class UserComponent {
  private user = inject(UserService);
}
```

`inject()` 更简洁，可在字段初始化、`factory`、`effect` 中使用。

### 服务

服务（Service）是一个用 `@Injectable` 装饰器标注的 TypeScript 类，用来封装可复用的非 UI 逻辑——数据获取、业务规则、状态管理、工具函数等。组件负责"显示"，服务负责"干活"，二者通过 依赖注入（DI） 协作。

核心理念是组件瘦、服务胖。

异步操作和 RxJS 是服务内部常用的实现手段。`HttpClient`、路由参数、事件流均返回 `Observable`，常用 `subscribe`、`map`、`switchMap`、`forkJoin` 处理异步。

## 整体架构

Angular 按职责分为以下几层：

- **编译器**：把模板和组件元数据转换为指令序列。构建期编译在发布前完成模板转换和类型检查。
- **核心运行时**：提供组件创建、依赖注入、变更检测调度和信号图。
- **组件与视图层**：维护组件树、模板绑定和对应的 DOM 节点。
- **渲染器**：把变更结果写入具体宿主。浏览器端由 `platform-browser` 承担，服务端由 `platform-server` 承担。

## 渲染机制

### AOT 编译

模板在构建期由 Angular 编译器转换为指令调用，模板的类型检查也在这一阶段完成。

### 渲染策略

同一套应用代码可以按路由选择渲染方式：

- 客户端渲染（CSR）：浏览器下载脚本后渲染视图。
- 服务端渲染（SSR）：服务端生成 HTML，浏览器激活为可交互应用。
- 预渲染（SSG）：构建阶段生成静态 HTML。
- 增量水合（Incremental Hydration）：SSR 页面按需激活组件子树，水合完成前暂存并重放用户交互事件。

## 生态

### 官方套件

| 包               | 作用                                                       |
| ---------------- | ---------------------------------------------------------- |
| Angular CLI      | 项目脚手架、代码生成、构建、测试和版本迁移（`ng update`）   |
| Angular Router   | 客户端路由、守卫、数据预取和路由级渲染模式                 |
| Angular Forms    | 模板驱动表单、响应式表单和 Signal Forms                    |
| Angular HttpClient | HTTP 客户端，支持拦截器、请求取消和进度事件               |
| Angular Material | Material Design 组件库                                     |
| Angular CDK      | 无样式交互原语，涵盖虚拟滚动、拖放、浮层定位和焦点管理     |

> Angular CLI 内置 MCP Server，为 AI 编程助手提供框架上下文。Angular Aria 提供无样式的无障碍组件原语，v21 起进入开发者预览。

### UI 组件库

- Angular Material & CDK：官方组件库与底层交互原语。
- PrimeNG：组件覆盖范围较广。
- NG-ZORRO：Ant Design 的 Angular 实现。
- Taiga UI：成套的企业级组件。

### 状态管理

- RxJS：Angular 深度集成的响应式编程库，事件流、路由和 HTTP 请求都建立在它之上。
- NgRx：基于 Redux 模式的全局状态方案，适合状态流复杂的应用。
- NgRx SignalStore：面向信号的轻量状态容器。
- TanStack Query：处理服务端缓存、失效和后台同步。

### 跨端与全栈

- Ionic：混合移动应用。
- NativeScript：调用原生平台接口的移动应用。
- Analog：基于 Vite 的 Angular 全栈元框架。

### 工程化与测试

- 构建：esbuild 与 Vite 是新项目的默认构建器，Webpack 构建器在 v22 被弃用。
- 类型：TypeScript 是框架的默认语言，模板同样参与类型检查。
- 检查：ESLint 与 `@angular-eslint` 校验组件和模板。
- 测试：v21 起新项目默认使用 Vitest，端到端测试常用 Playwright 或 Cypress。

