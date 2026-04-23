// src/api/record_api.cpp
#include "api/record_api.h"
#include "dao/record_dao.h"
#include "utils/json_util.h"
#include <sstream>

std::string RecordAPI::getRecords(const std::string& request) {
    try {
        std::string userId = "user123"; // 从请求中解析
        std::vector<DietRecord> records = RecordDAO::getRecordsByUserId(userId);

        std::ostringstream json;
        json << "[";
        for (size_t i = 0; i < records.size(); ++i) {
            if (i > 0) json << ",";
            json << records[i].toJson();
        }
        json << "]";

        return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createResponse(true, json.str());
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("获取记录失败");
    }
}

std::string RecordAPI::saveRecord(const std::string& request) {
    try {
        DietRecord record;
        // record = JsonUtil::jsonToDietRecord(requestBody);
        
        bool success = RecordDAO::createRecord(record);
        if (success) {
            return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createResponse(true, record.toJson());
        } else {
            return "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createErrorResponse("保存失败");
        }
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}

std::string RecordAPI::deleteRecord(const std::string& request) {
    try {
        int recordId = 1; // 从请求中解析
        
        bool success = RecordDAO::deleteRecord(recordId);
        if (success) {
            return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createResponse(true, "");
        } else {
            return "HTTP/1.1 400 Bad Request\r\nContent-Type: application/json\r\n\r\n"
                   + JsonUtil::createErrorResponse("删除失败");
        }
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("服务器错误");
    }
}
