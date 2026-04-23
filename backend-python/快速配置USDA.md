# 🚀 快速配置USDA API

## 您的API密钥
```
YOUR_USDA_API_KEY
```

## 配置步骤

### 方法1：直接编辑.env文件（最简单）

1. 打开 `backend-python` 目录
2. 找到或创建 `.env` 文件
3. 添加以下内容：

```bash
USE_EXTERNAL_NUTRITION_DB=true
USDA_API_KEY=YOUR_USDA_API_KEY
```

4. 保存文件
5. 重启后端服务：`python app.py`

### 方法2：运行配置脚本

在 `backend-python` 目录下运行：

```bash
python configure_usda_api.py
```

脚本会自动配置好所有内容。

## 验证配置

重启后端后，查看控制台输出，应该看到：

```
[推荐服务] 已加载 35 个本地餐食 + X 个外部餐食
```

如果看到这个，说明配置成功！

## 如果遇到问题

1. 确认 `.env` 文件在 `backend-python` 目录下
2. 确认 `USE_EXTERNAL_NUTRITION_DB=true`（不是false）
3. 确认API密钥没有多余的空格
4. 查看控制台是否有错误信息
