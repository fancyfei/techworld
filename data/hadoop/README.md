# Hadoop

大数据的起点，三个组件撑起一套离线体系。

## 总览

- [Hadoop 概述](hadoop.md)，事实上的大数据标准。源自 Google 三篇论文，核心是 HDFS、MapReduce、YARN。

## HDFS

存的部分，能堆海量文件。

- [HDFS 架构](hadoop_hdfs.md)，文件切块、多副本、多机并行读。大文件友好，小文件是硬伤。
- [数据存储结构](hadoop_hdfs_data_files.md)，NameNode、Secondary NameNode、DataNode 各自的目录里有什么。
- [配置与管理](hadoop_hdfs_setup.md)，集群怎么装怎么起。至少要三个节点才算健康。
- [Java 操作 HDFS](hadoop_hdfs_java.md)，用 `FileSystem` 接口读写文件，注意 Jar 包版本要跟服务端一致。

## MapReduce

算的部分，分而治之。

- [MapReduce 框架](hadoop_mr.md)，先 Map 再 Reduce。数据切块、并行处理、归集输出，中间靠 shuffle 串起来。
- [算法与编程模式](hadoop_mr_algorithm.md)，map 和 reduce 本是函数式里的概念，Hadoop 把它并行化了。
- [程序框架](hadoop_mr_class.md)，写 MR 程序要实现的接口。Mapper 管分析，Reducer 管归集。

## YARN

调度的部分，把资源管理独立出来了。

- [YARN 架构](hadoop_yarn.md)，ResourceManager 加 NodeManager 的 master/slave 结构，解决 MapReduce 一代理资源的毛病。
- [YARN 安装配置](hadoop_yarn_setup.md)，跟 Hadoop 包一起装，RM 和 NM 可以分开部署。

## 安装与目录

- [集群搭建](hadoop_cluster_setup.md)，HDFS 集群和 YARN 集群怎么配。计算往数据边上靠，NM 和 DN 通常放一起。
- [目录结构](hadoop_setting_files.md)，bin、etc、sbin、lib 各放什么。
- [配置文件说明](hadoop_shell_files.md)，几个 xml 配置文件分别管哪块，启动脚本在哪。