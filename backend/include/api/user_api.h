// include/api/user_api.h
#ifndef USER_API_H
#define USER_API_H

#include <string>

class UserAPI {
public:
    // 用户注册
    static std::string registerUser(const std::string& request);

    // 获取用户信息
    static std::string getUserInfo(const std::string& request);

    // 更新用户信息
    static std::string updateUserInfo(const std::string& request);
};

#endif // USER_API_H
