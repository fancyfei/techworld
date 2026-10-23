# Spring MVC 类型转换的架构和自定义

## 1. 使用场景与两套机制

### 1.1 常见转换场景

Spring MVC 的类型转换主要发生在请求数据绑定阶段。HTTP 请求中的路径参数、查询参数和表单字段通常以字符串形式传入，Controller 方法参数却可能是 `Long`、`LocalDate`、枚举、自定义业务类型或集合。

例如：

```
@GetMapping("/users/{id}")
public User getUser(@PathVariable Long id) {
    return userService.findById(id);
}
```

请求路径中的 `id` 是文本，Spring MVC 需要将它转换为 `Long`，再调用 Controller 方法。

常见转换场景包括：

| 请求数据           | Controller 参数                | 转换内容                                                     |
| ------------------ | ------------------------------ | ------------------------------------------------------------ |
| `/users/1001`      | `@PathVariable Long id`        | `String → Long`                                              |
| `?page=2`          | `@RequestParam Integer page`   | `String → Integer`                                           |
| `?date=2026-10-22` | `@RequestParam LocalDate date` | `String → LocalDate`                                         |
| `?status=ACTIVE`   | `@RequestParam Status status`  | `String → Enum`                                              |
| `?ids=1,2,3`       | `List<Long> ids`               | 字符串或数组到集合及元素类型转换                             |
| JSON 请求体        | `UserDTO`                      | 由 `HttpMessageConverter` 反序列化，不走普通参数转换链       |

这里需要区分两套机制：

- 普通请求参数的数据绑定主要使用 Spring 的 `ConversionService`；
- JSON 请求体通常使用 `HttpMessageConverter` 和 JSON 库完成反序列化。

它们都能将外部数据转换成 Java 对象，但调用链不同。

### 1.2 JSON 请求体不走参数转换链

下面两种参数虽然都进入 Controller，但处理方式不同。

```
@GetMapping("/users")
public User query(@RequestParam Long id) {
    return userService.findById(id);
}
@PostMapping("/users")
public User create(@RequestBody UserDTO dto) {
    return userService.create(dto);
}
```

第一种是从请求参数中提取字符串，再使用 MVC 的类型转换设施转换为 `Long`。

第二种由 `RequestResponseBodyMethodProcessor` 处理，并通过配置的 `HttpMessageConverter` 读取请求体。对于 JSON，通常由 Jackson 等 JSON 库将 JSON 内容反序列化为 `UserDTO`。

因此，自定义 `Converter<String, UserId>` 不会自动成为 JSON 字段反序列化规则。改变 JSON 中某个字段解析方式的主流做法是配置对应的 Jackson 反序列化器、模块或相关消息转换器。

## 2. 核心架构

Spring MVC 没有单独实现一套完整的类型转换算法，而是将 Spring Core 的类型转换体系接入 MVC 参数解析与数据绑定流程。

### 2.1 核心组件

| 组件                            | 职责                                  |
| ------------------------------- | ------------------------------------- |
| `HandlerMethodArgumentResolver` | 解析 Controller 方法参数              |
| `WebDataBinder`                 | 执行数据绑定，协调类型转换            |
| `WebBindingInitializer`         | 初始化 `WebDataBinder`                |
| `ConversionService`             | 提供统一的类型转换能力                |
| `FormattingConversionService`   | 统一管理 `Converter` 和 `Formatter`   |
| `WebMvcConfigurer`              | 注册 MVC 使用的自定义转换器和格式化器 |

`HandlerMethodArgumentResolver` 负责确定参数值从哪里来，`WebDataBinder` 负责将数据转换为目标类型，`ConversionService` 负责具体的类型转换。`WebBindingInitializer` 则向每个新建的 `WebDataBinder` 应用全局初始化配置，`@InitBinder` 之外的全局绑定定制可以通过它实现。

### 2.2 调用链

以 `@RequestParam Long id` 为例：

```java
@GetMapping("/users")
public User getUser(@RequestParam Long id) {
    return userService.findById(id);
}
```

主要调用过程如下：

1. DispatcherServlet（分发 HTTP 请求）
2. RequestMappingHandlerAdapter（执行匹配的 Controller 方法）
3. RequestParamMethodArgumentResolver（获取请求参数 id 的原始值）
4. WebDataBinder（将原始值转换为目标参数类型）
5. ConversionService（查找并执行 String → Long 的转换）

在 Spring Framework 的实际实现中，`RequestParamMethodArgumentResolver` 继承自 `AbstractNamedValueMethodArgumentResolver`。后者在处理非字符串目标参数时，会通过 `WebDataBinder` 的类型转换能力完成转换。

