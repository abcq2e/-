// include/models/weekly_report.h
#ifndef WEEKLY_REPORT_H
#define WEEKLY_REPORT_H

#include <string>
#include <vector>

struct Summary {
    std::vector<std::string> highlights;
    std::vector<std::string> concerns;
};

struct NextWeekGoals {
    double calorieTarget;
    std::string nutritionBalance;
};

class WeeklyReport {
public:
    int reportId;
    std::string userId;
    std::string weekStartDate;
    double totalCalories;
    double avgDailyCalories;
    int nutritionScore;
    double weightChange;
    Summary summary;
    NextWeekGoals nextWeekGoals;
    std::vector<std::string> recommendations;
    std::string createdAt;

    WeeklyReport();
    ~WeeklyReport();

    std::string toJson() const;
    static WeeklyReport fromJson(const std::string& json);
};

#endif // WEEKLY_REPORT_H
