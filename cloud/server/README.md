# 服务相关的设施与中间件

部署和运维的关注点。

## 服务器

- [Nginx](nginx/README.md)，Web 服务器兼反向代理。配置分块、四层与七层代理、rewrite 规则、性能调优都在里面。

## 监控

- [Prometheus](prometheus/README.md)，时序数据库加告警的一套方案。本身只管采集和触发，通知靠 Alertmanager，各种服务靠各自的 exporter 接入。