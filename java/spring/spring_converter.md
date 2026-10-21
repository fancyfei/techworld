# Spring 类型转换体系

Spring 的类型转换经历了三个主要阶段：从线程不安全的经典组件，到轻量级的单向转换器，再到支持复杂泛型与上下文的高级转换器。

## 1. 类型转换体系概览

Spring 的类型转换体系主要由 `Converter`、`ConverterFactory`、`GenericConverter`、`ConversionService` 和 `Formatter` 等接口组成。

不同接口承担不同职责：

| 接口 / 组件              | 核心职责                           |
| ------------------------ | ---------------------------------- |
| `Converter<S, T>`        | 定义源类型到目标类型的转换         |
| `ConverterFactory<S, R>` | 为同一目标类型体系提供多个转换器   |
| `GenericConverter`       | 支持多个源类型、目标类型及条件转换 |
| `ConditionalConverter`   | 根据类型及上下文条件判断是否适用   |
| `ConversionService`      | 提供统一的类型转换入口             |
| `Formatter<T>`           | 处理面向文本的解析与格式化         |
| `PropertyEditor`         | 基于 JavaBeans 的传统类型转换机制  |

Spring 类型转换体系的核心是将转换规则的定义、转换器的注册与转换器的调用分离。

业务代码不需要直接依赖某个具体转换器，而是通过 `ConversionService` 请求指定类型之间的转换。

```
ConversionService conversionService = ...;

Integer value = conversionService.convert("123", Integer.class);
```

调用方只需要指定源数据和目标类型，不需要了解具体使用哪个转换器。

整个体系的核心分工是：转换器定义具体规则，注册机制管理规则，转换服务负责匹配和执行，格式化器处理带有文本格式及区域设置要求的转换。

## 2. 转换器接口

### 2.1 Converter：基础类型转换

`Converter<S, T>` 是 Spring 类型转换体系中最基础的转换器接口。

```
@FunctionalInterface
public interface Converter<S, T> {

    T convert(S source);
}
```

其中：

- `S`：源类型。
- `T`：目标类型。
- `convert()`：执行实际转换。

例如，将字符串转换为自定义业务对象：

```
public class UserIdConverter
        implements Converter<String, UserId> {

    @Override
    public UserId convert(String source) {
        if (source == null || source.isBlank()) {
            return null;
        }

        return new UserId(Long.parseLong(source));
    }
}
public record UserId(Long value) {
}
```

该转换器只负责一种明确的类型转换，不负责自身注册，也不负责判断当前场景是否需要转换。

#### 适用场景与局限

`Converter<S, T>` 适用于源类型和目标类型明确的场景。

典型场景包括：

- `String` 转换为业务枚举。
- `String` 转换为业务 ID。
- DTO 字段转换为领域对象。
- 一个业务类型转换为另一个业务类型。

它的局限是源类型和目标类型都由泛型固定。如果一个目标类型有多种源类型，或者转换规则需要根据目标类型的泛型信息进行选择，就需要其他接口。

### 2.2 ConverterFactory：一类目标类型的转换

`ConverterFactory<S, R>` 用于处理具有共同父类型的目标类型。

```
public interface ConverterFactory<S, R> {

    <T extends R> Converter<S, T> getConverter(
            Class<T> targetType);
}
```

其中，`S` 是源类型，`R` 是目标类型的共同父类型，实际目标类型 `T` 必须继承或实现 `R`。

例如，字符串转换为不同的枚举类型。

```
public class StringToEnumConverterFactory
        implements ConverterFactory<String, Enum> {

    @Override
    public <T extends Enum> Converter<String, T>
            getConverter(Class<T> targetType) {

        return source -> (T) Enum.valueOf(
                targetType,
                source.trim()
        );
    }
}
```

这里使用原始类型 `Enum` 会产生 unchecked 编译警告，但这是官方惯例——Spring 内置的 `StringToEnumConverterFactory` 也是同样的写法。

