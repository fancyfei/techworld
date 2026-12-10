# jQuery 的设计理念与插件体系

jQuery 出现在 2006 年，随着插件生态完善，推动了整个前端行业的发展。直到 2010 年，React、Angular、Vue 等现代框架相继登场，才在技术前沿领域失势。

核心功能是：把 DOM 选择、事件处理、动画和 Ajax 封装成一套统一 API，并把浏览器差异收进库内部。

它做了最牛逼的两件事：

- 在原生 API 缺位的年代提供了唯一可靠的抽象层。
- 极低成本的插件机制，发展出庞大的生态。

即便到了 2026 年，W3Techs 的统计是：jQuery 仍被 64.2% 的网站使用，在已知使用 JavaScript 库的网站中占 85.4%。

## 核心价值

在早期的 Web 开发中，IE（尤其是 IE6/7/8）与 Firefox、Chrome 等浏览器对标准的实现各不相同。

jQuery 的核心价值在于消除浏览器兼容性差异，并简化繁琐的原生 JavaScript 操作。

- 统一了底层接口，适配了不同浏览器，消除跨端调试成本。 
- 极简的 DOM 查找与操作，强大的 CSS 选择器和优雅的链式调用。
- 简化事件处理与委托，用了标准化的事件模型和便捷的事件委托。 
- 封装复杂的 AJAX 异步请求。

## 特性

jQuery 的核心理念是“Write less，do more！”，即倡导写更少代码，做更多事情。

### 1 一个入口，四种入参

```js
$('#list li.active')           // CSS 选择器
$('<li class="item"/>')       // 创建元素
$(document.body)               // 包装原生节点
$(function () { /* ... */ })   // DOM 就绪回调
```

出口统一为 jQuery 对象。

### 2 集合与隐式迭代

```js
$('li').addClass('active');   // 全部 li 生效
$('li').length;               // 3
$('li')[0];                   // 取到原生节点
$('li').toArray();            // 转为原生数组
```

方法作用于整个集合，调用方不写循环。

### 3 集合筛选

```js
$('li')
  .filter('.active')      // 保留匹配项
  .not('[hidden]')        // 排除匹配项
  .eq(0)                  // 取第 1 个
  .slice(0, 2)            // 截取区间
  .each(function (i, el) { /* ... */ });
```

筛选返回新集合，原集合不变。

### 4 链式与回溯

```js
$('#list')
  .find('li')             // 下钻
  .eq(1)
  .addClass('active')
  .end()                  // 回到 li 集合
  .addClass('has-active');
```

每一步都返回 jQuery 对象，`end()` 弹回上一层。

### 5 取值与赋值

```js
$('#title').text();                                   // 读第一个
$('#title').text('Hello');                            // 写全部
$('img').attr('alt', function (i, old) { return old || '图' + i; });
$('#form').val();                                     // 表单值
```

参数个数决定读写，赋值可传函数逐元素求值。

### 6 DOM 操作

```js
$('<li/>').appendTo('#list');   // 内部尾部
$('#list').prepend('<li/>');    // 内部头部
$('#a').after($('#b'));         // 外部之后
$el.clone(true);                // 连事件一起复制
$el.empty();                    // 清空子节点
$el.remove();                   // 连事件与数据一起清掉
$el.detach();                   // 保留事件与数据
```

`append` 与 `appendTo` 是同一动作的两个方向，区别只在谁写在前面。

### 7 事件

```js
$('#list').on('click.nav', 'li', function (e) {
  // this 指向被点击的 li，含后插入的元素
});

$('#list').one('mouseenter', handler);   // 只触发一次
$('#list').trigger('click.nav');         // 手动触发
$('#list').off('.nav');                  // 按命名空间解绑
```

一个 `.on()` 同时覆盖绑定、委托与命名空间。

### 8 动画与队列

```js
$('#box')
  .animate({ left: 200 }, 400, 'swing')
  .animate({ opacity: 0.5 }, 200)
  .fadeOut(200, function () { /* 动画结束后执行 */ });

$('#box').queue(fn);      // 往 fx 队列追加任务
$('#box').stop(true, true);
$('#box').finish();
```

