// include/services/recommendation_service.h
#ifndef RECOMMENDATION_SERVICE_H
#define RECOMMENDATION_SERVICE_H

#include "models/user.h"
#include <vector>
#include <string>

struct RecommendedMeal {
    int mealId;
    std::string mealName;
    std::string imageUrl;
    std::vector<std::string> ingredients;
    double calories;
    double protein;
    double fat;
    double carbs;
    double fiber;
    std::string recommendationReason;
};

class RecommendationService {
public:
    // 获取推荐餐食列表
    static std::vector<RecommendedMeal> getRecommendations(const User& user, int limit = 10);

    // 生成推荐原因
    static std::string generateRecommendationReason(const RecommendedMeal& meal, const User& user);
};

#endif // RECOMMENDATION_SERVICE_H
