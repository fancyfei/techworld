# Spring

核心就两件事：IoC 管对象，AOP 管横切。

## 总览

- [Spring 框架架构](spring_framework.md)，它想解决什么问题。控制反转、依赖注入、面向切面，API 不侵入业务代码。

## IoC 与 Bean

- [IoC 容器](spring_ioc.md)，对象的创建权交给容器。本质是个 Bean 工厂，管实例、管依赖、管生命周期。
- [Bean 管理](spring_beans.md)，`BeanDefinition` 存配置，`getBean` 走完实例化到销毁的全流程。
- [Bean 应用](spring_beans_usage.md)，实际怎么用。注册、注入、作用域、生命周期、扩展点五个环节。

## AOP

- [AOP 思想与实现](spring_aop.md)，日志、事务这类横切逻辑不该塞进业务对象。切面、切点、通知几个术语先弄清。
- [AOP 应用](spring_aop_usage.md)，三步走。声明切面、定义切点、写通知，剩下交给代理。

## Web 与数据

- [Spring MVC](spring_mvc.md)，前端控制器模式。所有请求先进 `DispatcherServlet`，再分发给各个组件。
- [事务处理](spring_tx.md)，ACID 那套在 Spring 里怎么落地。声明式事务靠 AOP 织入，传播行为是关键。

## 配套机制

- [事件模型](spring_event.md)，组件之间解耦的手段。发布者、事件、监听者三个角色。
- [事件使用](spring_event_usage.md)，4.2 之后事件可以是任意对象，不用再继承 `ApplicationEvent`。
- [资源管理](spring_resource.md)，`Resource` 把类路径、文件、URL 统一成一个接口。
- [资源用法](spring_resource_usage.md)，三种来源怎么构造，通配符怎么匹配。
- [类型转换](spring_converter.md)，`Converter`、`GenericConverter`、`ConversionService` 各管一段。
- [MVC 类型转换](spring_converter_mvc.md)，请求参数都是字符串，怎么变成 `Long`、枚举、日期。
- [定时任务](spring_task.md)，`@Scheduled` 加两个注解就能跑，轻量够用。
- [Task 核心架构](spring_task_core.md)，底层是 `ScheduledThreadPoolExecutor`。`@EnableScheduling` 引进来之后怎么调度。