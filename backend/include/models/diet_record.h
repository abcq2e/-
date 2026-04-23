// include/models/diet_record.h
#ifndef DIET_RECORD_H
#define DIET_RECORD_H

#include <string>
#include <vector>

class DietRecord {
public:
    int recordId;
    std::string userId;
    std::string mealType;         // 餐食类型（早餐/午餐/晚餐/加餐）
    std::string imageUrl;
    std::string foodName;
    std::vector<std::string> ingredients;
    double calories;
    double protein;
    double fat;
    double carbs;
    double fiber;
    double recognitionConfidence;
    std::string healthAdvice;
    std::string recordTime;
    std::string createdAt;

    DietRecord();
    ~DietRecord();

    std::string toJson() const;
    static DietRecord fromJson(const std::string& json);
};

#endif // DIET_RECORD_H
