// 对话数据管理
let conversations = [];
let currentConversationId = null;

// DOM元素（在DOMContentLoaded中初始化）
let fileList, chatMessages, messageInput, sendBtn, newChatBtn;

// API配置 - 等后端API完成后启用
const API_BASE_URL = ''; // 如果使用同源，留空即可

// 初始化
document.addEventListener('DOMContentLoaded', async function() {
    console.log('DOM 已加载');
    
    // 初始化DOM元素
    fileList = document.getElementById('fileList');
    chatMessages = document.getElementById('chatMessages');
    messageInput = document.getElementById('messageInput');
    sendBtn = document.getElementById('sendBtn');
    newChatBtn = document.getElementById('newChatBtn');
    
    console.log('DOM元素初始化完成');
    console.log('sendBtn:', sendBtn);
    console.log('messageInput:', messageInput);
    
    await loadConversations();
    setupEventListeners();
    
    console.log('事件监听器设置完成');
    
    // 如果没有对话，创建一个新对话
    if (conversations.length === 0) {
        console.log('创建新对话');
        await createNewConversation();
    } else {
        console.log('选择第一个对话');
        selectConversation(conversations[0].id);
    }
});

// 设置事件监听器
function setupEventListeners() {
    console.log('设置事件监听器...');
    console.log('sendBtn:', sendBtn);
    console.log('messageInput:', messageInput);
    
    // 发送消息按钮
    if (sendBtn) {
        sendBtn.addEventListener('click', function() {
            console.log('点击发送按钮');
            sendMessage();
        });
    } else {
        console.error('sendBtn 元素未找到！');
    }
    
    // 回车发送消息（Shift+Enter换行）
    if (messageInput) {
        messageInput.addEventListener('keydown', function(e) {
            console.log('按键:', e.key);
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                console.log('回车发送');
                sendMessage();
            }
        });
    } else {
        console.error('messageInput 元素未找到！');
    }
    
    // 新建游戏按钮
    if (newChatBtn) {
        newChatBtn.addEventListener('click', createNewConversation);
    }
}

// 创建新对话
async function createNewConversation() {
    console.log('开始创建新对话');
    const now = new Date();
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/sessions`, {
            method: 'POST'
        });
        
        const result = await response.json();
        console.log('创建会话响应:', result);
        
        if (result.code === 200) {
            const sessionId = result.data;  // 使用后端返回的 session_id
            const conversation = {
                id: sessionId,
                title: `游戏 ${conversations.length + 1}`,
                date: now.toLocaleString('zh-CN'),
                messages: [{
                    type: 'ai',
                    content: '欢迎来到AI汉字谜题！我可以帮你解答关于汉字的谜题和问题。请开始你的提问吧！',
                    timestamp: now.toISOString()
                }]
            };
            conversations.unshift(conversation);
            console.log('conversations:', conversations);
            renderFileList();
            selectConversation(sessionId);
            console.log('currentConversationId:', currentConversationId);
        } else {
            console.error('创建会话失败:', result.message);
        }
    } catch (error) {
        console.error('创建会话失败:', error);
    }
}

// 选择对话
function selectConversation(id) {
    currentConversationId = id;
    const conversation = conversations.find(c => c.id === id);
    
    if (conversation) {
        renderMessages(conversation.messages);
        updateActiveFileItem(id);
    }
}

// 发送消息
async function sendMessage() {
    console.log('sendMessage 被调用');
    const content = messageInput.value.trim();
    console.log('输入内容:', content);
    console.log('当前会话ID:', currentConversationId);
    
    if (!content || !currentConversationId) {
        console.log('内容为空或没有会话ID，退出');
        return;
    }
    
    const conversation = conversations.find(c => c.id === currentConversationId);
    if (!conversation) return;
    
    // 添加用户消息
    const userMessage = {
        type: 'user',
        content: content,
        timestamp: new Date().toISOString()
    };
    conversation.messages.push(userMessage);
    messageInput.value = '';
    renderMessages(conversation.messages);
    
    // 调用后端AI接口获取回复（后端会自动保存消息历史）
    try {
        const response = await fetch(`${API_BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                session_id: currentConversationId,
                message: content 
            })
        });
        
        console.log('聊天响应状态:', response.status);
        const result = await response.json();
        console.log('聊天响应数据:', result);
        
        if (result.code === 200) {
            const aiMessage = {
                type: 'ai',
                content: result.data,
                timestamp: new Date().toISOString()
            };
            conversation.messages.push(aiMessage);
            renderMessages(conversation.messages);
        } else {
            console.error('AI回复失败:', result.code, result.message);
            alert('AI回复失败: ' + (result.message || '未知错误'));
        }
    } catch (error) {
        console.error('获取AI回复失败:', error);
    }
}

// 渲染消息列表
function renderMessages(messages) {
    chatMessages.innerHTML = '';
    
    messages.forEach(message => {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${message.type}-message`;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        contentDiv.textContent = message.content;
        
        messageDiv.appendChild(contentDiv);
        chatMessages.appendChild(messageDiv);
    });
    
    // 滚动到底部
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 渲染文件列表
function renderFileList() {
    fileList.innerHTML = '';
    
    conversations.forEach(conversation => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.dataset.id = conversation.id;
        
        const itemContent = document.createElement('div');
        itemContent.className = 'file-item-content';
        
        const titleDiv = document.createElement('div');
        titleDiv.className = 'file-item-title';
        titleDiv.textContent = conversation.title;
        
        const dateDiv = document.createElement('div');
        dateDiv.className = 'file-item-date';
        dateDiv.textContent = conversation.date;
        
        itemContent.appendChild(titleDiv);
        itemContent.appendChild(dateDiv);
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = '删除会话';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deleteConversation(conversation.id);
        };
        
        fileItem.appendChild(itemContent);
        fileItem.appendChild(deleteBtn);
        
        fileItem.addEventListener('click', () => selectConversation(conversation.id));
        
        fileList.appendChild(fileItem);
    });
}

// 删除会话
async function deleteConversation(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/sessions/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        if (result.code === 200) {
            const index = conversations.findIndex(c => c.id === id);
            if (index !== -1) {
                conversations.splice(index, 1);
            }
            
            if (currentConversationId === id) {
                currentConversationId = null;
                chatMessages.innerHTML = '';
            }
            
            renderFileList();
            
            if (conversations.length > 0 && !currentConversationId) {
                selectConversation(conversations[0].id);
            } else if (conversations.length === 0) {
                await createNewConversation();
            }
        }
    } catch (error) {
        console.error('删除会话失败:', error);
    }
}

// 更新激活的文件项
function updateActiveFileItem(id) {
    const items = fileList.querySelectorAll('.file-item');
    items.forEach(item => {
        if (item.dataset.id === id) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// 从服务器加载对话
async function loadConversations() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/sessions`);
        const result = await response.json();
        if (result.code === 200 && result.data && result.data.sessions) {
            // 将后端格式转换为前端格式
            conversations = result.data.sessions.map(session => ({
                id: session.session_id,
                title: '游戏记录',
                date: session.session_id.replace('_', ' '),
                messages: (session.message || []).map(m => ({
                    type: m.role === 'assistant' ? 'ai' : 'user',
                    content: m.content,
                    timestamp: ''
                }))
            }));
        } else {
            conversations = [];
        }
        renderFileList();
    } catch (e) {
        console.error('加载对话失败:', e);
        conversations = [];
    }
}