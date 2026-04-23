// src/dao/user_dao.cpp
#include "dao/user_dao.h"
#include "dao/database.h"
#include "utils/json_util.h"
#include <sstream>
#include <mysql/mysql.h>

bool UserDAO::createUser(const User& user) {
    std::ostringstream sql;
    sql << "INSERT INTO users (user_id, nickname, avatar_url, gender, age, height, weight, "
        << "health_goal, dietary_preference, disease_history, bmr, created_at, updated_at) "
        << "VALUES ('" << user.userId << "', '" << user.nickname << "', '" 
        << user.avatarUrl << "', '" << user.gender << "', " << user.age << ", "
        << user.height << ", " << user.weight << ", '"
        << JsonUtil::vectorToJson(user.healthGoal) << "', '"
        << JsonUtil::vectorToJson(user.dietaryPreference) << "', '"
        << user.diseaseHistory << "', " << user.bmr << ", NOW(), NOW())";

    return Database::getInstance().execute(sql.str());
}

User UserDAO::getUserById(const std::string& userId) {
    User user;
    std::string sql = "SELECT * FROM users WHERE user_id = '" + userId + "'";
    
    MYSQL_RES* result = Database::getInstance().query(sql);
    if (result == nullptr) {
        return user;
    }

    MYSQL_ROW row = mysql_fetch_row(result);
    if (row != nullptr) {
        user.userId = row[0] ? row[0] : "";
        user.nickname = row[1] ? row[1] : "";
        user.avatarUrl = row[2] ? row[2] : "";
        user.gender = row[3] ? row[3][0] : 'M';
        user.age = row[4] ? std::stoi(row[4]) : 0;
        user.height = row[5] ? std::stod(row[5]) : 0.0;
        user.weight = row[6] ? std::stod(row[6]) : 0.0;
        // 解析JSON字段
        if (row[7]) user.healthGoal = JsonUtil::jsonToVector(row[7]);
        if (row[8]) user.dietaryPreference = JsonUtil::jsonToVector(row[8]);
        user.diseaseHistory = row[9] ? row[9] : "";
        user.bmr = row[10] ? std::stod(row[10]) : 0.0;
    }

    mysql_free_result(result);
    return user;
}

bool UserDAO::updateUser(const User& user) {
    std::ostringstream sql;
    sql << "UPDATE users SET nickname = '" << user.nickname << "', "
        << "avatar_url = '" << user.avatarUrl << "', "
        << "gender = '" << user.gender << "', "
        << "age = " << user.age << ", "
        << "height = " << user.height << ", "
        << "weight = " << user.weight << ", "
        << "health_goal = '" << JsonUtil::vectorToJson(user.healthGoal) << "', "
        << "dietary_preference = '" << JsonUtil::vectorToJson(user.dietaryPreference) << "', "
        << "disease_history = '" << user.diseaseHistory << "', "
        << "bmr = " << user.bmr << ", "
        << "updated_at = NOW() "
        << "WHERE user_id = '" << user.userId << "'";

    return Database::getInstance().execute(sql.str());
}

bool UserDAO::deleteUser(const std::string& userId) {
    std::string sql = "DELETE FROM users WHERE user_id = '" + userId + "'";
    return Database::getInstance().execute(sql);
}

bool UserDAO::userExists(const std::string& userId) {
    std::string sql = "SELECT COUNT(*) FROM users WHERE user_id = '" + userId + "'";
    MYSQL_RES* result = Database::getInstance().query(sql);
    if (result == nullptr) {
        return false;
    }

    MYSQL_ROW row = mysql_fetch_row(result);
    bool exists = (row != nullptr && std::stoi(row[0]) > 0);
    mysql_free_result(result);
    return exists;
}
