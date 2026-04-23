// include/dao/database.h
#ifndef DATABASE_H
#define DATABASE_H

#include <mysql/mysql.h>
#include <string>
#include <mutex>

class Database {
private:
    static Database* instance;
    static std::mutex mutex;
    MYSQL* connection;
    std::string host;
    std::string user;
    std::string password;
    std::string database;
    int port;

    Database();
    ~Database();

public:
    // 单例模式
    static Database& getInstance();
    Database(const Database&) = delete;
    Database& operator=(const Database&) = delete;

    // 连接数据库
    bool connect();
    bool connect(const std::string& host, const std::string& user, 
                 const std::string& password, const std::string& database, int port = 3306);

    // 断开连接
    void disconnect();

    // 执行查询
    MYSQL_RES* query(const std::string& sql);
    
    // 执行更新（INSERT, UPDATE, DELETE）
    bool execute(const std::string& sql);

    // 获取连接
    MYSQL* getConnection() { return connection; }

    // 检查连接状态
    bool isConnected() const;
};

#endif // DATABASE_H