核心逻辑可以简化为：

```java
// 伪代码：省略异常处理及默认值等逻辑

Object rawValue = resolveRequestValue(parameter);

WebDataBinder binder = binderFactory.createBinder(
        webRequest, null, parameter.getParameterName());

Object value = binder.convertIfNecessary(
        rawValue,
        parameter.getParameterType(),
        parameter);

return value;
```

这里的 `convertIfNecessary()` 会使用绑定器配置的转换设施。具体转换服务由 MVC 的配置及绑定器初始化过程决定。

## 3. 不同参数类型的转换

### 3.1 `@RequestParam` 和 `@PathVariable`

这两类参数都需要从请求中提取值，再根据方法参数的目标类型进行转换。

```java
@GetMapping("/orders/{id}")
public Order getOrder(
        @PathVariable Long id,
        @RequestParam(defaultValue = "1") Integer page) {

    return orderService.find(id, page);
}
```

对于普通数字类型，Spring MVC 已经提供了默认转换器，不需要自行实现。

如果参数无法转换，例如：

```java
GET /orders/abc
```

其中 `id` 声明为 `Long`，转换失败会抛出 `MethodArgumentTypeMismatchException`，可以通过 `@ExceptionHandler` 统一处理。

### 3.2 日期和时间转换

日期转换需要明确输入格式。对于日期类型，可以使用 `@DateTimeFormat` 指定格式。

```java
@GetMapping("/orders")
public List<Order> query(
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
        LocalDate date) {

    return orderService.findByDate(date);
}
```

请求示例：

```
GET /orders?date=2026-10-22
```

`@DateTimeFormat` 可以用于请求参数、路径变量及数据绑定对象的字段。

如果多个接口需要统一日期格式，可以注册 `Formatter`，不必在每个 Controller 参数上重复声明格式。MVC 默认使用的 `FormattingConversionService` 已内置对 `@DateTimeFormat`、`@NumberFormat` 注解的支持。

### 3.3 枚举转换

对于普通枚举，Spring 提供了默认的字符串到枚举转换能力。

```java
public enum OrderStatus {
    CREATED,
    PAID,
    CANCELLED
}
@GetMapping("/orders")
public List<Order> query(
        @RequestParam OrderStatus status) {

    return orderService.findByStatus(status);
}
```

请求：

```
GET /orders?status=PAID
```

默认转换适用于枚举名称与请求值一致的情况。如果业务接口使用数字编码、中文描述或其他自定义编码，就需要自定义转换器。

## 4. 自定义转换器与注册方式

### 4.1 自定义 Converter

假设系统中使用 `UserId` 作为业务 ID，而不是直接使用 `Long`。

```java
public record UserId(Long value) {
}
```

Controller 可以直接声明：

```java
@GetMapping("/users/{id}")
public User getUser(@PathVariable UserId id) {
    return userService.findById(id);
}
```

实现转换器：

```java
public class StringToUserIdConverter
        implements Converter<String, UserId> {

    @Override
    public UserId convert(String source) {
        if (source == null || source.isBlank()) {
            return null;
        }

        return new UserId(Long.valueOf(source));
    }
}
```

这类方式适用于：

- 业务类型。
- 自定义枚举编码。
- 统一的日期或时间输入格式。
- 具有明确文本表示形式的业务类型。

转换器应只负责类型转换。涉及数据库查询、远程调用或权限校验的逻辑不适合放入转换器，否则参数解析过程就会承担额外的业务职责。

### 4.2 Formatter：面向文本的格式化转换

`Formatter<T>` 专门处理对象与文本之间的双向转换：

```
public interface Formatter<T>
        extends Printer<T>, Parser<T> {
}
```

- `Printer<T>`：将对象格式化为字符串。
- `Parser<T>`：将字符串解析为对象。

与 `Converter` 的分工是：`Converter` 处理任意类型之间的单向转换；`Formatter` 只做「对象 ↔ 文本」的双向转换，方法签名带 `Locale` 参数，适合日期、数字、货币等有展示格式的类型。`@DateTimeFormat` 本质就是注解驱动的格式化，等价于为该参数临时绑定一个 `Formatter`；需要全局复用时才把它实现成独立组件。

例如，`LocalDate` 与 `yyyy-MM-dd` 文本之间的转换：

