# 面向对象思想和对应的设计思想

面向对象编程（Object-Oriented Programming，OOP）是一种以对象为基本单元组织程序的编程范式。对象封装状态和行为，程序通过对象之间的协作完成业务功能。

面向对象设计关注职责分配：每类对象负责什么、暴露哪些能力、依赖哪些协作者。封装、继承和多态为职责分配提供语言机制，高内聚、低耦合和设计原则为设计质量提供判断依据。

## 面向对象的基本概念

### 对象：状态+行为+标识

**对象**是状态、行为和标识的结合体。

- 状态：对象在某一时刻保存的数据，例如订单的金额和状态。
- 行为：对象能够执行的操作，例如订单的取消和金额计算。
- 标识：用于区分不同对象，即使两个对象的状态完全相同，它们仍可以是不同对象。

对象的行为定义了外部可以使用的能力。调用方通过行为与对象协作，对象内部状态随行为执行而变化。

### 类：对同类对象的抽象

**类**定义一组对象共有的结构，对象是类的实例。

在 Java 中，类通过字段描述状态，通过方法描述行为。构造方法负责初始化对象。

```java
class Order {
    private final long id;
    private int amountInCents;

    Order(long id, int amountInCents) {
        this.id = id;
        this.amountInCents = amountInCents;
    }

    int getAmountInCents() {
        return amountInCents;
    }
}
```

这里的 `Order` 是类，`new Order(1L, 19900)` 创建的是一个订单对象。不同对象共享同一套字段和方法定义，各自保存独立的状态。

### 抽象：保留问题所需的特征

**抽象**是从具体事物中提取当前问题所需的特征，并用类型、接口或行为表达这些特征。

设计订单模型时，订单编号、金额和状态与业务直接相关，下单用户的衣着、订单数据在磁盘上的物理位置则不属于订单抽象。抽象确定了模型关注的信息，也确定了对象对外的职责边界。

接口是一种行为抽象。

### OOA、OOD 与 OOP 

面向对象方法贯穿软件开发的多个阶段：

- 面向对象分析（Object-Oriented Analysis，OOA）：识别问题域中的对象、职责及其关系，建立业务模型。
- 面向对象设计（Object-Oriented Design，OOD）：确定类型、接口、协作方式和依赖关系，将业务模型转化为软件设计。
- 面向对象编程（Object-Oriented Programming，OOP）：使用具体编程语言实现设计，并通过对象协作完成系统功能。

Simula 67 引入了类和对象等机制，Smalltalk 在 20 世纪 70 年代发展了面向对象模型。C++ 支持包括面向对象在内的多种编程范式，Java 和 C# 随后成为常用的面向对象语言。

## 面向对象的三大特性

### 一，封装：隐藏内部状态与实现

**封装**将数据及操作数据的方法组织在同一个类型中，并通过访问控制限制外部对内部实现的直接访问。

封装包含两个层面：

- 将相关的状态和行为集中到一个类中。
- 通过公开方法提供能力，保护内部数据和业务约束。

Java 使用 `private`、`protected`、`public` 以及包私有访问级别控制成员的可见范围。字段通常保持私有，公开方法负责检查参数和维护对象状态。

```java
class Account {
    private long balanceInCents;

    void deposit(long amountInCents) {
        if (amountInCents <= 0) {
            throw new IllegalArgumentException("Deposit amount must be positive");
        }
        balanceInCents += amountInCents;
    }

    long getBalanceInCents() {
        return balanceInCents;
    }
}
```

调用方通过 `deposit` 修改余额。`Account` 在方法中统一检查金额，外部代码不能绕过规则直接写入 `balanceInCents`。

### 二，继承：建立类型之间的层次关系

**继承**使子类获得父类中可继承的成员，并允许子类扩展或重写父类行为。

继承用于表达稳定的“是一种”关系。例如，`Report` 是一种 `Document`，可以继承文档的标题读取能力，并增加作者信息。

```java
class Document {
    private final String title;

    protected Document(String title) {
        this.title = title;
    }

    public String getTitle() {
        return title;
    }
}

final class Report extends Document {
    private final String author;

    Report(String title, String author) {
        super(title);
        this.author = author;
    }

    String getAuthor() {
        return author;
    }
}
```

子类可以新增成员，也可以用相同签名重写父类的实例方法。重写后的方法需要保持父类定义的行为契约。

### 三，多态：通过统一接口执行不同实现

**多态**允许代码使用统一的父类型或接口操作不同对象，并在运行时执行对象对应的方法实现。

Java 中常见的运行时多态建立在方法重写和动态绑定之上。父类型引用指向哪个对象，被重写的实例方法就根据实际对象类型执行。

