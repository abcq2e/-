// include/utils/logger.h
#ifndef LOGGER_H
#define LOGGER_H

#include <string>
#include <fstream>
#include <mutex>
#include <iostream>

enum class LogLevel {
    DEBUG,
    INFO,
    WARNING,
    ERROR
};

class Logger {
private:
    static std::mutex logMutex;
    static std::ofstream logFile;
    static bool fileLogging;

    static void log(LogLevel level, const std::string& message);

public:
    static void init(const std::string& filename = "");
    static void debug(const std::string& message);
    static void info(const std::string& message);
    static void warning(const std::string& message);
    static void error(const std::string& message);
    static void close();
};

#endif // LOGGER_H
