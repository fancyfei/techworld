# 设计模式

GoF 总结的 23 种，Java 里最常用的一批。

## 总览

- [模式总结](pattern.md)，23 种模式按创建型、结构型、行为型分三类的全景。
- [背后原则](principle.md)，模式共通的设计原则，先懂原则再记模式。
- [原则详解](principle_list.md)，七个原则逐个展开，单一职责、开闭、里氏替换这些。

## 创建型模式

管对象怎么生。

- [工厂模式](pattern_factory.md)，简单工厂、工厂方法、抽象工厂三档，从「一个类造所有」到「一个类造一族」。
- [单例模式](pattern_singleton.md)，全局只要一个实例。饿汉、懒汉、双重检查、枚举几种写法。
- [原型模式](pattern_prototype.md)，不 new，直接拷一个现成的。深拷贝浅拷贝要分清。
- [建造者模式](pattern_builder.md)，对象参数太多时用。一步步拼装，最后 build 出来。

## 结构型模式

管类怎么组装。

- [代理模式](pattern_proxy.md)，替身挡在前面。静态代理、动态代理，Spring AOP 就靠这个。
- [适配器模式](pattern_adapter.md)，接口对不上，加一层转换。类适配器和对象适配器两种。
- [桥接模式](pattern_bridge.md)，把抽象和实现拆成两条线，各自独立变化。
- [装饰模式](pattern_decorator.md)，不动原类，套壳加功能。Java IO 那套流就是典型。
- [外观模式](pattern_facade.md)，一堆子系统太乱，给个统一入口。
- [享元模式](pattern_flyweight.md)，共享细粒度对象，省内存。连接池、字符串常量池都是这个思路。
- [组合模式](pattern_composite.md)，树形结构当整体用。部分和整体一视同仁。

## 行为型模式

管对象之间怎么协作、职责怎么分。

- [模板方法模式](pattern_template.md)，骨架写在父类，变化的部分留给子类。
- [策略模式](pattern_strategy.md)，一堆算法各自成类，运行时换着用。
- [命令模式](pattern_command.md)，把请求封装成对象，可以排队、记录、撤销。
- [职责链模式](pattern_chain.md)，请求顺着链子往下传，谁处理谁停。
- [状态模式](pattern_state.md)，状态一多就用它。状态和对应行为绑在一起，切换状态就是换类。
- [观察者模式](pattern_observer.md)，一对多通知。被观察者一变，所有订阅者都收到。
- [中介者模式](pattern_mediator.md)，对象之间别互相调，都找中间人。
- [迭代器模式](pattern_iterator.md)，集合的遍历方式抽出来，跟集合本身解耦。
- [访问者模式](pattern_visitor.md)，数据结构不动，往上加新操作。
- 备忘录模式（Memento），把状态快照存起来，需要时回滚。
- 解释器模式（Interpreter），给一套语法，自己解释执行。

## 其他

- [规格模式](pattern_specification.md)，组合模式的变体。把业务规则拼成可组合的条件对象。