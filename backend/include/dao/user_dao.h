// include/dao/user_dao.h
#ifndef USER_DAO_H
#define USER_DAO_H

#include "models/user.h"
#include <vector>

class UserDAO {
public:
    // 创建用户
    static bool createUser(const User& user);

    // 根据ID获取用户
    static User getUserById(const std::string& userId);

    // 更新用户信息
    static bool updateUser(const User& user);

    // 删除用户
    static bool deleteUser(const std::string& userId);

    // 检查用户是否存在
    static bool userExists(const std::string& userId);
};

#endif // USER_DAO_H
