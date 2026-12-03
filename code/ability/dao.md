# DAO 层框架的关注层次

DAO 层负责封装数据访问，涉及数据源、SQL 执行、对象映射和事务协作。常见技术路线包括 JDBC/JdbcTemplate、JPA/Hibernate、MyBatis 和 Spring Data。先理解它们的分工，再深入项目实际使用的一种或两种。

## 常见技术路线

- **JDBC / JdbcTemplate**：直接执行 SQL。JDBC 是数据访问基础，JdbcTemplate 用于减少样板代码。
- **JPA / Hibernate**：采用 ORM 方式操作实体。JPA 是规范，Hibernate 是常见实现。
- **MyBatis**：负责 SQL 与对象映射，便于控制动态 SQL 和复杂查询。
- **Spring Data**：通过 Repository 抽象数据访问；Spring Data JPA 构建在 JPA 之上。

国内项目要么全Mybatis+MybatisPlus插件，要么推荐的做法是Jpa做简单的单对象操作，Mybatis处理复杂的查询。

## 上手

- DAO、数据源、连接池、SQL 执行、结果映射和事务之间的关系。

- 使用 `PreparedStatement` 或 JdbcTemplate 完成 CRUD，正确使用参数绑定。

- 配置数据源和连接池，查看实际执行的 SQL 与参数。

  使用 MyBatis 或 JPA/Hibernate 完成 CRUD、分页和基本对象映射。

- 实体与表、属性与字段的对应关系，能处理常见类型转换。

## 独立开发

- 能根据项目技术栈使用 MyBatis 动态 SQL、`resultMap`，或 JPA 实体关联、JPQL/HQL。
- 使用 Spring Data JPA 的 Repository、查询方法和自定义查询。
- 正确设置事务边界与回滚规则，处理乐观锁、悲观锁等并发场景。
- 完成批量写入、批量更新和大数据量分页，理解它们对内存与数据库的影响。
- 配置 HikariCP、Druid 等连接池的关键参数。

## 排障优化

- 结合 SQL、参数和执行计划定位慢查询，优化 SQL 与对象映射。
- 识别 N+1 查询、懒加载异常、不合理分页和批量操作带来的问题。
- 分析连接耗尽、连接泄漏、事务未生效和锁竞争等常见故障。
- 按实际架构使用多数据源、读写分离或分库分表方案，理解其复杂度和适用边界。
