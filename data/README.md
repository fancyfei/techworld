# 数据

存数据、查数据、算数据，从关系库到大数据的几套体系。

## 数据库

- [数据库概念与产品](database.md)，先把词分清。数据、DB、DBMS、DBS 不是一回事，再往下看数据模型和范式。
- [数据库的体系与应用](database/README.md)，不讲具体产品，讲通用原理。三级模式、存储、索引、恢复、事务。
- [中国数据库 40 年](database_in_china_40y.md)，从引进 Oracle 到去 IOE，再到国产自研，一段行业史。

## 搜索与日志

- [Elasticsearch](es/README.md)，倒排索引的搜索引擎。索引管理、集群部署，以及配合 Filebeat 做日志采集。

## 大数据

- [Hadoop](hadoop/README.md)，离线体系。HDFS 存、MapReduce 算、YARN 调度，三件套。
- [HBase](hbase/README.md)，HDFS 之上的列式 NoSQL。靠 rowkey 随机读写，适合海量松散数据。

## 实时计算

- [Storm](storm/README.md)，流式处理，一条一条算，跟 Hadoop 一批一批算是两个路子。