# HBase

建在 HDFS 上的列式 NoSQL，主打海量数据的随机读写。

## 入门

- [HBase 概述](hbase.md)，它是什么、不是什么。Bigtable 的开源实现，Master/Slave 架构，靠 Zookeeper 协调。

## 数据模型与存储

- [数据结构](hbase_data_structure.md)，按行键、列族、时间戳来组织。只支持单行事务，检索只能走 rowkey。
- [存储设计](hbase_data_store.md)，逻辑上是表，物理上是 Region、Store、MemStore、HFile 这几层。
- [写入流程](hbase_data_write.md)，先写 HLog 再写 MemStore，满了刷成 HFile。写快是因为顺序写。
- [读取流程](hbase_data_read.md)，多层缓存挡在前面。客户端缓存元数据，Region 里先查 MemStore 再查 BlockCache 和 HFile。

## 使用与运维

- [安装配置](hbase_setup.md)，依赖 HDFS 和 Zookeeper。版本选型要注意，0.98、1.2.6 用得比较多。
- [Java 操作](hbase_data_java.md)，原生 API 在 `org.apache.hadoop.hbase.client` 包下，其余语言走 Thrift。