# JMM 与线程：可见性、有序性与线程间通信

## 1. JMM 与线程的内存抽象

### 1.1 JMM 管什么、不管什么

Java 多线程程序涉及三个层面的行为：

- 线程执行：线程按照程序逻辑执行指令，竞争 CPU、访问共享变量。
- 内存访问：线程读取和修改变量，可能涉及寄存器、处理器缓存以及主内存。
- 线程协作：线程通过共享变量、锁、等待通知等机制传递状态和协调执行顺序。

JMM（Java Memory Model，Java 内存模型）规定了多线程环境下共享变量的读写行为，以及一个线程的操作何时对另一个线程可见。

它定义的是 Java 程序与底层执行环境之间的内存语义约束。

### 1.2 主内存与工作内存

JMM 使用主内存和工作内存的抽象描述线程之间的内存交互，通过内存操作规则约束读取、写入以及同步行为。

![java_thread_mem](java_thread_mem.png)

- 主内存：表示共享变量所在的内存抽象。
- 工作内存：表示线程执行时使用的变量副本及其相关存储状态。

### 1.3 JMM 提供的同步机制

JMM 主要通过以下机制约束线程间的内存交互：

| 机制                   | 主要作用                                             |
| ---------------------- | ---------------------------------------------------- |
| `volatile`             | 保证特定变量的可见性，并约束相关内存操作的重排序     |
| `synchronized`         | 通过监视器锁建立互斥与内存可见性关系                 |
| `Lock`                 | 通过锁的获取与释放建立同步关系                       |
| `final`                | 在正确构造对象的前提下，提供初始化安全保证           |
| `Thread.start()`       | 保证启动线程之前的操作对新线程可见                   |
| `Thread.join()`        | 保证目标线程执行完成前的操作对成功返回的等待线程可见 |
| `java.util.concurrent` | 通过并发工具类提供明确的线程间内存语义               |

## 2. 可见性、原子性与有序性

### 2.1 普通变量不保证跨线程可见

普通变量的读写遵循 JMM 规定的内存模型。如果线程之间没有建立同步关系，一个线程完成了写操作，另一个线程不一定能观察到该写入。

例如：

```java
class Task {
    private boolean running = true;
    void stop() {
        running = false;
    }
    void execute() {
        while (running) {
            // 执行任务
        }
    }
}
```

如果一个线程调用 `execute()`，另一个线程调用 `stop()`，由于 `running` 没有建立跨线程的同步关系，执行线程可能无法观察到停止标志的修改。

编译器、运行时也可能在不违反 JMM 规则的前提下优化循环中的变量读取。

### 2.2 volatile 建立可见性

在上一个例子中，`running`修改为被`volatile` 修饰，当一个线程对 `running` 执行 `volatile` 写操作，另一个线程随后读取到该写入时，写入线程在此之前的操作也通过 `volatile` 的内存语义对读取线程可见。

但它不适合直接替代锁来保护多个变量之间的一致性约束，也不能保证复合操作的原子性。

### 2.3 synchronized 建立可见性

```java
class Task {
    private boolean running = true;

    synchronized void stop() {
        running = false;
    }

    synchronized boolean isRunning() {
        return running;
    }
}
```

这里两个方法使用同一个对象监视器。

线程 A 释放监视器之前的操作，对随后成功获取同一监视器的线程 B 可见。

### 2.4 复合操作的原子性

可见性解决"能不能看到"的问题，原子性解决"操作会不会被打断"的问题。下面的计数器是典型的原子性问题：

```java
class Counter {
    int count = 0;

    void increment() {
        count++;
    }
}
```

两个线程同时调用 `increment()` 时，`count++` 并不是一个不可分割的操作。

其逻辑过程可以理解为：

```java
int temp = count;  // 读取
temp = temp + 1;   // 计算
count = temp;      // 写回
```

假设初始值为 `0`，两个线程可能出现以下执行顺序：

| 执行步骤 | 线程 A           | 线程 B           |
| -------- | ---------------- | ---------------- |
| 1        | 读取 `count = 0` |                  |
| 2        |                  | 读取 `count = 0` |
| 3        | 计算得到 `1`     |                  |
| 4        |                  | 计算得到 `1`     |
| 5        | 写入 `1`         |                  |
| 6        |                  | 写入 `1`         |

最终结果为 `1`，而不是预期的 `2`。

这是典型的竞态条件与复合操作非原子性问题。

将变量声明为 `volatile` 不能解决这个问题，`volatile` 能保证读写的可见性和有序性，但 `count++` 仍然包含读取、计算和写入三个逻辑步骤，`volatile` 不能使其成为原子操作。

需要原子性时，可以使用原子类：

```java
AtomicInteger count = new AtomicInteger();

void increment() {
    count.incrementAndGet();
}
```

或者通过锁保护复合操作：

```java
synchronized void increment() {
    count++;
}
```

但如果多个变量必须保持整体一致性，原子类未必足够，需要根据业务约束使用锁或其他并发设计。

### 2.5 重排序与有序性约束

