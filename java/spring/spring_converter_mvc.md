# Spring MVC 的类型转换

## 1. 两条转换路径

Spring MVC 处理一次请求时，类型转换发生在两个方向：进入控制器方法的参数，以及从方法返回的结果。

参数一侧的转换按数据来源分成两条路径：

| 数据来源                 | 典型注解                                  | 转换机制                            |
| ------------------------ | ----------------------------------------- | ----------------------------------- |
| 请求参数、路径变量、请求头 | `@RequestParam`、`@PathVariable`、`@RequestHeader` | `ConversionService` + `WebDataBinder` |
| 表单字段到对象           | `@ModelAttribute`（或省略注解的对象参数） | `WebDataBinder` 逐字段绑定          |
| 请求体                   | `@RequestBody`                            | `HttpMessageConverter` 整体反序列化 |

返回值一侧则由返回值处理器决定如何写出：

| 返回值形式              | 处理机制                            |
| ----------------------- | ----------------------------------- |
| `@ResponseBody` 标注    | `HttpMessageConverter` 序列化为响应体 |
| `ResponseEntity<T>`     | 同上，同时携带状态码与响应头        |
| 未标注的 `String`       | 作为视图名交给视图解析器            |

两条路径的分工是：`ConversionService` 处理单个简单值的类型转换，`HttpMessageConverter` 处理整个请求体或响应体的序列化与反序列化。

## 2. 参数解析的入口：HandlerMethodArgumentResolver

控制器方法被调用前，Spring MVC 需要为每个方法参数准备好实参。这个职责由 `HandlerMethodArgumentResolver` 承担。

```
public interface HandlerMethodArgumentResolver {

    boolean supportsParameter(
            MethodParameter parameter);

    Object resolveArgument(
            MethodParameter parameter,
            ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest,
            WebDataBinderFactory binderFactory);
}
```

调用过程是：

1. `InvocableHandlerMethod` 遍历方法签名中的每个参数。
2. 对每个参数找到 `supportsParameter()` 返回 `true` 的解析器。
3. 由该解析器从请求中提取数据并完成类型转换，得到实参。
4. 全部参数就绪后反射调用控制器方法。

常见的解析器包括：

| 解析器                                    | 负责的参数                          |
| ----------------------------------------- | ----------------------------------- |
| `RequestParamMethodArgumentResolver`      | `@RequestParam` 及简单类型参数      |
| `PathVariableMethodArgumentResolver`      | `@PathVariable`                     |
| `RequestHeaderMethodArgumentResolver`     | `@RequestHeader`                    |
| `ModelAttributeMethodProcessor`           | `@ModelAttribute` 及未注解的对象参数 |
| `RequestResponseBodyMethodProcessor`      | `@RequestBody`                      |
| `HttpEntityMethodProcessor`               | `HttpEntity`、`RequestEntity`       |

不同的解析器使用不同的转换机制。前四类面向文本形式的请求数据，走 `ConversionService`；后两类面向请求体，走 `HttpMessageConverter`。

## 3. 简单参数的类型转换

### 3.1 命名值参数

`@RequestParam`、`@PathVariable`、`@RequestHeader` 取到的原始值都是字符串，需要转换为目标参数类型。

```
@GetMapping("/users/{id}")
public User getUser(
        @PathVariable Long id,
        @RequestParam(defaultValue = "1") Integer page) {
    ...
}
```

这类解析器继承自 `AbstractNamedValueMethodArgumentResolver`，内部创建 `WebDataBinder`，调用 `convertIfNecessary()` 完成转换。实际转换工作由 MVC 配置中的 `ConversionService` 执行，它是 `FormattingConversionService`，同时注册了常用转换器和格式化器。

因此，通过 `WebMvcConfigurer.addFormatters()` 注册的自定义 `Converter` 和 `Formatter`，对 `@RequestParam`、`@PathVariable` 同样生效：

```
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addFormatters(
            FormatterRegistry registry) {

        registry.addConverter(new UserIdConverter());
    }
}
```

注册后，`@RequestParam UserId id` 这样的参数可以直接使用。

转换失败时抛出 `MethodArgumentTypeMismatchException`，由 MVC 的异常处理机制转换为错误响应。

### 3.2 表单到对象的绑定

