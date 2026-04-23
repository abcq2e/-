// src/services/recommendation_service.cpp
#include "services/recommendation_service.h"
#include "dao/database.h"
#include "utils/json_util.h"
#include <mysql/mysql.h>
#include <sstream>
#include <algorithm>

std::vector<RecommendedMeal> RecommendationService::getRecommendations(const User& user, int limit) {
    std::vector<RecommendedMeal> meals;

    // 查询推荐餐食（简化实现，实际应根据用户信息进行个性化推荐）
    std::ostringstream sql;
    sql << "SELECT meal_id, meal_name, image_url, ingredients, calories, protein, fat, carbs "
        << "FROM recommended_meals ORDER BY RAND() LIMIT " << limit;

    MYSQL_RES* result = Database::getInstance().query(sql.str());
    if (result == nullptr) {
        return meals;
    }

    MYSQL_ROW row;
    while ((row = mysql_fetch_row(result)) != nullptr) {
        RecommendedMeal meal;
        meal.mealId = std::stoi(row[0]);
        meal.mealName = row[1] ? row[1] : "";
        meal.imageUrl = row[2] ? row[2] : "";
        if (row[3]) meal.ingredients = JsonUtil::jsonToVector(row[3]);
        meal.calories = row[4] ? std::stod(row[4]) : 0.0;
        meal.protein = row[5] ? std::stod(row[5]) : 0.0;
        meal.fat = row[6] ? std::stod(row[6]) : 0.0;
        meal.carbs = row[7] ? std::stod(row[7]) : 0.0;
        meal.recommendationReason = generateRecommendationReason(meal, user);
        meals.push_back(meal);
    }

    mysql_free_result(result);
    return meals;
}

std::string RecommendationService::generateRecommendationReason(const RecommendedMeal& meal, const User& user) {
    std::ostringstream reason;
    
    double bmi = user.calculateBMI();
    
    if (bmi < 18.5) {
        reason << "适合增重人群，营养丰富";
    } else if (bmi < 24) {
        reason << "营养均衡，适合维持健康体重";
    } else {
        reason << "低卡路里，适合减脂人群";
    }

    // 根据健康目标
    for (const auto& goal : user.healthGoal) {
        if (goal == "减脂" && meal.calories < 300) {
            reason << "，低卡路里适合减脂";
            break;
        } else if (goal == "增肌" && meal.protein > 20) {
            reason << "，高蛋白适合增肌";
            break;
        }
    }

    return reason.str();
}
