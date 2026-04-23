// src/utils/logger.cpp
#include "utils/logger.h"
#include <ctime>
#include <iomanip>
#include <sstream>

std::mutex Logger::logMutex;
std::ofstream Logger::logFile;
bool Logger::fileLogging = false;

void Logger::init(const std::string& filename) {
    std::lock_guard<std::mutex> lock(logMutex);
    if (!filename.empty()) {
        logFile.open(filename, std::ios::app);
        fileLogging = logFile.is_open();
    }
}

void Logger::log(LogLevel level, const std::string& message) {
    std::lock_guard<std::mutex> lock(logMutex);

    // 获取当前时间
    auto now = std::time(nullptr);
    auto tm = *std::localtime(&now);
    std::ostringstream oss;
    oss << std::put_time(&tm, "%Y-%m-%d %H:%M:%S");

    std::string levelStr;
    switch (level) {
        case LogLevel::DEBUG: levelStr = "DEBUG"; break;
        case LogLevel::INFO: levelStr = "INFO"; break;
        case LogLevel::WARNING: levelStr = "WARNING"; break;
        case LogLevel::ERROR: levelStr = "ERROR"; break;
    }

    std::string logMessage = "[" + oss.str() + "] [" + levelStr + "] " + message;

    // 输出到控制台
    if (level >= LogLevel::WARNING) {
        std::cerr << logMessage << std::endl;
    } else {
        std::cout << logMessage << std::endl;
    }

    // 输出到文件
    if (fileLogging && logFile.is_open()) {
        logFile << logMessage << std::endl;
        logFile.flush();
    }
}

void Logger::debug(const std::string& message) {
    log(LogLevel::DEBUG, message);
}

void Logger::info(const std::string& message) {
    log(LogLevel::INFO, message);
}

void Logger::warning(const std::string& message) {
    log(LogLevel::WARNING, message);
}

void Logger::error(const std::string& message) {
    log(LogLevel::ERROR, message);
}

void Logger::close() {
    std::lock_guard<std::mutex> lock(logMutex);
    if (logFile.is_open()) {
        logFile.close();
        fileLogging = false;
    }
}
