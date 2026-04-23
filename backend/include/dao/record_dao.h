// include/dao/record_dao.h
#ifndef RECORD_DAO_H
#define RECORD_DAO_H

#include "models/diet_record.h"
#include <vector>
#include <string>

class RecordDAO {
public:
    // 创建记录
    static bool createRecord(const DietRecord& record);

    // 根据ID获取记录
    static DietRecord getRecordById(int recordId);

    // 获取用户的所有记录
    static std::vector<DietRecord> getRecordsByUserId(const std::string& userId, 
                                                       int limit = 10, int offset = 0);

    // 删除记录
    static bool deleteRecord(int recordId);

    // 更新记录
    static bool updateRecord(const DietRecord& record);
};

#endif // RECORD_DAO_H
