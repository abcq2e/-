// src/dao/record_dao.cpp
#include "dao/record_dao.h"
#include "dao/database.h"
#include "utils/json_util.h"
#include <mysql/mysql.h>
#include <sstream>

bool RecordDAO::createRecord(const DietRecord& record) {
    std::ostringstream sql;
    sql << "INSERT INTO diet_records (user_id, meal_type, image_url, food_name, ingredients, "
        << "calories, protein, fat, carbs, fiber, recognition_confidence, health_advice, "
        << "record_time, created_at) VALUES ('"
        << record.userId << "', '" << record.mealType << "', '" << record.imageUrl << "', '"
        << record.foodName << "', '" << JsonUtil::vectorToJson(record.ingredients) << "', "
        << record.calories << ", " << record.protein << ", " << record.fat << ", "
        << record.carbs << ", " << record.fiber << ", " << record.recognitionConfidence << ", '"
        << record.healthAdvice << "', '" << record.recordTime << "', NOW())";

    return Database::getInstance().execute(sql.str());
}

DietRecord RecordDAO::getRecordById(int recordId) {
    DietRecord record;
    std::ostringstream sql;
    sql << "SELECT * FROM diet_records WHERE record_id = " << recordId;
    
    MYSQL_RES* result = Database::getInstance().query(sql.str());
    if (result == nullptr) {
        return record;
    }

    MYSQL_ROW row = mysql_fetch_row(result);
    if (row != nullptr) {
        record.recordId = std::stoi(row[0]);
        record.userId = row[1] ? row[1] : "";
        record.mealType = row[2] ? row[2] : "";
        record.imageUrl = row[3] ? row[3] : "";
        record.foodName = row[4] ? row[4] : "";
        if (row[5]) record.ingredients = JsonUtil::jsonToVector(row[5]);
        record.calories = row[6] ? std::stod(row[6]) : 0.0;
        record.protein = row[7] ? std::stod(row[7]) : 0.0;
        record.fat = row[8] ? std::stod(row[8]) : 0.0;
        record.carbs = row[9] ? std::stod(row[9]) : 0.0;
        record.fiber = row[10] ? std::stod(row[10]) : 0.0;
        record.recognitionConfidence = row[12] ? std::stod(row[12]) : 0.0;
        record.healthAdvice = row[13] ? row[13] : "";
        record.recordTime = row[14] ? row[14] : "";
    }

    mysql_free_result(result);
    return record;
}

std::vector<DietRecord> RecordDAO::getRecordsByUserId(const std::string& userId, int limit, int offset) {
    std::vector<DietRecord> records;
    std::ostringstream sql;
    sql << "SELECT * FROM diet_records WHERE user_id = '" << userId 
        << "' ORDER BY record_time DESC LIMIT " << limit << " OFFSET " << offset;
    
    MYSQL_RES* result = Database::getInstance().query(sql.str());
    if (result == nullptr) {
        return records;
    }

    MYSQL_ROW row;
    while ((row = mysql_fetch_row(result)) != nullptr) {
        DietRecord record;
        record.recordId = std::stoi(row[0]);
        record.userId = row[1] ? row[1] : "";
        record.mealType = row[2] ? row[2] : "";
        record.imageUrl = row[3] ? row[3] : "";
        record.foodName = row[4] ? row[4] : "";
        if (row[5]) record.ingredients = JsonUtil::jsonToVector(row[5]);
        record.calories = row[6] ? std::stod(row[6]) : 0.0;
        record.protein = row[7] ? std::stod(row[7]) : 0.0;
        record.fat = row[8] ? std::stod(row[8]) : 0.0;
        record.carbs = row[9] ? std::stod(row[9]) : 0.0;
        record.fiber = row[10] ? std::stod(row[10]) : 0.0;
        record.recognitionConfidence = row[12] ? std::stod(row[12]) : 0.0;
        record.healthAdvice = row[13] ? row[13] : "";
        record.recordTime = row[14] ? row[14] : "";
        records.push_back(record);
    }

    mysql_free_result(result);
    return records;
}

bool RecordDAO::deleteRecord(int recordId) {
    std::ostringstream sql;
    sql << "DELETE FROM diet_records WHERE record_id = " << recordId;
    return Database::getInstance().execute(sql.str());
}

bool RecordDAO::updateRecord(const DietRecord& record) {
    std::ostringstream sql;
    sql << "UPDATE diet_records SET meal_type = '" << record.mealType << "', "
        << "food_name = '" << record.foodName << "', "
        << "ingredients = '" << JsonUtil::vectorToJson(record.ingredients) << "', "
        << "calories = " << record.calories << ", "
        << "protein = " << record.protein << ", "
        << "fat = " << record.fat << ", "
        << "carbs = " << record.carbs << ", "
        << "fiber = " << record.fiber << ", "
        << "health_advice = '" << record.healthAdvice << "' "
        << "WHERE record_id = " << record.recordId;

    return Database::getInstance().execute(sql.str());
}
