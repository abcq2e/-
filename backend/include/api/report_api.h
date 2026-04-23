// include/api/report_api.h
#ifndef REPORT_API_H
#define REPORT_API_H

#include <string>

class ReportAPI {
public:
    // 获取本周周报
    static std::string getWeeklyReport(const std::string& request);
};

#endif // REPORT_API_H
