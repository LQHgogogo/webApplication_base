from fastapi import FastAPI

# 创建FastAPI对象
app=FastAPI()

# 创建路由--定义API接口 该函数的返回值表示API接口返回的数据 接口的访问路径为 /，该接口的访问方式为GET
@app.get("/")
def read_root():
    return {"message": "Hello World"}

# 定义API接口
@app.get("/users")
def get_users():
    return {"username": "名字"}

if __name__ == "__main__":
    import uvicorn  # Python中的轻量级Web服务器
    uvicorn.run(app, host="127.0.0.1", port=8000)