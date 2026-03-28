# 电商 API 用户下单请求处理链路分析

## 请求处理完整流程

```
客户端请求 → 全局中间件 → 路由中间件 → 路由处理器 → Service层 → Repository层 → 数据库操作 → 返回响应
```

### 详细步骤（步骤1 -> 步骤2 -> ...）

**步骤1**: 客户端发送 `POST /api/orders` 请求，请求体包含 `{ items: [{ productId, quantity }] }`

**步骤2**: 请求经过全局中间件链：

- 首先经过 `cors()` 中间件处理跨域
- 然后经过 `express.json()` 解析 JSON 请求体
- 接着经过 `requestLogger` 记录请求日志
- 最后经过 `rateLimiter` 进行请求限流

**步骤3**: 请求匹配到 `/api/orders` 路由，经过路由级中间件 `authMiddleware` 进行身份验证

**步骤4**: 到达订单路由的 POST 处理器 (`src/routes/orders.js:9-18`)

**步骤5**: 从 `req.user` 获取用户 ID，从 `req.body` 获取订单项数据

**步骤6**: 调用 `OrderService.createOrder(userId, items)` 方法 (`src/services/OrderService.js:10-36`)

**步骤7**: `OrderService` 验证订单是否包含至少一个商品项

**步骤8**: 遍历订单项，对每个商品调用 `ProductService.checkStock(productId, quantity)` 验证库存 (`src/services/ProductService.js:25-33`)

**步骤9**: `ProductService.checkStock` 调用 `ProductService.getById(productId)` 获取商品信息

**步骤10**: `ProductService.getById` 调用 `ProductRepository.findById(id)` 从数据库查询商品

**步骤11**: 验证商品库存是否充足，计算订单总金额

**步骤12**: 调用 `OrderRepository.create(userId, totalAmount)` 创建订单记录 (`src/repositories/OrderRepository.js:4-12`)

**步骤13**: 遍历验证后的商品项，对每个商品：

- 调用 `OrderRepository.addItem(orderId, productId, quantity, unitPrice)` 添加订单项
- 调用 `ProductService.reduceStock(productId, quantity)` 减少商品库存

**步骤14**: `ProductService.reduceStock` 调用 `ProductRepository.updateStock(productId, -quantity)` 更新数据库库存

**步骤15**: 调用 `OrderService.getOrderDetail(orderId)` 获取完整订单信息（包含订单项）

**步骤16**: `OrderService.getOrderDetail` 调用 `OrderRepository.findById(orderId)` 获取订单基本信息，调用 `OrderRepository.getItems(orderId)` 获取订单项详情

**步骤17**: 路由处理器返回 `201 Created` 响应，包含完整订单数据

**步骤18**: 如果任何步骤发生异常，通过 `next(err)` 传递给 `errorHandler` 中间件处理，返回结构化错误响应

---

## 中间件职责与异常类型

### 1. requestLogger (`src/middleware/requestLogger.js`)

**职责**:

- 记录所有传入请求的方法、URL 和时间戳
- 帮助调试和监控系统运行状态

**可能抛出的异常**:

- 无（该中间件不抛出异常）

---

### 2. rateLimiter (`src/middleware/rateLimiter.js`)

**职责**:

- 实现基于 IP 的请求限流
- 限制每个 IP 每分钟最多 100 个请求
- 防止恶意请求和 DDoS 攻击

**可能抛出的异常**:

- `429 Too Many Requests`: "Too many requests" - 当请求频率超过限制时

---

### 3. authMiddleware (`src/middleware/auth.js`)

**职责**:

- 验证请求头中的 JWT Token
- 解码 Token 并将用户信息附加到 `req.user`
- 保护需要身份验证的路由

**可能抛出的异常**:

- `401 Unauthorized`: "Authentication required" - 当缺少 Authorization 头或格式不正确时
- `401 Unauthorized`: "Invalid or expired token" - 当 Token 无效或过期时

---

### 4. errorHandler (`src/middleware/errorHandler.js`)

**职责**:

- 集中处理所有通过 `next(err)` 传递的错误
- 返回统一格式的 JSON 错误响应
- 记录 500 错误到控制台以便调试
- 隐藏内部错误细节，只返回适当的错误信息

**可能抛出的异常**:

- 无（该中间件是错误处理的终点，不向外抛出异常）

---

## Service 层职责与异常类型

### OrderService (`src/services/OrderService.js`)

**职责**:

- 处理订单创建的业务逻辑
- 验证订单数据
- 协调库存检查和扣减
- 组装订单详情数据

**可能抛出的异常**:

- `400 Bad Request`: "Order must contain at least one item" - 订单为空时
- `404 Not Found`: "Order not found" - 订单不存在时
- 传递来自 ProductService 的异常

### ProductService (`src/services/ProductService.js`)

**职责**:

- 处理商品相关业务逻辑
- 验证商品库存
- 管理商品库存更新

**可能抛出的异常**:

- `404 Not Found`: "Product not found" - 商品不存在时
- `400 Bad Request`: "Insufficient stock for {product.name}" - 库存不足时

---

## Repository 层职责与数据库操作

### OrderRepository (`src/repositories/OrderRepository.js`)

**职责**:

- 封装订单相关的数据库操作
- 提供订单 CRUD 操作接口

**数据库操作**:

- `create`: 执行 `INSERT INTO orders ...` 创建订单
- `addItem`: 执行 `INSERT INTO order_items ...` 添加订单项
- `findById`: 执行 `SELECT * FROM orders WHERE id = ?` 查询订单
- `findByUserId`: 执行 `SELECT * FROM orders WHERE user_id = ? ...` 查询用户订单
- `getItems`: 执行 JOIN 查询获取订单项及商品名称

### ProductRepository (`src/repositories/ProductRepository.js`)

**职责**:

- 封装商品相关的数据库操作
- 提供商品查询和库存更新接口

**数据库操作**:

- `findAll`: 执行 `SELECT * FROM products ORDER BY id` 查询所有商品
- `findByCategory`: 执行 `SELECT * FROM products WHERE category = ? ...` 按分类查询商品
- `findById`: 执行 `SELECT * FROM products WHERE id = ?` 查询商品详情
- `updateStock`: 执行 `UPDATE products SET stock = stock + ? WHERE id = ?` 更新商品库存

---

## 涉及的数据库表

1. **users** - 用户表
   - 字段: id (INTEGER PRIMARY KEY AUTOINCREMENT), username (TEXT UNIQUE), email (TEXT UNIQUE), password_hash (TEXT), role (TEXT DEFAULT 'customer'), created_at (DATETIME)

2. **products** - 商品表
   - 字段: id (INTEGER PRIMARY KEY AUTOINCREMENT), name (TEXT NOT NULL), description (TEXT), price (REAL NOT NULL), stock (INTEGER NOT NULL DEFAULT 0), category (TEXT), created_at (DATETIME)

3. **orders** - 订单主表
   - 字段: id (INTEGER PRIMARY KEY AUTOINCREMENT), user_id (INTEGER NOT NULL, FOREIGN KEY REFERENCES users(id)), status (TEXT DEFAULT 'pending'), total_amount (REAL NOT NULL), created_at (DATETIME)

4. **order_items** - 订单项表
   - 字段: id (INTEGER PRIMARY KEY AUTOINCREMENT), order_id (INTEGER NOT NULL, FOREIGN KEY REFERENCES orders(id)), product_id (INTEGER NOT NULL, FOREIGN KEY REFERENCES products(id)), quantity (INTEGER NOT NULL), unit_price (REAL NOT NULL)
