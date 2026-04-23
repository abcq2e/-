// include/services/recognition_service.h
#ifndef RECOGNITION_SERVICE_H
#define RECOGNITION_SERVICE_H

#include "models/diet_record.h"
#include <string>

class RecognitionService {
public:
    // 识别图片（调用第三方API）
    static DietRecord recognizeImage(const std::string& imagePath);

    // 生成健康建议
    static std::string generateHealthAdvice(const DietRecord& record, const std::string& userId);
};

#endif // RECOGNITION_SERVICE_H
