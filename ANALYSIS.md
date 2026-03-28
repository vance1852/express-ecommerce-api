# 用户下单请求处理链路分析

## 1. 完整请求处理流程

```
用户发送 POST /api/orders 请求
    ↓
cors() 中间件处理跨域请求
    ↓
express.json() 中间件解析 JSON 请求体
    ↓
requestLogger 中间件记录请求日志
    ↓
rateLimiter 中间件进行请求频率限制
    ↓
authMiddleware 中间件验证 JWT 令牌
    ↓
订单路由处理函数 (orders.js:9-18)
    ↓
调用 OrderService.createOrder(userId, items)
    ↓
验证订单是否包含至少一个商品 (OrderService.js:11-15)
    ↓
循环处理每个订单商品：
    → 调用 ProductService.checkStock(productId, quantity)
        → 调用 ProductRepository.findById(productId) 获取商品信息
        → 检查库存是否充足 (ProductService.js:25-33)
    → 计算商品小计和订单总金额
    ↓
调用 OrderRepository.create(userId, totalAmount) 创建订单
    ↓
循环处理每个商品：
    → 调用 OrderRepository.addItem() 创建订单项
    → 调用 ProductService.reduceStock() 减少商品库存
        → 调用 ProductRepository.updateStock(productId, -quantity)
    ↓
调用 OrderService.getOrderDetail(orderId) 获取完整订单信息
    ↓
返回 HTTP 201 响应，包含订单详情
```

## 2. 中间件详细说明

### 2.1 cors()
- **职责**：处理跨域资源共享 (CORS) 请求，允许前端应用从不同域名访问 API。
- **可能抛出的异常**：无直接抛出的异常，但会在响应头中添加 CORS 相关信息。

### 2.2 express.json()
- **职责**：解析 HTTP 请求体中的 JSON 数据，将其转换为 JavaScript 对象并附加到 `req.body` 上。
- **可能抛出的异常**：如果请求体不是有效的 JSON 格式，会抛出 `SyntaxError`。

### 2.3 requestLogger (src/middleware/requestLogger.js)
- **职责**：记录每个 incoming 请求的方法、URL 和时间戳，用于调试和监控。
- **可能抛出的异常**：无。

### 2.4 rateLimiter (src/middleware/rateLimiter.js)
- **职责**：限制每个 IP 地址在一分钟内的请求次数不超过 100 次，防止滥用和恶意攻击。
- **可能抛出的异常**：
  - 当请求频率超过限制时，抛出状态码为 429 的错误：`"Too many requests"`

### 2.5 authMiddleware (src/middleware/auth.js)
- **职责**：验证请求头中的 JWT 令牌，确保用户已登录。验证通过后，将解码的用户信息附加到 `req.user` 上。
- **可能抛出的异常**：
  - 当请求头中没有 Authorization 字段或格式不正确时，抛出状态码为 401 的错误：`"Authentication required"`
  - 当令牌无效或已过期时，抛出状态码为 401 的错误：`"Invalid or expired token"`

## 3. 服务层 (Service) 详细说明

### 3.1 OrderService (src/services/OrderService.js)
- **主要功能**：处理订单的创建、查询和管理逻辑。
- **关键方法**：
  - `createOrder(userId, items)`：创建新订单，验证库存，计算总金额，创建订单和订单项，减少商品库存。
  - `getOrderDetail(orderId)`：获取订单的详细信息，包括订单项。
  - `getUserOrders(userId)`：获取指定用户的所有订单。

### 3.2 ProductService (src/services/ProductService.js)
- **主要功能**：处理商品的查询、库存验证和库存更新逻辑。
- **关键方法**：
  - `getAll(category)`：获取所有商品，可按类别筛选。
  - `getById(id)`：根据 ID 获取商品详情。
  - `checkStock(productId, quantity)`：检查商品库存是否足够。
  - `reduceStock(productId, quantity)`：减少商品库存。

## 4. 数据访问层 (Repository) 详细说明

### 4.1 OrderRepository (src/repositories/OrderRepository.js)
- **主要功能**：与数据库交互，执行订单相关的 CRUD 操作。
- **关键方法**：
  - `create(userId, totalAmount)`：在 `orders` 表中创建新订单。
  - `addItem(orderId, productId, quantity, unitPrice)`：在 `order_items` 表中创建订单项。
  - `findById(id)`：根据订单 ID 查询订单。
  - `findByUserId(userId)`：根据用户 ID 查询所有订单。
  - `getItems(orderId)`：查询订单的所有订单项，包括商品名称。

### 4.2 ProductRepository (src/repositories/ProductRepository.js)
- **主要功能**：与数据库交互，执行商品相关的 CRUD 操作。
- **关键方法**：
  - `findAll()`：获取所有商品。
  - `findByCategory(category)`：按类别筛选商品。
  - `findById(id)`：根据 ID 获取商品。
  - `updateStock(productId, quantity)`：更新商品库存。

## 5. 数据库操作说明

### 涉及的表
1. **orders**：存储订单基本信息
2. **order_items**：存储订单中的每个商品项
3. **products**：存储商品信息，包括库存

### 主要 SQL 操作
1. **创建订单**：`INSERT INTO orders (user_id, total_amount) VALUES (?, ?)`
2. **创建订单项**：`INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)`
3. **查询订单**：`SELECT * FROM orders WHERE id = ?`
4. **查询订单项**：`SELECT oi.*, p.name as product_name FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?`
5. **更新库存**：`UPDATE products SET stock = stock + ? WHERE id = ?`

## 6. 异常处理流程

所有中间件和服务层抛出的异常都会通过 `next(err)` 传递到错误处理中间件 `errorHandler`，由它统一处理并返回适当的 HTTP 响应。