为了优化执行效率，编译器、运行时和处理器可能调整部分操作的执行顺序。只要调整不违反单线程程序必须遵守的语义约束，就是合法的。

但在多线程环境下，如果程序没有建立正确的同步关系，其他线程观察到的操作顺序可能与开发者预期不同。

例如：

```java
class Example {
    int data = 0;
    boolean ready = false;

    void writer() {
        data = 42;
        ready = true;
    }

    void reader() {
        if (ready) {
            System.out.println(data);
        }
    }
}
```

一个线程执行`writer()`后，当 `ready == true`时，另一个线程不一定能够读取到 `data == 42`。

将 `ready` 声明为 `volatile` 可以建立发布关系。

当 `reader()` 读取到 `ready == true` 时，`writer()` 对 `ready` 的 `volatile` 写操作与该读操作建立了同步关系，写入 `ready` 之前的 `data = 42` 对读取线程可见。

这里的关键在于 `volatile` 为线程间的内存访问建立了明确的顺序约束，而非让所有指令绝对按照源码顺序执行。

## 3. 线程中 happens-before 表现

happens-before 是理解 JMM 的核心规则。

如果操作 A happens-before 操作 B，那么 A 的执行结果对 B 可见，并且 JMM 对两者的顺序施加约束。happens-before 是对可见性与顺序的约束关系，只要执行结果满足该约束，底层仍允许重排序。

### 3.1 程序顺序规则

在同一个线程中，按照程序顺序排列的操作具有 happens-before 关系。

```java
int a = 1;
int b = a + 1;
```

对 `a` 的写入 happens-before 随后对 `a` 的读取。

这条规则保证的是符合单线程语义的结果，线程中的操作在底层不必严格按照源码顺序执行。

### 3.2 监视器锁规则

对同一把锁的解锁操作，happens-before 随后对这把锁的加锁操作。

```java
synchronized (lock) {
    sharedData = 100;
}
```

另一个线程随后成功进入同一把锁保护的代码块时，可以获得写入的可见性。

`java.util.concurrent.locks.Lock`（如 `ReentrantLock`）与 `synchronized` 具有相同的内存语义：对一个 `Lock` 的 `unlock()` happens-before 随后对同一个 `Lock` 的 `lock()`。

### 3.3 volatile 变量规则

对某个 `volatile` 变量的写操作，happens-before 随后对该变量的读操作。

```java
sharedData = 100;
ready = true; // volatile 写
```

另一个线程读取到 `ready == true` 后，必然看到 `sharedData = 100`。

### 3.4 线程启动与终止规则

线程 A 调用线程 B 的 `start()` 之前执行的操作，happens-before 线程 B 中的操作。

```java
int value = 100;

Thread thread = new Thread(() -> {
    System.out.println(value);
});

thread.start();
```

`value` 在启动线程之前完成写入，新线程能够看到该值。

线程中的所有操作 happens-before 另一个线程成功检测到该线程已经终止的操作，例如通过 `join()` 正常返回。

```java
class Worker {
    int result;

    void execute() throws InterruptedException {
        Thread thread = new Thread(() -> result = 100);

        thread.start();
        thread.join();

        System.out.println(result);
    }
}
```

`join()` 正常返回后，调用线程可以看到工作线程写入的 `result = 100`。

### 3.5 传递性

如果 A happens-before B，且 B happens-before C，那么 A happens-before C。

例如：

```java
int data = 0;
volatile boolean ready = false;

// 线程 A
data = 100;
ready = true;

// 线程 B
if (ready) {
    // 观察到 true 后执行
    // 读取 data
}
```

线程 A 中，`data = 100` 在 `ready = true` 之前执行。

线程 B 读取到 `ready == true` 后，能够获得该写入之前操作的可见性。

这个关系通过程序顺序、`volatile` 同步关系及其传递性建立。

### 3.6 final 与安全发布

`final` 字段在 JMM 中有特殊的初始化语义：只要对象的引用在构造函数完成之前没有逸出（this 逸出），构造函数中对 `final` 字段的写入，对任何能看到该对象引用的线程都可见，无需额外同步。

```java
class Config {
    final int timeout;

    Config(int timeout) {
        this.timeout = timeout;
    }
}
```

任何线程拿到正确构造完成的 `Config` 实例后，读取 `timeout` 一定能看到构造函数中写入的值。

这条保证的前提是对象被安全发布。常见的安全发布方式包括：

- 在静态初始化器中初始化对象引用。
- 将引用存入 `volatile` 字段或 `AtomicReference`。
- 通过锁保护的共享结构（如 `ConcurrentHashMap`）传递引用。
- 通过 `Thread.start()` 把引用传给新线程。

反之，如果构造函数中把 `this` 泄漏给其他线程（例如在构造函数里启动线程或注册监听器），`final` 的初始化安全保证即被破坏，其他线程可能观察到 `final` 字段的默认值。

## 4. 线程间通信与协作

线程通信可以分为共享内存通信和等待通知协作。

### 4.1 共享变量与锁传递数据

线程通过共享变量传递状态或数据。传递简单状态用 `volatile` 即可；传递数据并保证多个字段之间的一致性，通常使用锁：

