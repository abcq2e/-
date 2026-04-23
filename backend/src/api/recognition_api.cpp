// src/api/recognition_api.cpp
#include "api/recognition_api.h"
#include "services/recognition_service.h"
#include "utils/json_util.h"
#include <sstream>

std::string RecognitionAPI::uploadImage(const std::string& request) {
    try {
        // 从请求中提取图片路径（简化实现）
        std::string imagePath = "/tmp/uploaded_image.jpg";
        
        DietRecord record = RecognitionService::recognizeImage(imagePath);
        
        std::string recordJson = record.toJson();
        return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createResponse(true, recordJson);
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("识别失败");
    }
}
