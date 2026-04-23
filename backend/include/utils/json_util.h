// include/utils/json_util.h
#ifndef JSON_UTIL_H
#define JSON_UTIL_H

#include "models/user.h"
#include "models/diet_record.h"
#include "models/weekly_report.h"
#include <string>
#include <vector>

class JsonUtil {
public:
    // User相关
    static std::string userToJson(const User& user);
    static User jsonToUser(const std::string& json);

    // DietRecord相关
    static std::string dietRecordToJson(const DietRecord& record);
    static DietRecord jsonToDietRecord(const std::string& json);

    // WeeklyReport相关
    static std::string weeklyReportToJson(const WeeklyReport& report);
    static WeeklyReport jsonToWeeklyReport(const std::string& json);

    // 通用工具
    static std::string vectorToJson(const std::vector<std::string>& vec);
    static std::vector<std::string> jsonToVector(const std::string& json);

    // 创建响应JSON
    static std::string createResponse(bool success, const std::string& data, const std::string& message = "");
    static std::string createErrorResponse(const std::string& message);
};

#endif // JSON_UTIL_H
