// include/config/config.h
#ifndef CONFIG_H
#define CONFIG_H

#include <string>
#include <map>

class Config {
private:
    static std::map<std::string, std::string> configMap;

public:
    // 加载配置文件
    static void load(const std::string& filename);

    // 获取配置值
    static std::string getString(const std::string& key, const std::string& defaultValue = "");
    static int getInt(const std::string& key, int defaultValue = 0);
    static double getDouble(const std::string& key, double defaultValue = 0.0);
    static bool getBool(const std::string& key, bool defaultValue = false);

    // 设置配置值
    static void setString(const std::string& key, const std::string& value);
};

#endif // CONFIG_H