同一元素上的动画按队列串行，`stop` 与 `finish` 用于中途干预。

### 9 Ajax 与 Deferred

```js
$.ajax({
  url: '/api/list',
  type: 'POST',
  dataType: 'json',
  data: { page: 1 }
}).done(function (data) { /* ... */ })
  .fail(function (xhr) { /* ... */ })
  .always(function () { /* ... */ });

$.when(reqA, reqB).done(function (a, b) { /* ... */ });
```

请求对象可链式挂回调，`$.when` 合并多个异步任务。

### 10 数据缓存

```js
$('#box').data('state', { open: false });
$('#box').data('state').open;   // false
$('#box').removeData('state');
```

数据存在内部缓存，不写入 DOM 属性。

### 11 工具方法

```js
$.extend({}, defaults, options);   // 合并对象
$.extend(true, {}, a, b);          // 深合并
$.each(arr, function (i, v) {});
$.inArray(v, arr);                 // 索引，未找到为 -1
$.trim(str);                       // 4.0 已移除，改用 String.prototype.trim
```

工具方法不依赖选中元素，直接挂在 `$` 上。

## 插件

### 1 简洁的插件机制

插件机制的全部简洁性来自：

- `$.fn` 就是 `jQuery.prototype`。往 `$.fn` 上加一个属性，等于给所有 jQuery 对象加一个方法。

这一行等式的价值就是：不需要注册、不需要声明依赖、不需要继承，写个函数挂上去就能用，且天然获得链式能力与集合语义。

同一行等式也是全部问题的来源：所有插件共享一个命名空间。

### 2 最小骨架

```js
(function ($) {
  $.fn.highlight = function (options) {
    var settings = $.extend({ color: '#ff0' }, options);

    return this.each(function () {
      $(this).css('background', settings.color);
    });
  };
}(jQuery));
```

`$.extend` 合并对象，是静态工具；`$.fn.extend({...})` 批量挂载实例方法。

### 3 最流行的插件

| 插件                 | 定位                                                |
| -------------------- | --------------------------------------------------- |
| jQuery UI            | 官方组件库：dialog、datepicker、draggable、sortable |
| jQuery Validation    | 表单校验，声明式规则                                |
| DataTables           | 表格排序、分页、搜索、服务端处理                    |
| Select2              | 下拉框搜索、远程数据、多选                          |
| Slick / Owl Carousel | 响应式轮播                                          |
| jQuery Mobile        | 移动端 UI 框架，2021 年 10 月弃用                   |

### 4 插件局限性

- 无依赖声明。插件之间、插件与核心版本之间的兼容关系靠文档约定，靠 README 里的"需要 jQuery 1.7+"。
- 全局污染。每个插件都往 `$.fn` 加属性，冲突只能靠命名习惯规避。
- 无隔离。多个插件争用同一元素的 `data` 与事件，销毁顺序变得敏感。
- 与模块化不兼容。AMD、CommonJS、ESM 都要求显式导入导出，而 `$.fn` 是一份隐式全局契约。

插件体系把"扩展"的成本压到了极低，同时把"治理"的成本全部转移给使用者，只能适合中小型项目。

> 2007 年官方插件仓库上线，但很久之后官方又建议到 npm 上找插件。

## 历程和版本

**1.0，诞生。** 2006 年 John Resig 发布和完善 jQuery，将 jQuery 从"一个好用的库"变成"行业默认依赖"。

**1.3到2.0，能力扩张。** 1.3 的 Sizzle 选择器引擎突破了浏览器的原生方法。又在 2.0 放弃 IE 6–8。期间还成立了 jQuery 基金会。

**3.0，默默无闻。** 2010 年现代框架相继登场，在这之后 jQuery 逐渐淡出。2016 年的 3.0 发布并放弃 IE 8。

**4.0，现代化重生。** 2026 发布 4.0：源码迁移到 ES 模块，与现代构建工具兼容，并且也移除对老 IE 的支持。

但是吧，回到 2.0 时代，那个时候，它的历史任务也就已经完成了。