未加注解的对象参数（或 `@ModelAttribute` 标注的参数）由 `ModelAttributeMethodProcessor` 处理：

```
@PostMapping("/users")
public String create(UserForm form) {
    ...
}
```

`WebDataBinder` 将请求参数按名称匹配到对象的字段或 setter，逐个字段完成类型转换，最终组装成完整对象。每个字段的转换仍然走 `ConversionService`。

与 `@RequestBody` 的整体反序列化不同，这种绑定是逐字段进行的：某个字段转换失败不会中断整个绑定，错误会累积到 `BindingResult` 中。将 `BindingResult` 声明为紧随其后的参数即可接管错误处理；配合 `jakarta.validation` 注解时，校验失败默认抛出 `MethodArgumentNotValidException`。

### 3.3 @InitBinder：控制器级绑定定制

`@InitBinder` 方法在每次请求绑定前执行，可以向 `WebDataBinder` 注册仅对当前控制器生效的转换组件：

```
@Controller
public class UserController {

    @InitBinder
    public void initBinder(WebDataBinder binder) {
        binder.registerCustomEditor(
                LocalDate.class,
                new LocalDateEditor());
    }
}
```

`@InitBinder` 常用于注册 `PropertyEditor`、设置字段白名单（`setAllowedFields`）或禁止字段（`setDisallowedFields`）。它的作用范围默认是所在控制器，配合 `@ControllerAdvice` 可全局生效。

## 4. 请求体的转换：HttpMessageConverter

### 4.1 接口与处理流程

`@RequestBody` 参数由 `RequestResponseBodyMethodProcessor` 处理，它不逐字段绑定，而是把整个请求体交给 `HttpMessageConverter` 反序列化。

```
public interface HttpMessageConverter<T> {

    boolean canRead(Class<?> clazz, MediaType mediaType);

    boolean canWrite(Class<?> clazz, MediaType mediaType);

    List<MediaType> getSupportedMediaTypes();

    T read(Class<? extends T> clazz,
            HttpInputMessage inputMessage);

    void write(T t, MediaType contentType,
            HttpOutputMessage outputMessage);
}
```

读入时的选择逻辑是：

1. 从请求头取 `Content-Type`。
2. 遍历已注册的转换器，找到支持该媒体类型且 `canRead()` 返回 `true` 的第一个。
3. 由该转换器读取请求体并构造目标对象。

例如 `Content-Type: application/json` 的请求会命中 `MappingJackson2HttpMessageConverter`，由 Jackson 完成 JSON 到对象的反序列化。没有任何转换器匹配时抛出 `HttpMediaTypeNotSupportedException`；转换器匹配但内容解析失败时抛出 `HttpMessageNotReadableException`。

### 4.2 常用转换器

| 转换器                               | 处理的类型           | 媒体类型                                |
| ------------------------------------ | -------------------- | --------------------------------------- |
| `StringHttpMessageConverter`         | `String`             | `text/plain` 及任意类型                 |
| `MappingJackson2HttpMessageConverter`| 任意对象（JSON）     | `application/json`                      |
| `FormHttpMessageConverter`           | `MultiValueMap`      | `application/x-www-form-urlencoded`     |
| `ByteArrayHttpMessageConverter`      | `byte[]`             | `application/octet-stream` 及任意类型   |
| `ResourceHttpMessageConverter`       | `Resource`           | 任意类型                                |

实际的转换器列表由 classpath 决定：检测到 Jackson 才注册 JSON 转换器，检测到 JAXB 才注册 XML 转换器。

需要读取目标类型的泛型信息时（如 `List<User>` 请求体），框架使用 `GenericHttpMessageConverter`，它额外接收 `Type` 参数，避免泛型擦除导致元素类型丢失。

## 5. 返回值的转换

### 5.1 返回值处理器

控制器方法返回后，`HandlerMethodReturnValueHandler` 决定如何处理返回值：

```
public interface HandlerMethodReturnValueHandler {

    boolean supportsReturnType(
            MethodParameter returnType);

    void handleReturnValue(
            Object returnValue,
            MethodParameter returnType,
            ModelAndViewContainer mavContainer,
            NativeWebRequest webRequest);
}
```

`@ResponseBody` 标注的方法同样由 `RequestResponseBodyMethodProcessor` 处理——它同时实现参数解析器和返回值处理器两个接口，`@RequestBody` 进、`@ResponseBody` 出，共用同一套消息转换器。

