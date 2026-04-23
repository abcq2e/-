// src/services/recognition_service.cpp
#include "services/recognition_service.h"
#include "services/user_service.h"
#include "utils/http_client.h"
#include "utils/logger.h"
#include <sstream>

DietRecord RecognitionService::recognizeImage(const std::string& imagePath) {
    DietRecord record;
    
    // 这里应该调用第三方AI识别API（如腾讯云、百度AI等）
    // 简化实现，返回模拟数据
    record.foodName = "识别出的食物";
    record.ingredients = {"食材1", "食材2", "食材3"};
    record.calories = 300.0;
    record.protein = 25.0;
    record.fat = 10.0;
    record.carbs = 30.0;
    record.fiber = 5.0;
    record.recognitionConfidence = 0.92;
    record.imageUrl = imagePath;

    Logger::info("Image recognized: " + imagePath);
    return record;
}

std::string RecognitionService::generateHealthAdvice(const DietRecord& record, const std::string& userId) {
    std::ostringstream advice;
    
    User user = UserService::getUserInfo(userId);
    double bmi = user.calculateBMI();

    // 根据BMI和营养成分生成建议
    if (record.calories > 500) {
        advice << "此餐食卡路里较高，建议适量食用";
    } else if (record.calories < 200) {
        advice << "此餐食卡路里较低，可以搭配其他食物";
    } else {
        advice << "此餐食营养均衡，适合食用";
    }

    if (record.protein < 15) {
        advice << "，建议补充蛋白质";
    }

    if (bmi > 24 && record.fat > 15) {
        advice << "，脂肪含量较高，建议控制摄入";
    }

    return advice.str();
}
