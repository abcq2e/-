// src/api/recommendation_api.cpp
#include "api/recommendation_api.h"
#include "services/recommendation_service.h"
#include "services/user_service.h"
#include "utils/json_util.h"
#include <sstream>

std::string RecommendationAPI::getRecommendations(const std::string& request) {
    try {
        // 从请求中获取userId（简化实现）
        std::string userId = "user123";
        User user = UserService::getUserInfo(userId);
        
        std::vector<RecommendedMeal> meals = RecommendationService::getRecommendations(user);

        // 转换为JSON数组
        std::ostringstream json;
        json << "[";
        for (size_t i = 0; i < meals.size(); ++i) {
            if (i > 0) json << ",";
            json << "{"
                 << "\"mealId\":" << meals[i].mealId << ","
                 << "\"mealName\":\"" << meals[i].mealName << "\","
                 << "\"imageUrl\":\"" << meals[i].imageUrl << "\","
                 << "\"ingredients\":" << JsonUtil::vectorToJson(meals[i].ingredients) << ","
                 << "\"calories\":" << meals[i].calories << ","
                 << "\"protein\":" << meals[i].protein << ","
                 << "\"fat\":" << meals[i].fat << ","
                 << "\"carbs\":" << meals[i].carbs << ","
                 << "\"fiber\":" << meals[i].fiber << ","
                 << "\"recommendationReason\":\"" << meals[i].recommendationReason << "\""
                 << "}";
        }
        json << "]";

        return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createResponse(true, json.str());
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}
