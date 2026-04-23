// src/api/user_api.cpp
#include "api/user_api.h"
#include "services/user_service.h"
#include "utils/json_util.h"
#include "utils/logger.h"
#include <sstream>

std::string UserAPI::registerUser(const std::string& request) {
    try {
        // 从请求中解析JSON（简化实现）
        // 实际应使用JSON解析库
        User user;
        // user = JsonUtil::jsonToUser(requestBody);
        
        bool success = UserService::registerUser(user);
        if (success) {
            std::string userJson = user.toJson();
            return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n" 
                   + JsonUtil::createResponse(true, userJson);
        } else {
            return "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createErrorResponse("注册失败");
        }
    } catch (const std::exception& e) {
        Logger::error("Register user error: " + std::string(e.what()));
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}

std::string UserAPI::getUserInfo(const std::string& request) {
    try {
        // 从请求中提取userId（简化实现）
        std::string userId = "user123"; // 实际应从请求中解析
        
        User user = UserService::getUserInfo(userId);
        if (!user.userId.empty()) {
            std::string userJson = user.toJson();
            return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createResponse(true, userJson);
        } else {
            return "HTTP/1.1 404 Not Found\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createErrorResponse("用户不存在");
        }
    } catch (const std::exception& e) {
        Logger::error("Get user info error: " + std::string(e.what()));
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}

std::string UserAPI::updateUserInfo(const std::string& request) {
    try {
        // 从请求中解析用户信息
        User user;
        // user = JsonUtil::jsonToUser(requestBody);
        
        bool success = UserService::updateUserInfo(user);
        if (success) {
            std::string userJson = user.toJson();
            return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createResponse(true, userJson);
        } else {
            return "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createErrorResponse("更新失败");
        }
    } catch (const std::exception& e) {
        Logger::error("Update user info error: " + std::string(e.what()));
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}
