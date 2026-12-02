# MySQL

MySQL 的内容基本都绕不开 InnoDB，默认引擎就是它。

## 架构

- [MySQL 体系结构](mysql_structure.md)，单进程多线程。分三层：连接层、SQL 层、存储引擎层，引擎可插拔。
- [InnoDB 体系架构](mysql_innodb.md)，内存池加后台线程。缓冲池缓存数据页和索引页，后台线程负责刷盘。

## 索引

- [MySQL 索引详解](mysql_index.md)，B+ 树怎么组织的。16 KB 数据页，页内有序，叶子节点用双向链表串起来。

## 锁

- [MySQL 锁管理机制](mysql_lock.md)，事务隔离级别与三类读异常。锁是保证隔离性的手段，讲讲锁的类型和粒度。
- [SQL 加锁与排查](mysql_lock_sql.md)，具体一条 SQL 锁了哪些行。RR 和 RC 两种隔离级别下差别很大，要结合索引和执行计划看。

> 复制、分区这两块目前只有标题，还没写内容。