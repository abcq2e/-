// src/services/report_service.cpp
#include "services/report_service.h"
#include "dao/record_dao.h"
#include "services/user_service.h"
#include "utils/logger.h"
#include <ctime>
#include <sstream>
#include <iomanip>

WeeklyReport ReportService::generateWeeklyReport(const std::string& userId, const std::string& weekStartDate) {
    WeeklyReport report;
    report.userId = userId;
    report.weekStartDate = weekStartDate;

    // 获取本周所有记录
    std::vector<DietRecord> records = RecordDAO::getRecordsByUserId(userId, 100, 0);

    // 计算统计数据
    double totalCalories = 0.0;
    int recordCount = 0;
    for (const auto& record : records) {
        totalCalories += record.calories;
        recordCount++;
    }

    report.totalCalories = totalCalories;
    report.avgDailyCalories = recordCount > 0 ? totalCalories / 7.0 : 0.0;

    // 计算营养评分（简化）
    report.nutritionScore = 80; // 简化计算

    // 生成总结
    if (report.avgDailyCalories < 1200) {
        report.summary.highlights.push_back("本周饮食控制良好");
        report.summary.concerns.push_back("卡路里摄入可能偏低，注意营养均衡");
    } else if (report.avgDailyCalories > 2000) {
        report.summary.highlights.push_back("本周饮食丰富");
        report.summary.concerns.push_back("卡路里摄入偏高，建议适当控制");
    } else {
        report.summary.highlights.push_back("本周饮食均衡");
    }

    // 下周目标
    report.nextWeekGoals.calorieTarget = report.avgDailyCalories * 0.95; // 略低于本周
    report.nextWeekGoals.nutritionBalance = "保持营养均衡";

    // 建议
    report.recommendations.push_back("增加蔬菜摄入");
    report.recommendations.push_back("保持规律饮食");

    Logger::info("Weekly report generated for user: " + userId);
    return report;
}

WeeklyReport ReportService::getCurrentWeekReport(const std::string& userId) {
    // 获取本周开始日期
    std::time_t now = std::time(nullptr);
    std::tm* tm = std::localtime(&now);
    int daysSinceMonday = (tm->tm_wday + 6) % 7; // 计算距离周一的天数
    std::time_t weekStart = now - (daysSinceMonday * 24 * 60 * 60);
    std::tm* weekStartTm = std::localtime(&weekStart);

    std::ostringstream oss;
    oss << std::put_time(weekStartTm, "%Y-%m-%d");
    std::string weekStartDate = oss.str();

    return generateWeeklyReport(userId, weekStartDate);
}
