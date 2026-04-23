// src/utils/json_util.cpp
#include "utils/json_util.h"
#include <sstream>
#include <algorithm>

std::string JsonUtil::userToJson(const User& user) {
    std::ostringstream json;
    json << "{"
         << "\"userId\":\"" << user.userId << "\","
         << "\"nickname\":\"" << user.nickname << "\","
         << "\"avatarUrl\":\"" << user.avatarUrl << "\","
         << "\"gender\":\"" << user.gender << "\","
         << "\"age\":" << user.age << ","
         << "\"height\":" << user.height << ","
         << "\"weight\":" << user.weight << ","
         << "\"healthGoal\":" << vectorToJson(user.healthGoal) << ","
         << "\"dietaryPreference\":" << vectorToJson(user.dietaryPreference) << ","
         << "\"diseaseHistory\":\"" << user.diseaseHistory << "\","
         << "\"bmr\":" << user.bmr << ","
         << "\"bmi\":" << user.calculateBMI() << ","
         << "\"createdAt\":\"" << user.createdAt << "\","
         << "\"updatedAt\":\"" << user.updatedAt << "\""
         << "}";
    return json.str();
}

User JsonUtil::jsonToUser(const std::string& json) {
    // 简化实现，实际应使用JSON库如nlohmann/json
    User user;
    // 这里需要解析JSON字符串，简化处理
    return user;
}

std::string JsonUtil::dietRecordToJson(const DietRecord& record) {
    std::ostringstream json;
    json << "{"
         << "\"recordId\":" << record.recordId << ","
         << "\"userId\":\"" << record.userId << "\","
         << "\"mealType\":\"" << record.mealType << "\","
         << "\"imageUrl\":\"" << record.imageUrl << "\","
         << "\"foodName\":\"" << record.foodName << "\","
         << "\"ingredients\":" << vectorToJson(record.ingredients) << ","
         << "\"calories\":" << record.calories << ","
         << "\"protein\":" << record.protein << ","
         << "\"fat\":" << record.fat << ","
         << "\"carbs\":" << record.carbs << ","
         << "\"fiber\":" << record.fiber << ","
         << "\"recognitionConfidence\":" << record.recognitionConfidence << ","
         << "\"healthAdvice\":\"" << record.healthAdvice << "\","
         << "\"recordTime\":\"" << record.recordTime << "\""
         << "}";
    return json.str();
}

DietRecord JsonUtil::jsonToDietRecord(const std::string& json) {
    DietRecord record;
    // 简化实现
    return record;
}

std::string JsonUtil::weeklyReportToJson(const WeeklyReport& report) {
    std::ostringstream json;
    json << "{"
         << "\"reportId\":" << report.reportId << ","
         << "\"userId\":\"" << report.userId << "\","
         << "\"weekStartDate\":\"" << report.weekStartDate << "\","
         << "\"totalCalories\":" << report.totalCalories << ","
         << "\"avgDailyCalories\":" << report.avgDailyCalories << ","
         << "\"nutritionScore\":" << report.nutritionScore << ","
         << "\"weightChange\":" << report.weightChange << ","
         << "\"summary\":{"
         << "\"highlights\":" << vectorToJson(report.summary.highlights) << ","
         << "\"concerns\":" << vectorToJson(report.summary.concerns)
         << "},"
         << "\"nextWeekGoals\":{"
         << "\"calorieTarget\":" << report.nextWeekGoals.calorieTarget << ","
         << "\"nutritionBalance\":\"" << report.nextWeekGoals.nutritionBalance << "\""
         << "},"
         << "\"recommendations\":" << vectorToJson(report.recommendations)
         << "}";
    return json.str();
}

WeeklyReport JsonUtil::jsonToWeeklyReport(const std::string& json) {
    WeeklyReport report;
    // 简化实现
    return report;
}

std::string JsonUtil::vectorToJson(const std::vector<std::string>& vec) {
    std::ostringstream json;
    json << "[";
    for (size_t i = 0; i < vec.size(); ++i) {
        if (i > 0) json << ",";
        json << "\"" << vec[i] << "\"";
    }
    json << "]";
    return json.str();
}

std::vector<std::string> JsonUtil::jsonToVector(const std::string& json) {
    std::vector<std::string> result;
    // 简化实现，实际应解析JSON数组
    return result;
}

std::string JsonUtil::createResponse(bool success, const std::string& data, const std::string& message) {
    std::ostringstream json;
    json << "{\"success\":" << (success ? "true" : "false");
    if (!data.empty()) {
        json << ",\"data\":" << data;
    }
    if (!message.empty()) {
        json << ",\"message\":\"" << message << "\"";
    }
    json << "}";
    return json.str();
}

std::string JsonUtil::createErrorResponse(const std::string& message) {
    return createResponse(false, "", message);
}