调用时，传入不同的目标枚举类型：

```
Status status = conversionService.convert(
        "ACTIVE", Status.class);

OrderType type = conversionService.convert(
        "NORMAL", OrderType.class);
```

同一个工厂可以根据目标类型生成不同的转换器。

`ConverterFactory` 适合目标类型属于同一继承体系、但实际目标类型不固定的场景。

### 2.3 GenericConverter：通用类型转换

#### GenericConverter 接口

`GenericConverter` 允许一个转换器支持多个源类型与目标类型。

```
public interface GenericConverter {

    Set<ConvertiblePair> getConvertibleTypes();

    Object convert(
            Object source,
            TypeDescriptor sourceType,
            TypeDescriptor targetType);
}
```

与 `Converter<S, T>` 相比，它有两个重要特点：

1. 可以声明多个源类型与目标类型组合。
2. 可以通过 `TypeDescriptor` 获取更丰富的类型信息。

`TypeDescriptor` 不仅能描述原始类型，还能提供字段、方法参数、注解以及集合元素、Map 键和值等泛型相关信息。

例如：

```
List<String> source;
List<Integer> target;
```

两者的原始类型都是 `List`，但元素类型不同。只检查 `List.class` 无法区分这两种转换需求。

#### 声明支持的类型组合

```
public class CustomGenericConverter
        implements GenericConverter {

    @Override
    public Set<ConvertiblePair> getConvertibleTypes() {
        return Set.of(
            new ConvertiblePair(String.class, UserId.class),
            new ConvertiblePair(String.class, OrderId.class)
        );
    }

    @Override
    public Object convert(
            Object source,
            TypeDescriptor sourceType,
            TypeDescriptor targetType) {

        String value = source.toString();

        if (targetType.getType() == UserId.class) {
            return new UserId(Long.parseLong(value));
        }

        if (targetType.getType() == OrderId.class) {
            return new OrderId(Long.parseLong(value));
        }

        throw new IllegalArgumentException(
                "Unsupported target type");
    }
}
```

这里的 `UserId` 和 `OrderId` 代表两个自定义类型。

对于需要读取目标字段注解、处理泛型容器或者支持多种类型组合的转换逻辑，`GenericConverter` 比简单的 `Converter` 更灵活。

#### ConditionalConverter：条件转换

`ConditionalConverter` 用于判断某个转换器是否适用于当前类型组合。

```
public interface ConditionalConverter {

    boolean matches(
            TypeDescriptor sourceType,
            TypeDescriptor targetType);
}
```

`GenericConverter` 可以同时实现 `ConditionalConverter`：

```
public class AnnotatedConverter
        implements GenericConverter, ConditionalConverter {

    @Override
    public boolean matches(
            TypeDescriptor sourceType,
            TypeDescriptor targetType) {

        return targetType.hasAnnotation(ConvertByCode.class);
    }

    // 其他 GenericConverter 方法省略
}
```

这类转换器可以根据目标字段的注解决定是否参与转换。例如，只有标注了 `@ConvertByCode` 的字段才应用特定的业务转换规则。

`ConditionalConverter` 本身不是完整的转换器，它只负责判断适用条件，通常与 `GenericConverter` 等转换接口组合使用。

## 3. ConversionService：统一转换入口

### 3.1 核心接口

`ConversionService` 将各种转换器统一管理起来，对外提供一致的调用接口。

```
public interface ConversionService {

    boolean canConvert(
            Class<?> sourceType,
            Class<?> targetType);

    <T> T convert(
            Object source,
            Class<T> targetType);

    boolean canConvert(
            TypeDescriptor sourceType,
            TypeDescriptor targetType);

    Object convert(
            Object source,
            TypeDescriptor sourceType,
            TypeDescriptor targetType);
}
```

它的职责包括：

