# API 集成说明

## 前端已准备好的 API 调用框架

`script.js` 中已经添加了 API 调用的注释代码，您只需要：

1. 在 `web.py` 中实现对应的 API 接口
2. 在 `script.js` 中取消注释相应的代码块

## 需要实现的 API 接口

### 1. GET /api/conversations
**功能**: 获取所有会话列表

**返回格式**:
```json
{
  "conversations": [
    {
      "id": 1234567890,
      "title": "游戏 1",
      "date": "2024-01-01 12:00:00",
      "messages": [...]
    }
  ]
}
```

**前端调用位置**: `loadConversations()` 函数（第 234 行附近）

---

### 2. POST /api/conversations
**功能**: 创建新会话

**请求体**:
```json
{
  "id": 1234567890,
  "title": "游戏 1",
  "date": "2024-01-01 12:00:00",
  "messages": [...]
}
```

**返回格式**:
```json
{
  "success": true,
  "conversation": { ... }
}
```

**前端调用位置**: `createNewConversation()` 函数（第 43 行附近）

---

### 3. DELETE /api/conversations/{conversation_id}
**功能**: 删除指定会话

**返回格式**:
```json
{
  "success": true
}
```

**前端调用位置**: `deleteConversation()` 函数（第 195 行附近）

---

### 4. PUT /api/conversations/{conversation_id}
**功能**: 更新会话（添加消息等）

**请求体**: 完整的会话对象

**返回格式**:
```json
{
  "success": true,
  "conversation": { ... }
}
```

**前端调用位置**: `updateConversationOnServer()` 函数（第 120 行附近）

---

### 5. POST /api/chat
**功能**: 发送消息获取 AI 回复

**请求体**:
```json
{
  "message": "用户输入的内容"
}
```

**返回格式**:
```json
{
  "response": "AI 的回复内容",
  "timestamp": "2024-01-01T12:00:00Z"
}
```

**前端调用位置**: `sendMessage()` 函数（第 75 行附近）

---

## 启用 API 的步骤

### 步骤 1: 在 web.py 中实现 API
参考之前的代码示例实现这 5 个接口。

### 步骤 2: 在 script.js 中取消注释
找到每个函数中的 `/* ... */` 注释块，删除注释符号即可启用 API 调用。

例如，将：
```javascript
// TODO: 调用后端API - POST /api/conversations
/*
try {
    const response = await fetch(...)
} catch (error) {...}
*/
```

改为：
```javascript
try {
    const response = await fetch(`${API_BASE_URL}/api/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(conversation)
    });
    const result = await response.json();
    if (result.success) {
        conversations.unshift(result.conversation);
        renderFileList();
        selectConversation(result.conversation.id);
        return;
    }
} catch (error) {
    console.error('创建会话失败:', error);
}
```

### 步骤 3: 删除或注释掉临时的 localStorage 代码
在每个函数中，将临时使用的 localStorage 相关代码删除或注释掉。

---

## 当前状态

✅ 前端 UI 已完成
✅ 删除按钮功能已完成
✅ "新建游戏"按钮已完成
✅ API 调用框架已准备好（已注释）
✅ 临时使用 localStorage 保证可以测试界面

⏳ 等待您在 web.py 中实现 API 接口
⏳ 等待您取消注释前端 API 调用代码

---

## 测试建议

1. **先测试界面**: 当前版本使用 localStorage，可以直接测试所有 UI 功能
2. **再实现 API**: 在 web.py 中逐个实现 API 接口
3. **最后联调**: 取消注释前端代码，切换到服务器存储

祝开发顺利！🚀
