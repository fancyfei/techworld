# 监控平台

Prometheus 这套监控方案，采集靠 exporter，告警靠 Alertmanager。

## 基础

- [Prometheus 概述](prometheus.md)，它是什么。时序数据库存指标，PromQL 查数据，pull 模式主动抓，配合 Grafana 展示。

## 告警

- [Alertmanager](prom_alert.md)，Prometheus 只负责触发，通知交给它。分组、去重、抑制、静默，以及路由到不同接收方。

## 各类监控对象

监控对象不同，换的都是 exporter，套路一致。

- [监控 Linux](prom_linux.md)，用 node_exporter 采集 CPU、内存、磁盘这些主机指标。
- [监控 MySQL](prom_mysql.md)，用 mysqld_exporter 采集读写、连接数、慢查询。
- [监控 Redis](prom_redis.md)，用 redis_exporter 采集 Key 数量、内存、命中率。
- [监控 RocketMQ](prom_rocketmq.md)，用 rocketmq-exporter 采集 TPS、QPS、生产和消费情况。
- [监控 Elasticsearch](prom_es.md)，用 elasticsearch_exporter 采集存储、内存、索引大小和查询指标。