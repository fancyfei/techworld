# Elasticsearch

倒排索引打底，天然适合搜索和日志。

## 基础

- [ES 核心概念](elasticsearch.md)，它是什么。基于 Lucene 封装，RESTful 接口，JSON 存取，既是文档存储也是分析引擎。
- [索引管理](elasticsearch_index.md)，索引、mapping、document、field 的关系。对照关系库理解会快很多。
- [索引数据类型](elasticsearch_index_type.md)，mapping 定字段类型。不定义也行，ES 会动态推断，但线上最好自己控住。
- [索引模板](elasticsearch_template.md)，多索引时用来统一结构。按 pattern 匹配，order 定优先级。

## 运维

- [部署与配置](elasticsearch_setup.md)，集群怎么规划。主节点、数据节点、协调节点各管什么，资源需求不一样。

## 日志场景

- [Filebeat](filebeat.md)，轻量日志采集器。监控文件、读增量、记 offset，对应用无侵入。
- [Rollover](elasticsearch_rollover.md)，索引别无限长大。数据写别名，达到条件自动切到新索引，应用无感知。
- [Ingest](elasticsearch_ingest.md)，写入前先做一层处理。过滤、转换这些简单活可以不下发到 Logstash。