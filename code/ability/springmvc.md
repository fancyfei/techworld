# Spring MVC：学习重点与掌握程度

Spring MVC 是 Spring 的 Web MVC 模块。核心是理解请求从 `DispatcherServlet` 到控制器，再到响应的处理过程。

## 上手

- MVC 模式和前后端数据流转过程，能运行项目并完成单表 CRUD。
- 使用 `@Controller`、`@RestController`、`@RequestMapping`、`@ResponseBody` 等注解定义接口。
- 接收路径变量、请求参数和请求体，返回页面或 JSON 数据。
- 配置 GET、POST 等请求方法，理解参数转换的基本过程。
- 了解 `DispatcherServlet` 在请求处理中的作用。

## 独立开发

- 控制器映射、参数绑定、返回值处理和视图解析的基本流程。
- 区分 `@RequestParam` 与 `@RequestBody`，按需使用 `ModelAndView`、`ModelMap` 等对象。
- 处理数据校验和自定义类型转换。
- 实现文件上传下载、页面重定向和静态资源访问。
- 按 REST 风格设计接口，并集成项目所需的校验或视图组件。

## 排障优化

- 说明 `DispatcherServlet` 与主要组件的协作过程，结合日志和断点定位请求处理问题。
- 使用拦截器处理通用逻辑，并统一处理页面与接口异常。
- 相关上下文的职责，能分析视图解析和响应转换问题。
- 按项目需要定制标签或视图组件；JSP、FreeMarker 和 Spring Tag 等视图技术可按实际项目学习，后端接口项目不必展开。
- 围绕具体问题阅读关键源码，不需要以通读源码作为掌握标准。
