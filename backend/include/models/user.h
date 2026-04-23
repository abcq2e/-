// include/models/user.h
#ifndef USER_H
#define USER_H

#include <string>
#include <vector>

class User {
public:
    std::string userId;          // 用户ID（微信openid）
    std::string nickname;        // 昵称
    std::string avatarUrl;       // 头像URL
    char gender;                 // 性别 M/F
    int age;                     // 年龄
    double height;               // 身高(cm)
    double weight;               // 体重(kg)
    std::vector<std::string> healthGoal;      // 健康目标
    std::vector<std::string> dietaryPreference; // 饮食偏好
    std::string diseaseHistory;  // 疾病史
    double bmr;                  // 基础代谢率
    std::string createdAt;       // 创建时间
    std::string updatedAt;       // 更新时间

    User();
    ~User();

    // 计算BMI
    double calculateBMI() const;

    // 计算BMR
    double calculateBMR() const;

    // 转换为JSON字符串
    std::string toJson() const;

    // 从JSON字符串创建
    static User fromJson(const std::string& json);
};

#endif // USER_H
