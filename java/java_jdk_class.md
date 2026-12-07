# Java 的核心类体系概览

Java 是单根继承语言：除八种基本数据类型（`byte`、`short`、`int`、`long`、`float`、`double`、`boolean`、`char`）外，所有类型都直接或间接继承自 `java.lang.Object`。

继承关系由此分成两条线：

- 类只能单继承，沿 `Object` 向下单链延伸；
- 接口可以多继承，一个类型可以横向组合多个父接口。

JDK 的核心类型按根类型划分为六个家族：

| 家族     | 根类型                                            | 形态   | 成员                                          |
| -------- | ------------------------------------------------- | ------ | --------------------------------------------- |
| 类层次根 | `Object`                                          | 类     | 全部类与数组                                  |
| 基础类型 | `Number`                                          | 抽象类 | 六个数值包装类，及 `String`、`Class`、`Enum`  |
| 异常     | `Throwable`                                       | 类     | `Error`、`Exception`                          |
| 容器     | `Iterable`、`Map`                                 | 接口   | `Collection`、`List`、`Set`、`Queue` 及实现类 |
| I/O      | `InputStream`、`OutputStream`、`Reader`、`Writer` | 抽象类 | 字节流与字符流实现                            |
| 并发     | `Runnable`、`Executor`、`Lock`                    | 接口   | 线程池、锁、原子类                            |

核心类体系如下图：

![arch](D:\workspace\WorkBuddy\知识库\java_jdk_class_arch.png)

## 顶层基类：`java.lang.Object`

`Object` 是类层次结构的根，定义了所有对象共享的行为。数组也是对象，同样继承 `Object`。

- 比较与哈希：`equals()`、`hashCode()`。
- 表示与克隆：`toString()`、`getClass()`、`clone()`。
- 线程协作：`wait()`、`notify()`、`notifyAll()`。

## 常用基础与包装类（`java.lang.*`）

`java.lang` 包默认导入，其中的类型无需 `import`。

- 数值包装类：`Byte`、`Short`、`Integer`、`Long`、`Float`、`Double` 继承抽象类 `Number`，`Number` 再继承 `Object`。`Integer` → `Number` → `Object` 是 JDK 中最短的一条可观察继承链。包装类与基本类型由编译器自动装箱、拆箱衔接；`Integer` 缓存 -128 至 127 的值，该区间内 `==` 与 `equals` 结果一致，区间外 `==` 比较的是对象地址。
- `Boolean`、`Character` 直接继承 `Object`，与 `Number` 无继承关系。
- 字符串类：`String` 不可变、`final`、实现 `CharSequence`；`StringBuilder` 可变、非线程安全；`StringBuffer` 可变、方法同步，线程安全。
- `Class`：反射入口。每个已加载的类型对应唯一 `Class` 实例，通过 `getClass()` 或 `X.class` 获取。
- `Enum`：所有枚举类型的隐式父类，本身是抽象类，不能手工继承。枚举常量在类初始化阶段创建，由 JVM 保证只执行一次，因此天然是单例。
- `System`、`Math`：工具类，构造器私有，仅提供静态方法。

## 集合框架（`java.util.*`）

容器分为两条互不隶属的接口线：`Collection` 是单列集合，继承 `Iterable`，for-each 循环依赖这条继承关系；`Map` 是双列键值映射，不继承 `Collection`。

- `Collection` →
  - `List`：`ArrayList`、`LinkedList`、`Vector`。有序、可重复、按索引访问。
  - `Set`：`HashSet`、`LinkedHashSet`、`TreeSet`。元素唯一，三者分别按哈希无序、插入顺序、比较器顺序组织。
  - `Queue` / `Deque`：`PriorityQueue`、`ArrayDeque`、`LinkedList`。FIFO 队列或双端队列，`PriorityQueue` 按优先级出队。

- `Map`→
  - `HashMap`、`LinkedHashMap`、`ConcurrentHashMap`。键唯一。
  - `SortedMap` / `NavigableMap` → `TreeMap`。按键排序，支持范围查询。


