# Storm

实时流处理，补 Hadoop 批处理够不着的地方。

- [Storm 总览](storm.md)，持续处理流数据。Nimbus 管分配，Supervisor 管执行，保证每条消息至少处理一次。
- [部署与配置](storm_setup.md)，集群怎么搭。Nimbus、Supervisor、Zookeeper 三者的分工和心跳机制。
- [编程模型](storm_java.md)，Spout 取数据，Bolt 做处理，拼成 Topology 提交上去跑。