- 判断指定类型之间是否存在可用转换路径。
- 根据源类型和目标类型查找转换器。
- 执行转换。
- 支持基于 `TypeDescriptor` 的转换。
- 在需要时处理集合、数组等嵌套类型转换。

业务代码通常依赖 `ConversionService`，而不是直接依赖某个转换器实现。

### 3.2 DefaultConversionService 与 GenericConversionService

`DefaultConversionService` 是 Spring 提供的通用转换服务实现，内置了大量常见转换规则。

```
DefaultConversionService service =
        new DefaultConversionService();

Integer number = service.convert("123", Integer.class);

Boolean enabled = service.convert("true", Boolean.class);
```

它还提供注册自定义转换器的能力：

```
service.addConverter(new UserIdConverter());
```

Spring 同时提供 `GenericConversionService` 作为转换服务的基础实现。它主要负责转换器注册、查找和调用；`DefaultConversionService` 则在此基础上注册了一批常用转换器。

### 3.3 转换器注册

`ConverterRegistry` 是转换器注册相关的接口，`GenericConversionService` 实现了该接口。

常用注册方法包括：

```
void addConverter(Converter<?, ?> converter);

void addConverter(
        Class<?> sourceType,
        Class<?> targetType,
        Converter<?, ?> converter);

void addConverterFactory(
        ConverterFactory<?, ?> factory);

void addConverter(GenericConverter converter);
```

实际使用时，通常由框架配置阶段完成转换器注册，再由业务代码调用转换服务。

自定义转换器注册到某个 `ConversionService`，并不意味着它会自动注册到应用中的所有转换服务。Spring 容器、数据绑定组件和其他基础设施可能使用不同的转换配置。

### 3.4 转换过程

以如下调用为例：

```
Integer value =
        conversionService.convert("123", Integer.class);
```

其核心执行过程可以简化为：

1. 调用 `ConversionService.convert()`，传入源对象、源类型和目标类型。
2. 查找匹配的转换器，涉及类型组合匹配、条件匹配和转换器缓存。
3. 执行转换，调用具体的 `Converter` 或 `GenericConverter`。
4. 返回目标类型对象。

对于集合、数组等类型，转换过程可能涉及嵌套元素的递归转换。例如，`List<String>` 转换为 `List<Integer>` 时，框架可以先识别集合类型，再逐个转换元素。

转换器查找并不是每次都从头遍历所有转换器。`GenericConversionService` 会缓存转换器查找结果，以减少重复查找的开销。

## 4. 集合、数组与泛型转换

Spring 类型转换体系不仅处理简单类型之间的转换，还能处理容器类型。

```
DefaultConversionService service =
        new DefaultConversionService();

String[] source = {"1", "2", "3"};

List<Integer> result = (List<Integer>) service.convert(
        source,
        TypeDescriptor.valueOf(String[].class),
        new TypeDescriptor(
                ResolvableType.forClassWithGenerics(
                        List.class, Integer.class),
                List.class,
                null
        )
);
```

这段代码通过 `TypeDescriptor` 指定目标集合的元素类型。构造参数依次是描述泛型信息的 `ResolvableType`、原始类型和源类型描述；其中 `ResolvableType` 是 Spring 对 Java 泛型类型系统的封装，这里只需知道它用于携带 `List<Integer>` 的完整泛型信息。

普通的 `convert(source, List.class)` 无法单独表达 `List<Integer>` 中的 `Integer` 元素类型。需要明确泛型信息时，应使用带 `TypeDescriptor` 的重载方法。

常见的容器转换包括：

- 数组与集合之间的转换。
- 集合元素类型转换。
- Map 键和值的类型转换。
- 嵌套容器的元素转换。

实际是否支持某种转换，取决于已注册的转换器以及框架提供的容器转换规则。

## 5. Formatter 与 PropertyEditor

### 5.1 Formatter：面向文本的格式化转换

`Formatter<T>` 面向文本解析与格式化，常用于日期、数字等具有展示格式的类型。

