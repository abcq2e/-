// include/services/report_service.h
#ifndef REPORT_SERVICE_H
#define REPORT_SERVICE_H

#include "models/weekly_report.h"
#include <string>

class ReportService {
public:
    // 生成周报
    static WeeklyReport generateWeeklyReport(const std::string& userId, const std::string& weekStartDate);

    // 获取本周周报
    static WeeklyReport getCurrentWeekReport(const std::string& userId);
};

#endif // REPORT_SERVICE_H
