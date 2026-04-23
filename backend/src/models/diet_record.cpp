// src/models/diet_record.cpp
#include "models/diet_record.h"
#include "utils/json_util.h"

DietRecord::DietRecord() 
    : recordId(0), calories(0.0), protein(0.0), fat(0.0), 
      carbs(0.0), fiber(0.0), recognitionConfidence(0.0) {
}

DietRecord::~DietRecord() {
}

std::string DietRecord::toJson() const {
    return JsonUtil::dietRecordToJson(*this);
}

DietRecord DietRecord::fromJson(const std::string& json) {
    return JsonUtil::jsonToDietRecord(json);
}