```
public interface Formatter<T>
        extends Printer<T>, Parser<T> {
}
```

其中：

- `Printer<T>`：将对象格式化为字符串。
- `Parser<T>`：将字符串解析为对象。

例如：

```
public class LocalDateFormatter
        implements Formatter<LocalDate> {

    private final DateTimeFormatter formatter =
            DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Override
    public LocalDate parse(
            String text, Locale locale) {

        return LocalDate.parse(text, formatter);
    }

    @Override
    public String print(
            LocalDate object, Locale locale) {

        return formatter.format(object);
    }
}
```

与 `Converter<String, LocalDate>` 相比，`Formatter` 明确包含 `Locale` 参数，更适合需要本地化处理的文本转换场景。

在 Spring MVC 中，格式化器常用于请求参数、表单字段等文本数据的解析和输出。

`Formatter` 与 `ConversionService` 并非相互独立的两套体系。`FormattingConversionService` 同时实现了格式化器注册和转换服务，将转换器和格式化器统一管理，Spring MVC 默认使用的就是它。

### 5.2 PropertyEditor：传统类型转换机制

`PropertyEditor` 来自 JavaBeans 体系，是 Spring 早期广泛使用的类型转换机制。

其核心接口包含：

```
void setAsText(String text);

String getAsText();

Object getValue();

void setValue(Object value);
```

典型用法是将字符串解析为某种属性类型：

```
public class UserIdEditor extends PropertyEditorSupport {

    @Override
    public void setAsText(String text) {
        setValue(new UserId(Long.parseLong(text)));
    }
}
```

`PropertyEditor` 与现代转换体系的主要区别如下：

| 对比项           | PropertyEditor         | Converter                |
| ---------------- | ---------------------- | ------------------------ |
| 类型定义         | 运行时设置和获取对象   | 泛型声明源类型与目标类型 |
| 状态管理         | 通常具有可变状态       | 通常设计为无状态         |
| 文本解析         | 原生支持               | 通过指定源类型转换       |
| Locale 支持      | 没有统一的 Locale 参数 | 可结合 Formatter         |
| 泛型容器         | 支持能力有限           | 支持 `TypeDescriptor`    |
| 现代 Spring 使用 | 兼容旧机制             | 推荐用于一般类型转换     |

`PropertyEditor` 仍用于部分传统数据绑定场景，但在需要定义通用类型转换规则时，通常优先使用 `Converter` 或 `GenericConverter`。

## 6. 容器与数据绑定中的类型转换

Spring 类型转换不只是一个独立工具，还被容器属性注入和数据绑定等基础设施使用。

### 6.1 `@Value` 属性注入

```
@Value("${app.timeout:30}")
private Integer timeout;
```

配置文件中的属性通常以字符串形式提供，注入时需要将其转换为目标字段类型。

在 Bean 工厂处理属性注入的过程中，Spring 会结合 Bean 定义、类型转换器以及相关属性处理机制完成转换。具体使用哪个转换组件，取决于注入路径和容器配置。

### 6.2 Spring MVC 请求参数

```
@GetMapping("/users")
public User getUser(@RequestParam Long id) {
    return userService.findById(id);
}
```

请求参数 `id` 最初是文本数据，Spring MVC 需要将其转换为 `Long`。

这一转换由 `WebDataBinder` 完成——它是 Spring MVC 数据绑定的核心组件，内部通过 `ConversionService` 执行类型转换。无法转换时，通常会产生类型转换异常，并由 MVC 的参数解析和异常处理机制进一步处理。

### 6.3 自定义转换器注册

在传统 Spring MVC 配置中，可以通过 `FormattingConversionServiceFactoryBean` 配置转换服务，也可以通过 MVC 的转换器注册扩展点添加转换器。

Spring Boot 项目中，则可以通过 `WebMvcConfigurer` 注册 MVC 使用的转换器：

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