```java
class Message {
    private String content;

    synchronized void send(String value) {
        content = value;
    }

    synchronized String receive() {
        return content;
    }
}
```

同一把锁同时保护数据访问与线程间的可见性。

不可变对象（修饰为 `final`）可以不加锁地在线程间传递，是共享可变状态之外的另一条路径。

### 4.2 wait / notify 协作

`wait()`、`notify()` 和 `notifyAll()` 通过对象监视器实现线程协作。

```java
class MessageBox {
    private String message;
    private boolean available;

    synchronized void put(String value)
            throws InterruptedException {
        while (available) {
            wait();
        }

        message = value;
        available = true;
        notifyAll();
    }

    synchronized String take()
            throws InterruptedException {
        while (!available) {
            wait();
        }

        String value = message;
        available = false;
        notifyAll();
        return value;
    }
}
// 这里使用 while 检查条件，而不是使用 if。线程从 wait() 返回时必须重新检查条件，因为可能发生虚假唤醒，也可能有其他线程先一步改变条件。
```

`wait()` 会释放当前对象的监视器，线程被唤醒后需要重新竞争监视器才能继续执行。

`notifyAll()` 负责通知等待线程，但被通知的线程不会立即执行，也不会立即获得锁。

## 5. 线程安全、并发工具与虚拟线程

### 5.1 线程安全问题分类

线程安全涉及可见性、原子性、有序性等多个维度：

| 问题     | 典型表现                                       | 常用解决方案                     |
| -------- | ---------------------------------------------- | -------------------------------- |
| 可见性   | 一个线程无法及时观察另一个线程的修改           | `volatile`、锁                   |
| 原子性   | 复合操作被多个线程交错执行                     | 锁、原子类                       |
| 有序性   | 线程观察到的执行顺序不符合预期                 | `volatile`、锁及其他同步机制     |
| 竞态条件 | 结果取决于线程交错执行顺序                     | 同步、消除共享可变状态           |
| 发布问题 | 对象引用被其他线程观察到时，初始化状态缺乏保证 | 安全发布、同步、正确使用 `final` |

### 5.2 JUC 工具类的内存语义

JMM 的内存语义除语言关键字外，还体现在 Java 并发工具类的 API 契约中。

常见工具类包括：

| 工具              | 主要用途           | 相关线程语义                                                 |
| ----------------- | ------------------ | ------------------------------------------------------------ |
| `AtomicInteger`   | 原子数值更新       | 原子操作及内存语义                                           |
| `CountDownLatch`  | 等待多个任务完成   | `countDown()` 前的操作，对因计数归零而成功从 `await()` 返回的线程可见 |
| `Semaphore`       | 控制并发访问数量   | 获取与释放许可具有同步语义                                   |
| `BlockingQueue`   | 生产者与消费者协作 | 放入元素之前的操作，对随后访问并移除该元素的线程可见         |
| `Future`          | 获取异步任务结果   | 异步计算中的操作，对成功从对应 `Future.get()` 返回的线程可见 |
| `ExecutorService` | 管理任务执行       | 提交任务前的操作，对任务执行中的操作可见；任务操作对成功获取结果的调用方可见 |

例如，使用 `CountDownLatch` 等待多个线程完成：

```java
CountDownLatch latch = new CountDownLatch(2);

Thread t1 = new Thread(() -> {
    result1 = calculate1();
    latch.countDown();
});

Thread t2 = new Thread(() -> {
    result2 = calculate2();
    latch.countDown();
});

t1.start();
t2.start();

latch.await();

// 两个任务完成后的结果可以安全读取
merge(result1, result2);
```

假设两个任务分别写入独立的结果变量，且都在 `countDown()` 前完成写入，那么主线程在 `await()` 因计数归零而正常返回后，可以看到两个任务写入的结果。

并发工具类的价值一方面在于减少手动管理锁的工作，另一方面在于通过明确的 API 语义建立正确的线程间同步关系。

### 5.3 虚拟线程不改变 JMM 规则

Java 21 正式引入虚拟线程。虚拟线程由 JVM 管理调度，可以在少量平台线程上执行大量虚拟线程任务。

虚拟线程改变的是线程的调度与资源使用方式，JMM 的基本规则不变。

```java
Thread.startVirtualThread(() -> {
    sharedData = 100;
});
```

创建虚拟线程并执行任务，其他线程不会自动获得安全读取 `sharedData` 的保证。跨线程的数据传递仍然需要符合 JMM 的同步规则。

例如：

```java
int[] result = new int[1];

Thread thread = Thread.startVirtualThread(() -> {
    result[0] = 100;
});

thread.join();

System.out.println(result[0]);
```

这里通过 `join()` 建立线程终止与后续读取之间的 happens-before 关系，读取结果具有明确的可见性保证。

虚拟线程与平台线程在调度实现上存在区别，但二者都遵循 Java 内存模型。虚拟线程解决的是线程资源与调度效率问题，共享变量的可见性、原子性和线程安全问题仍需按前几章的规则处理。
