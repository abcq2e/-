// src/models/user.cpp
#include "models/user.h"
#include "utils/json_util.h"
#include <cmath>

User::User() : gender('M'), age(0), height(0.0), weight(0.0), bmr(0.0) {
}

User::~User() {
}

double User::calculateBMI() const {
    if (height <= 0) return 0.0;
    double heightInMeters = height / 100.0;
    return weight / (heightInMeters * heightInMeters);
}

double User::calculateBMR() const {
    if (gender == 'M') {
        return 88.362 + (13.397 * weight) + (4.799 * height) - (5.677 * age);
    } else {
        return 447.593 + (9.247 * weight) + (3.098 * height) - (4.330 * age);
    }
}

std::string User::toJson() const {
    return JsonUtil::userToJson(*this);
}

User User::fromJson(const std::string& json) {
    return JsonUtil::jsonToUser(json);
}
