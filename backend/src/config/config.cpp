// src/config/config.cpp
#include "config/config.h"
#include <fstream>
#include <sstream>
#include <iostream>

std::map<std::string, std::string> Config::configMap;

void Config::load(const std::string& filename) {
    // 简化实现，实际应使用JSON解析库
    // 设置默认值
    configMap["server.port"] = "8080";
    configMap["database.host"] = "localhost";
    configMap["database.user"] = "root";
    configMap["database.password"] = "";
    configMap["database.database"] = "health_management";
    configMap["database.port"] = "3306";
}

std::string Config::getString(const std::string& key, const std::string& defaultValue) {
    auto it = configMap.find(key);
    if (it != configMap.end()) {
        return it->second;
    }
    return defaultValue;
}

int Config::getInt(const std::string& key, int defaultValue) {
    std::string value = getString(key);
    if (value.empty()) {
        return defaultValue;
    }
    return std::stoi(value);
}

double Config::getDouble(const std::string& key, double defaultValue) {
    std::string value = getString(key);
    if (value.empty()) {
        return defaultValue;
    }
    return std::stod(value);
}

bool Config::getBool(const std::string& key, bool defaultValue) {
    std::string value = getString(key);
    if (value == "true" || value == "1") {
        return true;
    } else if (value == "false" || value == "0") {
        return false;
    }
    return defaultValue;
}

void Config::setString(const std::string& key, const std::string& value) {
    configMap[key] = value;
}
