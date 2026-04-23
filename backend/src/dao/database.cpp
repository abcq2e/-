// src/dao/database.cpp
#include "dao/database.h"
#include "config/config.h"
#include "utils/logger.h"
#include <iostream>

Database* Database::instance = nullptr;
std::mutex Database::mutex;

Database::Database() : connection(nullptr), port(3306) {
}

Database::~Database() {
    disconnect();
}

Database& Database::getInstance() {
    std::lock_guard<std::mutex> lock(mutex);
    if (instance == nullptr) {
        instance = new Database();
    }
    return *instance;
}

bool Database::connect() {
    std::string host = Config::getString("database.host", "localhost");
    std::string user = Config::getString("database.user", "root");
    std::string password = Config::getString("database.password", "");
    std::string database = Config::getString("database.database", "health_management");
    int port = Config::getInt("database.port", 3306);
    
    return connect(host, user, password, database, port);
}

bool Database::connect(const std::string& host, const std::string& user, 
                      const std::string& password, const std::string& database, int port) {
    this->host = host;
    this->user = user;
    this->password = password;
    this->database = database;
    this->port = port;

    connection = mysql_init(nullptr);
    if (connection == nullptr) {
        Logger::error("Failed to initialize MySQL");
        return false;
    }

    if (mysql_real_connect(connection, host.c_str(), user.c_str(), 
                          password.c_str(), database.c_str(), port, nullptr, 0) == nullptr) {
        Logger::error("Failed to connect to MySQL: " + std::string(mysql_error(connection)));
        mysql_close(connection);
        connection = nullptr;
        return false;
    }

    mysql_set_character_set(connection, "utf8mb4");
    Logger::info("Connected to MySQL database: " + database);
    return true;
}

void Database::disconnect() {
    if (connection != nullptr) {
        mysql_close(connection);
        connection = nullptr;
        Logger::info("Disconnected from MySQL");
    }
}

MYSQL_RES* Database::query(const std::string& sql) {
    if (!isConnected()) {
        Logger::error("Database not connected");
        return nullptr;
    }

    if (mysql_query(connection, sql.c_str()) != 0) {
        Logger::error("Query failed: " + std::string(mysql_error(connection)));
        return nullptr;
    }

    return mysql_store_result(connection);
}

bool Database::execute(const std::string& sql) {
    if (!isConnected()) {
        Logger::error("Database not connected");
        return false;
    }

    if (mysql_query(connection, sql.c_str()) != 0) {
        Logger::error("Execute failed: " + std::string(mysql_error(connection)));
        return false;
    }

    return true;
}

bool Database::isConnected() const {
    return connection != nullptr && mysql_ping(connection) == 0;
}
