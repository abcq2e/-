// include/services/user_service.h
#ifndef USER_SERVICE_H
#define USER_SERVICE_H

#include "models/user.h"
#include <string>

class UserService {
public:
    // 注册用户
    static bool registerUser(const User& user);

    // 获取用户信息
    static User getUserInfo(const std::string& userId);

    // 更新用户信息
    static bool updateUserInfo(const User& user);

    // 删除用户
    static bool deleteUser(const std::string& userId);
};

#endif // USER_SERVICE_H
