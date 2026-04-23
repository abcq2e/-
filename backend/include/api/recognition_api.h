// include/api/recognition_api.h
#ifndef RECOGNITION_API_H
#define RECOGNITION_API_H

#include <string>

class RecognitionAPI {
public:
    // 上传图片进行识别
    static std::string uploadImage(const std::string& request);
};

#endif // RECOGNITION_API_H
