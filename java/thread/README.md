# Java 线程

从线程怎么映射到操作系统，到内存可见性，再到锁和线程池，一条线下来。

## 模型

- [JVM 线程架构](thread.md)，Java 线程跟内核线程是 1:1。`Thread` 对象在堆上，真正干活的是 HotSpot 的 `JavaThread`。

## 内存模型

- [JMM](thread_mem_model.md)，多线程下的可见性和有序性。主内存与工作内存、八种内存操作，还有 happens-before 规则。

## 锁

- [锁机制与实现](thread_lock.md)，锁的开销、竞争、粒度这些概念先理清。悲观锁与乐观锁，synchronized 的状态升级，AQS 是重点。

## 并发控制

- [线程安全](thread_safe.md)，什么样的代码算线程安全。原子性、可见性、有序性三个问题，互斥同步和非阻塞同步两条解法。
- [线程池](thread_pool.md)，池化是为了少创建少销毁。核心参数、阻塞队列、拒绝策略配错就是事故。