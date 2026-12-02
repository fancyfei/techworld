# Nginx 服务器

一款 Web 服务器兼反向代理，重点是稳、快、省资源。

## 入门

- [Nginx 概述](nginx.md)，它是什么、凭什么快。Master 带多个 Worker 的进程模型，异步非阻塞，热部署，以及几个典型使用场景。
- [Nginx 主要配置](nginx_config.md)，配置文件怎么分块。main、events、http、server、upstream、location、stream 各自管什么。

## 代理与转发

- [Nginx 代理](nginx_proxy.md)，正向代理和反向代理的区别。四层代理只转包，七层代理能看 URL，性能和控制力要做取舍。
- [Nginx rewrite 与 location](nginx_rewrite.md)，两者都能跳转，但用处不同。location 用正则把请求分到不同后端，rewrite 改内部路径。

## 调优

- [Nginx 性能配置项](nginx_performance.md)，几个关键参数。epoll、worker_connections、多核绑定这些怎么设。