> `Vector` 是 JDK 1.2 引入集合框架之前的遗留类，方法全部同步，单线程下开销高于 `ArrayList`。`Hashtable` 同理，被 `ConcurrentHashMap` 取代。

## 异常体系（`java.lang.Throwable`）

`Throwable` 是所有可抛出对象的根，只有它的子类实例才能被 `throw` 抛出或 `catch` 捕获。两个直接子类：

- `Error`：JVM 层面的严重故障，如 `OutOfMemoryError`、`StackOverflowError`。应用不捕获，也无法可靠恢复。
- `Exception`：应用可处理的异常，按编译期是否检查再分两支。
  - 受检异常：编译器强制要求 `catch` 捕获或在方法签名上 `throws` 声明，否则编译失败。代表为 `IOException`、`SQLException`、`ClassNotFoundException`。
  - 非受检异常（`RuntimeException` 及其子类）：编译期不检查，多由空引用、下标越界、非法参数触发，如 `NullPointerException`、`IndexOutOfBoundsException`、`IllegalArgumentException`。

> `Throwable` 自身还维护异常链：`initCause()` 与构造器接收的 `cause` 参数记录下层异常，`getCause()` 逐层追溯，`printStackTrace()` 输出的调用栈由此串联。

## I/O 与 NIO（`java.io.*` / `java.nio.*`）

`java.io` 用四个抽象基类切分两个维度：数据单位乘以传输方向。

- 字节流（8 位字节，处理二进制文件、图片、音视频、序列化对象）：
  - 输入：`InputStream` → `FileInputStream`、`BufferedInputStream`、`ObjectInputStream`
  - 输出：`OutputStream` → `FileOutputStream`、`BufferedOutputStream`、`ObjectOutputStream`
- 字符流（16 位 `char`，处理文本，内部按 `Charset` 编解码）：
  - 输入：`Reader` → `InputStreamReader`（`FileReader`）、`BufferedReader`
  - 输出：`Writer` → `OutputStreamWriter`（`FileWriter`）、`BufferedWriter`

四个基类都实现 `Closeable`，`Closeable` 继承自 `AutoCloseable`，因此所有流都可作为 try-with-resources 的资源，由编译器生成关闭调用。

> `InputStreamReader` 是字节到字符的桥接器，`FileReader` 是它的子类，字符集取自 `file.encoding`；JDK 11 起 `FileReader` 提供了显式指定字符集的构造器。

NIO（`java.nio.*`） 换了另一套模型：

- `Channel` 双向传输数据。
- `Buffer` 承载数据。
- `Selector` 负责多路复用。

`java.io` 的流单向且阻塞，读写未完成时线程挂起；NIO 的通道可注册到选择器上，单线程轮询多个连接的就绪状态，这是它支撑高并发连接的机制基础。

## 并发与线程体系（`java.lang.Thread` / `java.util.concurrent.*`）

按职责分为三层：任务定义、任务执行、执行控制。

- 任务定义：
  - `Runnable` 无返回值、不能抛出受检异常；
  - `Callable<V>` 有返回值、可抛出异常。
  - 两者都只描述任务，不绑定执行方式。
- 线程与执行器：
  - `Thread` 实现 `Runnable`，是任务的执行载体。
  - 执行器是一条接口与抽象类的继承链：`Executor` → `ExecutorService` → `AbstractExecutorService` → `ThreadPoolExecutor`；`ScheduledThreadPoolExecutor` 继承 `ThreadPoolExecutor`，在其上增加定时与周期调度。`Executors` 是工厂类，返回上述实现。
- 锁相关：
  - `Lock` 接口，`ReentrantLock` 实现它。
  - `ReadWriteLock` 接口，它分别返回读锁与写锁两个 `Lock` 实例，实现类为 `ReentrantReadWriteLock`。
  - 原子类如 `AtomicInteger` 基于 CAS 指令，不涉及锁。

