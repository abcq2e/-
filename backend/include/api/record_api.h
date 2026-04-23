// include/api/record_api.h
#ifndef RECORD_API_H
#define RECORD_API_H

#include <string>

class RecordAPI {
public:
    // 获取记录列表
    static std::string getRecords(const std::string& request);

    // 保存记录
    static std::string saveRecord(const std::string& request);

    // 删除记录
    static std::string deleteRecord(const std::string& request);
};

#endif // RECORD_API_H
