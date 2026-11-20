# InnoDB 体系架构

MySQL 的表存储引擎是插件式的，存储引擎基于表设置，不是基于数据库设置。InnoDB 是 MySQL 5.5 版本起的默认存储引擎。

InnoDB 面向在线事务处理（OLTP）场景，特点是行锁设计、支持外键、支持一致性非锁定读——默认的读取操作不加锁，由 MVCC 实现。

## 体系架构总览

InnoDB 存储引擎由两部分组成：

- 内存池：一组内存块，缓存数据页、索引页、重做日志等，并维护内部数据结构。
- 后台线程：负责刷新内存池中的数据，将修改过的数据落盘。

整体结构如图：

![mysql_innodb](mysql_innodb.png)

## 后台线程

InnoDB 是单进程多线程模型，后台线程分工如下：

- **Master Thread**：核心刷盘任务，包括脏页刷新、合并插入缓冲、回收 undo 页等。
- **IO Thread**：处理异步 IO 请求的回调。InnoDB 读写磁盘使用异步 IO，IO Thread 负责请求完成后的回调处理。
- **Purge Thread**：回收已提交事务不再需要的 undo 页。
- **Page Cleaner Thread**：独立执行脏页刷新，分担 Master Thread 的刷盘压力。

## 内存池

InnoDB 用缓冲池（Buffer Pool）缓存数据。读页时先查缓冲池：命中则直接返回，未命中则从磁盘读入并放入缓冲池。

![mysql_innodb_buffer_pool](mysql_innodb_buffer_pool.png)

缓冲池中缓存的内容包括：

- 索引页、数据页，占主要空间。
- undo 页。
- 插入缓冲（Insert Buffer）。
- 自适应哈希索引（Adaptive Hash Index）。
- 锁信息、数据字典信息。

内存池中还有重做日志缓冲（redo log buffer）。InnoDB 先将重做日志写入 redo log buffer，再按一定频率刷新到磁盘上的重做日志文件，即 WAL（Write-Ahead Logging）机制：日志先于数据落盘。

## 缓冲池的管理与 Checkpoint

InnoDB 用改进的 LRU 算法管理缓冲池，用三个链表组织页：

- **Free List**：空闲页列表。
- **LRU List**：已使用的页。InnoDB 在链表中设置 midpoint，将列表分为两段：midpoint 之前的 new 区存放活跃的热点数据，之后的 old 区存放即将淘汰的页。midpoint 默认位于列表的 5/8 处，由参数 `innodb_old_blocks_pct` 控制，默认值为 37，即新页插入到距尾端 37% 的位置。
- **Flush List**：脏页（被修改过的页）列表，指针指向 LRU List 中的页，按修改先后排序。

新读入的页不放到 LRU 头部，而是插入 midpoint 位置。全表扫描等操作会一次性读入大量仅当次有效的页，直接插入头部会把热点数据挤出缓冲池。页在 old 区被再次访问后，才移入 new 区；Free List 没有可用页时，淘汰 LRU List 尾端的页。

页被修改后成为脏页，加入 Flush List，由 Checkpoint 机制刷回磁盘。Checkpoint 解决三个问题：

- 缩短数据库恢复时间：只需重放最近一次 Checkpoint 之后的重做日志。
- 缓冲池空间不足：LRU 淘汰到脏页时，先将其刷新到磁盘。
- 重做日志空间不足：重做日志循环使用，复用日志空间前，把对应位置的脏页刷盘。

Checkpoint 分为两种：

- **Sharp Checkpoint**：数据库关闭时将所有脏页刷回磁盘。
- **Fuzzy Checkpoint**：数据库运行时周期性地只刷新一部分脏页。

## 逻辑存储结构

InnoDB 把数据逻辑地存放在表空间（Tablespace）中，表空间由段（segment）、区（extent）、页（page，又称块 block）、行（row）组成。

![mysql_innodb_storage](mysql_innodb_storage.png)

- 表空间：逻辑结构的最高层，由一个或多个磁盘文件组成。除表和索引外，还存放回滚段、双写缓冲区等。
- 段：表空间由段组成，常见的段有数据段、索引段、回滚段。
- 区：段由区组成，区由连续的页构成。
- 页：磁盘管理的最小单位，默认 16 KB，有数据页、undo 页、系统页等类型。
- 行：数据按行存放在页中，一个页最多存放 7992 行（16 KB/2 − 200）。

## 日志：undo log 与 binlog

### undo log

undo log 记录数据的逻辑变化，用于事务回滚，保证原子性：更新数据前先记录 undo log。

undo log 同时支撑 MVCC（多版本并发控制，保证一致性读）：事务修改数据时保留旧版本，其他事务可以读到修改前的数据。事务提交后，旧版本不立即删除，由 Purge Thread 最终清理。

undo log 分两种：

- insert undo log：由 insert 操作产生，事务提交后直接删除，不需要 purge。
- update undo log：由 delete 和 update 操作产生，需要提供 MVCC 支持，提交后放入 undo log 链表，等待 purge。

undo log 是逻辑日志：回滚时根据 undo 记录做反向操作，将数据逻辑地恢复到原状。对应的 redo log 是物理日志，记录数据页的物理修改。

### binlog

binlog 是 MySQL Server 层的逻辑日志，记录已提交事务对数据的修改。

binlog 有两个用途：

- 主从复制：从库重放主库的 binlog，实现主从同步。
- 基于时间点的数据还原。

事务提交时，binlog 与 InnoDB 的重做日志通过两阶段提交保证一致性：先写 redo log（prepare），再写 binlog，最后提交 redo log（commit），两个日志都写成功，事务才算完成。

binlog 的保留时间由 `binlog_expire_logs_seconds` 控制，超过期限的日志文件自动删除。MySQL 8.0.3 之前的版本使用 `expire_logs_days`，该参数在 8.0 中废弃、在 8.4 中移除。
