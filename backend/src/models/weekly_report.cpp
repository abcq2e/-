// src/models/weekly_report.cpp
#include "models/weekly_report.h"
#include "utils/json_util.h"

WeeklyReport::WeeklyReport() 
    : reportId(0), totalCalories(0.0), avgDailyCalories(0.0), 
      nutritionScore(0), weightChange(0.0) {
}

WeeklyReport::~WeeklyReport() {
}

std::string WeeklyReport::toJson() const {
    return JsonUtil::weeklyReportToJson(*this);
}

WeeklyReport WeeklyReport::fromJson(const std::string& json) {
    return JsonUtil::jsonToWeeklyReport(json);
}
