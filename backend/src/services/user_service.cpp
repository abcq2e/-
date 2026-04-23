// src/services/user_service.cpp
#include "services/user_service.h"
#include "dao/user_dao.h"
#include "utils/logger.h"

bool UserService::registerUser(const User& user) {
    // 检查用户是否已存在
    if (UserDAO::userExists(user.userId)) {
        Logger::warning("User already exists: " + user.userId);
        return false;
    }

    // 计算BMR
    User newUser = user;
    newUser.bmr = newUser.calculateBMR();

    // 创建用户
    bool result = UserDAO::createUser(newUser);
    if (result) {
        Logger::info("User registered: " + user.userId);
    } else {
        Logger::error("Failed to register user: " + user.userId);
    }

    return result;
}

User UserService::getUserInfo(const std::string& userId) {
    return UserDAO::getUserById(userId);
}

bool UserService::updateUserInfo(const User& user) {
    // 重新计算BMR
    User updatedUser = user;
    updatedUser.bmr = updatedUser.calculateBMR();

    bool result = UserDAO::updateUser(updatedUser);
    if (result) {
        Logger::info("User updated: " + user.userId);
    } else {
        Logger::error("Failed to update user: " + user.userId);
    }

    return result;
}

bool UserService::deleteUser(const std::string& userId) {
    bool result = UserDAO::deleteUser(userId);
    if (result) {
        Logger::info("User deleted: " + userId);
    } else {
        Logger::error("Failed to delete user: " + userId);
    }

    return result;
}