```java
interface Shape {
    double area();
}

final class Circle implements Shape {
    private final double radius;

    Circle(double radius) {
        this.radius = radius;
    }

    @Override
    public double area() {
        return Math.PI * radius * radius;
    }
}

final class Rectangle implements Shape {
    private final double width;
    private final double height;

    Rectangle(double width, double height) {
        this.width = width;
        this.height = height;
    }

    @Override
    public double area() {
        return width * height;
    }
}

Shape[] shapes = {
    new Circle(2),
    new Rectangle(3, 4)
};

for (Shape shape : shapes) {
    System.out.println(shape.area());
}
```

循环只依赖 `Shape.area()`。`Circle` 和 `Rectangle` 分别执行自己的面积计算，新增其他图形时，遍历代码无需了解具体类型。

方法重写与字段隐藏是两种不同机制：

- 实例方法重写参与动态绑定，由实际对象类型决定执行版本。
- 子类声明同名字段会隐藏父类字段，字段访问由引用变量的声明类型决定。
- 方法重载根据编译期信息选择方法签名，与运行时多态使用的动态绑定不同。

## 设计目标：高内聚与低耦合

### 高内聚：职责集中

**内聚**描述一个模块内部各元素围绕同一职责协作的程度。

高内聚的类集中处理一类问题，字段和方法服务于同一目标。例如：

- `Order` 维护订单状态及订单行为。
- `OrderRepository` 负责订单持久化。
- `InvoiceNumberGenerator` 负责生成发票编号。

职责集中后，业务变化可以定位到明确的模块，相关逻辑也不会散落在多个类型中。

### 低耦合：减少不必要的依赖

耦合描述一个模块对其他模块的内部结构、接口和实现的依赖程度。

低耦合设计通过稳定的抽象隔离变化。例如，订单服务依赖 `OrderRepository` 接口，由持久化实现处理数据库细节。更换数据库访问方式时，订单业务逻辑可以保持不变。

高内聚关注模块内部的职责组织，低耦合关注模块之间的依赖关系。二者共同控制修改的影响范围。

## SOLID 设计原则

SOLID 是五项面向对象设计原则的缩写，分别处理职责划分、扩展方式、类型替换、接口边界和依赖方向。

1. 单一职责原则（Single Responsibility Principle，SRP）要求一个模块或类只有一个引起其变化的原因。
2. 开闭原则（Open/Closed Principle，OCP）要求软件实体对扩展开放，对修改关闭。通过新增实现扩展系统行为；扩展行为时，稳定的核心代码保持不变。抽象接口和面向抽象编程是实现这一目标的主要方式。
3. 里氏替换原则（Liskov Substitution Principle，LSP）要求子类型对象能够替换父类型对象，并保持程序行为符合原有契约。
4. 接口隔离原则（Interface Segregation Principle，ISP）要求客户端只依赖自己使用的方法。
5. 依赖倒置原则（Dependency Inversion Principle，DIP）要求高层模块和低层模块都依赖抽象，抽象不依赖具体实现细节。

**其他常用设计原则**

- **迪米特法则**（LoD）（Law of Demeter，LoD）要求对象只与直接协作对象交互，减少对其他对象内部结构的了解。它也被称为最少知识原则（Principle of Least Knowledge）。
- 组合／聚合复用原则（Composition/Aggregate Reuse Principle，CARP）优先通过对象组合和委托复用功能，继承则用于表达稳定的类型层次。

## 面向对象的分析与设计思路

### 先整体，再局部

先确定系统边界和核心业务流程，再拆分模块和对象。对象划分完成后，逐层设计字段、方法和算法。

一个常见的设计顺序是：

1. 确定系统需要支持的业务场景。
2. 识别场景中的核心对象及其职责。
3. 描述对象之间的调用和协作关系。
4. 确定对象内部的状态与实现细节。

这个顺序使对象职责来源于业务协作，避免从字段表或技术组件直接拼接业务模型。

### 先抽象，再具体

先提取稳定的概念、职责和行为契约，再选择具体实现。

- 用领域类型表达核心业务概念。
- 用接口或抽象类描述调用方需要的能力。
- 用具体类实现数据库、文件、网络等技术细节。
- 根据变化方向划分抽象与实现，使核心逻辑依赖稳定的契约。

例如，先确定订单服务需要“按编号查询订单”的能力，再决定使用关系数据库、缓存或远程服务实现。

### 先明确能做什么，再设计怎么做

先定义对象对外提供的能力，再设计内部数据结构和算法。

公开方法应表达业务行为，例如 `order.cancel()`、`account.deposit(amount)`、`invoice.issue()`。调用方通过这些行为完成业务操作，对象内部自行维护状态并选择实现方式。

这种设计顺序将接口与实现分开：接口回答“对象能做什么”，字段和算法回答“对象如何完成”。
