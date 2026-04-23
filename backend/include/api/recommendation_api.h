// include/api/recommendation_api.h
#ifndef RECOMMENDATION_API_H
#define RECOMMENDATION_API_H

#include <string>

class RecommendationAPI {
public:
    // 获取推荐餐食列表
    static std::string getRecommendations(const std::string& request);
};

#endif // RECOMMENDATION_API_H
