# 开发技能map

按技术栈拆的一份能力清单，每篇都分了「上手」和「独立开发」两档，可以拿来当Map。

## 后端

- [Java 语言](java.md)，语言基础、核心 API 和常见开发任务。类、集合、IO、线程、反射这些要能上手写。
- [Spring](spring.md)，核心是容器。IoC/DI 管对象，AOP 管横切逻辑，再加上 Bean 生命周期和事务。
- [Spring MVC](springmvc.md)，Web 层怎么接请求。`DispatcherServlet` 分发到控制器，再转成页面或 JSON 返回。
- [Spring Boot](springboot.md)，把 Spring 的配置简化了。Starter 引依赖，自动配置省掉大量 XML，内嵌服务器直接跑。
- [DAO 层框架](dao.md)，数据访问的几条路线。JDBC 直接写 SQL，JPA 走 ORM，MyBatis 控 SQL，Spring Data 做 Repository 抽象。
- [数据库开发](sql.md)，SQL、建表建模、事务和索引。先会用一种关系库，再谈优化。
- [SOA 与微服务](soa_springcloud.md)，服务怎么拆、怎么调。RPC、注册中心、网关、消息队列，以及 Spring Cloud 那一套。

## 前端

- [JavaScript](javascript.md)，语言基础加框架。Vue、React、Angular 的思路差不多，差异在生态。

## 产品

- [产品经理的工作内容](product_manager.md)，从调研、立项、写 PRD 到验收迭代，一圈下来要做什么。
- [产品经理能力模型](product_manager_alibaba.md)，阿里那张四象限图。自我管理、专业技能、产品设计、团队管理。