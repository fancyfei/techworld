# VUE

Vue 2 到 Vue 3 是一次重写，不只是加功能。

## 版本

- [Vue 2 基础体系](vue_2.md)，老版本的整体设计。`Object.defineProperty` 做响应式，Options API 组织代码，2023 年已停止维护。
- [Vue 3 设计思想](vue_3.md)，重写后的样子。Composition API 解决逻辑复用，Proxy 做响应式，编译期还做了不少优化，虚拟 DOM 的 diff 也在这一层。

## 生态

- [Vue 生态体系](vue_eco.md)，核心之外的那些东西。Vite 管工程化，Router 管路由，Pinia 管状态，按项目需要引入。