```java
public class LocalDateFormatter
        implements Formatter<LocalDate> {

    private static final DateTimeFormatter FORMATTER =
            DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Override
    public LocalDate parse(String text, Locale locale) {
        return LocalDate.parse(text, FORMATTER);
    }

    @Override
    public String print(LocalDate object, Locale locale) {
        return FORMATTER.format(object);
    }
}
```

注册方式与 `Converter` 相同，见下一节。注册后 `@RequestParam LocalDate date` 无需 `@DateTimeFormat` 即可解析 `yyyy-MM-dd`。

### 4.3 全局注册：WebMvcConfigurer

```java
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addConverter(new StringToUserIdConverter());
        registry.addFormatter(new LocalDateFormatter());
    }
}
```

注册后，MVC 使用的转换服务就可以在匹配的参数解析与数据绑定场景中调用该转换器。

全局注册适用于多个 Controller 共同使用的转换规则，也是 Spring Boot 项目中最常见的扩展方式。实现 `WebMvcConfigurer` 不影响 Spring Boot 的 MVC 自动配置；引入 `@EnableWebMvc` 才会接管全部 MVC 配置，使自动配置失效。

### 4.4 局部注册：@InitBinder

如果转换规则只适用于某个 Controller，或者需要针对特定数据绑定场景进行定制，可以使用 `@InitBinder`。

```java
@Controller
public class OrderController {

    @InitBinder
    public void initBinder(WebDataBinder binder) {
        binder.addCustomFormatter(
                new DateFormatter("yyyy-MM-dd"));
    }
}
```

`@InitBinder` 也可以定义在 `@ControllerAdvice` 中，对符合条件的一组 Controller 生效。

两种注册方式的区别：

| 对比项   | `WebMvcConfigurer`          | `@InitBinder`                                 |
| -------- | --------------------------- | --------------------------------------------- |
| 作用范围 | MVC 共享转换服务            | 指定 Controller 或适用的 Controller 集合      |
| 注册对象 | `Converter`、`Formatter` 等 | `Converter`、`Formatter`、`PropertyEditor` 等 |
| 适用场景 | 全局通用规则                | 局部数据绑定规则                              |
| 配置入口 | `addFormatters()`           | `initBinder()`                                |

`@InitBinder` 是针对 `WebDataBinder` 的定制入口，不是另一套独立的类型转换体系。

## 5. 失败与空值处理

类型转换不仅涉及成功路径，还涉及空字符串、缺失参数和非法输入。

### 5.1 空字符串与缺失参数

例如：

```
GET /users?id=
```

目标参数声明为 `Long` 时，Spring 对非 `String` 目标类型会把空字符串按 `null` 转换，方法收到 `null`。`?id=` 中参数本身存在，不触发 `required` 的缺失检查；真正抛出 `MissingServletRequestParameterException` 的是参数完全不出现的情况。

可选参数应明确声明：

```
@GetMapping("/users")
public User getUser(
        @RequestParam(required = false) Long id) {
    // id 可以为空
    return userService.findById(id);
}
```

如果使用 `@Nullable`，也可以明确表达参数允许为空的意图。

### 5.2 转换异常处理

请求参数转换失败与业务校验失败不是同一种问题。

- 类型转换失败：请求值无法转换为声明的 Java 类型。
- 数据绑定失败：请求数据无法正常绑定到目标对象的某些属性。
- 参数校验失败：对象成功绑定，但不符合约束条件。

可以通过全局异常处理器统一处理：

```
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<?> handleTypeMismatch(
            MethodArgumentTypeMismatchException ex) {

        return ResponseEntity.badRequest().body(
                Map.of("message", "请求参数类型错误"));
    }
}
```

实际项目中，还需要根据异常来源决定返回内容。主流做法是返回统一的错误结构，不包含异常堆栈和内部实现细节。

## 6. 相关源码入口

Spring MVC 类型转换时，主要涉及以下类：

| 类 / 接口                                  | 重点关注内容                        |
| ------------------------------------------ | ----------------------------------- |
| `RequestParamMethodArgumentResolver`       | 请求参数解析                        |
| `PathVariableMethodArgumentResolver`       | 路径变量解析                        |
| `AbstractNamedValueMethodArgumentResolver` | 命名参数的公共解析与类型转换流程    |
| `RequestMappingHandlerAdapter`             | Controller 方法调用及参数解析器管理 |
| `WebDataBinder`                            | 数据绑定与类型转换                  |
| `DefaultDataBinderFactory`                 | 创建和初始化数据绑定器              |
| `FormattingConversionService`              | 转换器与格式化器的统一管理          |
| `WebMvcConfigurer`                         | MVC 转换器注册扩展点                |