### 5.2 @ResponseBody 的序列化

```
@GetMapping("/users/{id}")
@ResponseBody
public User getUser(@PathVariable Long id) {
    return userService.findById(id);
}
```

写出时的选择逻辑是：

1. 从请求的 `Accept` 头解析可接受的媒体类型列表。
2. 结合返回值类型，找到 `canWrite()` 返回 `true` 且媒体类型兼容的第一个转换器。
3. 由该转换器将对象序列化写入响应体，并设置响应的 `Content-Type`。

这就是内容协商：同一个端点，客户端声明 `Accept: application/json` 得到 JSON，声明 `Accept: application/xml` 且注册了 XML 转换器时得到 XML。客户端可接受的类型与转换器支持的类型没有交集时，抛出 `HttpMediaTypeNotAcceptableException`。

`ResponseEntity<T>` 由 `HttpEntityMethodProcessor` 处理，序列化机制相同，只是额外携带状态码和响应头。

### 5.3 String 返回值的两种含义

`String` 返回值在未标注 `@ResponseBody` 时被 `ViewNameMethodReturnValueHandler` 当作视图名，交给视图解析器渲染模板；标注 `@ResponseBody` 时则由 `StringHttpMessageConverter` 原样写入响应体。

```
@GetMapping("/page")
public String page() {
    return "user/list";          // 视图名
}

@GetMapping("/text")
@ResponseBody
public String text() {
    return "user/list";          // 响应体文本
}
```

REST 接口中如果返回 `String` 却没有加 `@ResponseBody`，框架会去查找名为该字符串的视图，这是常见的配置错误。

## 6. 两种转换机制的分工

| 对比项       | ConversionService / WebDataBinder        | HttpMessageConverter                |
| ------------ | ---------------------------------------- | ----------------------------------- |
| 处理对象     | 单个简单值或对象的单个字段               | 整个请求体 / 响应体                 |
| 输入形式     | 文本形式的参数值                         | 结构化文档（JSON、XML、表单等）     |
| 匹配依据     | 源类型与目标类型                         | 媒体类型与目标类型                  |
| 粒度         | 逐值、逐字段                             | 整体序列化 / 反序列化               |
| 自定义方式   | 注册 `Converter`、`Formatter`            | 注册或替换消息转换器                |
| 典型失败异常 | `MethodArgumentTypeMismatchException`    | `HttpMessageNotReadableException`   |

同一个请求中两者可以叠加使用：`@RequestParam` 的标量参数走 `ConversionService`，`@RequestBody` 的复杂对象走消息转换器。

## 7. 自定义扩展点

### 7.1 扩展参数绑定

注册 `Converter` 或 `Formatter`，对所有走 `ConversionService` 的参数生效：

```
@Override
public void addFormatters(FormatterRegistry registry) {
    registry.addConverter(new UserIdConverter());
    registry.addFormatter(new LocalDateFormatter());
}
```

针对特定参数位置的转换规则，用 `@InitBinder` 在控制器级别注册。

### 7.2 扩展消息转换器

`WebMvcConfigurer` 提供两个方法：

```
@Override
public void extendMessageConverters(
        List<HttpMessageConverter<?>> converters) {

    converters.add(0, new CustomMessageConverter());
}

@Override
public void configureMessageConverters(
        List<HttpMessageConverter<?>> converters) {

    converters.add(new CustomMessageConverter());
}
```

区别在于：`extendMessageConverters()` 在默认转换器列表的基础上调整，可以做插入、替换、排序；`configureMessageConverters()` 一旦添加了任何转换器，框架就不再注册默认列表，全部转换器由配置方提供。只想增加一种格式时，应使用前者。

### 7.3 自定义参数解析器

当现有注解无法表达参数的获取逻辑时，可以实现 `HandlerMethodArgumentResolver` 并注册：

```
@Override
public void addArgumentResolvers(
        List<HandlerMethodArgumentResolver> resolvers) {

    resolvers.add(new CurrentUserArgumentResolver());
}
```

解析器内部可以使用 `ConversionService`，也可以直接构造对象，转换路径由实现自行决定。返回值一侧对应的是实现 `HandlerMethodReturnValueHandler` 并通过 `addReturnValueHandlers()` 注册。