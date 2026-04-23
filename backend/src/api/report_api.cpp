// src/api/report_api.cpp
#include "api/report_api.h"
#include "services/report_service.h"
#include "utils/json_util.h"

std::string ReportAPI::getWeeklyReport(const std::string& request) {
    try {
        std::string userId = "user123"; // 从请求中解析
        
        WeeklyReport report = ReportService::getCurrentWeekReport(userId);
        
        return "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createResponse(true, report.toJson());
    } catch (const std::exception& e) {
        return "HTTP/1.1 500 Internal Server Error\r\nContent-Type: application/json\r\n\r\n"
               + JsonUtil::createErrorResponse("获取周报失败");
    }
}
