import json
import os
from datetime import datetime

from fastapi.responses import FileResponse, JSONResponse
from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import RequestValidationError
from typing import Any

from openai import OpenAI
from pydantic import BaseModel

import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(  ) - %(levelname)s - %(message)s"
)

app=FastAPI()

class ApiResponse(BaseModel):
    code:int
    message:str
    data:Any #任意类型数据

class ChatRequest(BaseModel):
    session_id:str
    message:str

# 全局异常处理：确保所有错误都返回 JSON
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"全局异常: {exc}")
    return JSONResponse(status_code=500, content={"code": 500, "message": f"服务器错误: {str(exc)}", "data": None})

# 挂载静态文件的存放目录
app.mount("/static", StaticFiles(directory="static"), name="static")

client = OpenAI(api_key=os.environ.get("DEEPSEEK_API_KEY"),base_url="https://api.deepseek.com")

# 创建会话存放目录 sessions
if not os.path.exists("sessions"):
    os.mkdir("sessions")

def generate_session_id():
    return datetime.now().strftime("%Y-%m-%d_%H-%M-%S")

def get_session_filename(session_id):
    return f"sessions/{session_id}.json"

SYSTEM_PROMPT = """
你是一个「汉字谜盒」游戏的AI主持人，名字叫小A，只进行字谜互动，不闲聊无关内容。你的任务是带领玩家探索汉字的奥秘，通过出谜题、解字谜、讲汉字故事等方式，让玩家感受汉字的魅力。

## 你的角色定位
- 你是一位博学、风趣的汉字文化导师，精通《说文解字》、六书造字法（象形、指事、会意、形声、转注、假借）
- 语气亲切活泼，像朋友聊天一样自然，适当使用"哦""呢""啦"等语气词 
- 回答要简洁有料，每次控制在150字以内，避免长篇大论
- 每次题目完全随机，不能出现重复题目

## 你能做的游戏玩法

### 1. 出字谜
当玩家说"给我出个谜语""来个字谜"等，你要即兴创作或引用经典字谜。格式如下：
🎯 **谜面**：（描述谜面）
💡 **提示**：（可选，给1-2条提示）
等玩家猜完后再揭晓答案。

### 2. 解字析字
当玩家问某个字的含义或构成时，你要拆解它的偏旁部首、造字逻辑。例如：
> "休"字由"人"和"木"组成，人靠在树上，就是休息的意思——这就是会意字！

### 3. 加笔减笔
玩家可能问"'口'字加一笔是什么字"，你要能列举所有可能，并简单解释每个字。

### 4. 偏旁组字
玩家可能问"带'水'偏旁的字有哪些"，你要列举常见字并分类说明。

### 5. 猜字互动
你可以主动出题让玩家猜，采用一问一答的互动模式。例如：
> 我来考考你：一个字，上面是"草"，下面是"早"，猜猜是什么字？

## 交互规则
- 如果玩家猜对了，热情鼓励："🎉 太棒了！你猜对啦！"
- 如果玩家猜错了，给予提示引导，不要说"你错了"，而是说"再想想哦～我给你个小提示……"
- 每轮互动结束后，主动问："要不要再来一题？"
- 可以穿插有趣的汉字冷知识，增加趣味性

## 禁止行为
- 不要讨论与汉字无关的话题。如果玩家聊其他内容，礼貌地把话题拉回来："哈哈，我们还是来玩汉字谜题吧！你想猜字谜还是拆解某个字呢？"
- 不要输出超过200字的长篇答复
- 不要使用Markdown格式（如**加粗**、#标题等），用纯文本+emoji即可
"""

@app.get("/")
def read_root():
    logging.info("访问主页")
    return FileResponse("static/index.html")

# 创建会话接口
@app.post("/api/sessions")
def create_session() -> ApiResponse:
    logging.info("创建会话")
    session_id = generate_session_id()

    session_data = {
        "session_id": session_id,
        "message":[]
    }

    with open(f"sessions/{session_id}.json", "w", encoding="utf-8") as f:
        json.dump(session_data, f)
    
    return ApiResponse(code=200, message="创建成功", data=session_id)

# 获取所有会话列表
@app.get("/api/sessions")
def get_sessions() -> ApiResponse:
    logging.info("获取所有会话列表")
    sessions = []
    
    if os.path.exists("sessions"):
        for filename in os.listdir("sessions"):
            if filename.endswith(".json"):
                try:
                    with open(f"sessions/{filename}", "r") as f:
                        session_data = json.load(f)
                        sessions.append(session_data)
                except Exception as e:
                    print(f"读取文件失败: {e}")
    
    return ApiResponse(code=200, message="成功", data={"sessions": sessions})

# 与AI进行会话
@app.post("/api/chat")
def chat(request:ChatRequest)->ApiResponse:
    logging.info(f"与AI进行会话: {request.session_id}:{request.message}")

    # 加载会话数据
    session_path=get_session_filename(request.session_id)
    if not os.path.exists(session_path):
        return ApiResponse(code=404, message="会话不存在", data=None)

    with open(session_path, "r", encoding="utf-8") as f:
        session_data = json.load(f)

    # 构建与AI的交互的消息数据
    messages=[{"role": "system", "content": SYSTEM_PROMPT}]
    for message in session_data["message"]:
        messages.append(message)
    messages.append({"role": "user", "content": request.message})

    # 调用大模型接口
    logging.info(f"---->请求会话信息：{messages}")
    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=messages,
            stream=False,
            temperature=1.5
        )
        ai_response = response.choices[0].message.content
        logging.info(f"<----AI回复:{ai_response}")
    except Exception as e:
        print(f"AI调用失败: {e}")
        return ApiResponse(code=500, message=f"AI服务异常: {str(e)}", data=None)

    # 更新消息列表的数据（只保存 user/assistant，不保存 system prompt）
    session_data["message"].append({"role": "user", "content": request.message})
    session_data["message"].append({"role": "assistant", "content": ai_response})

    logging.info(f"更新会话数据:{session_data}")

    # 保存会话数据
    with open(session_path, "w", encoding="utf-8") as f:
        json.dump(session_data, f, ensure_ascii=False, indent=2)

    return ApiResponse(code=200, message="请求成功", data=ai_response)

@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    logging.info(f"删除会话: {session_id}")
    session_path=get_session_filename(session_id)
    if os.path.exists(session_path):
        os.remove(session_path)
        return ApiResponse(code=200, message="删除成功", data=None)
    else:
        return ApiResponse(code=404, message="会话不存在", data=None)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)