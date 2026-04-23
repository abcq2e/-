// src/main.cpp
#include <iostream>
#include <string>
#include <thread>
#include <chrono>
#include "config/config.h"
#include "api/user_api.h"
#include "api/recommendation_api.h"
#include "api/recognition_api.h"
#include "api/record_api.h"
#include "api/report_api.h"
#include "utils/logger.h"

// 简单的HTTP服务器实现（使用Crow框架示例，实际可以使用其他框架）
// 这里提供一个基于socket的简单HTTP服务器实现

#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
#include <unistd.h>
#include <sstream>
#include <fstream>

class SimpleHTTPServer {
private:
    int server_fd;
    int port;
    bool running;

public:
    SimpleHTTPServer(int p) : port(p), running(false) {}

    bool start() {
        server_fd = socket(AF_INET, SOCK_STREAM, 0);
        if (server_fd < 0) {
            Logger::error("Failed to create socket");
            return false;
        }

        int opt = 1;
        if (setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt)) < 0) {
            Logger::error("Failed to set socket options");
            return false;
        }

        struct sockaddr_in address;
        address.sin_family = AF_INET;
        address.sin_addr.s_addr = INADDR_ANY;
        address.sin_port = htons(port);

        if (bind(server_fd, (struct sockaddr *)&address, sizeof(address)) < 0) {
            Logger::error("Failed to bind socket");
            return false;
        }

        if (listen(server_fd, 10) < 0) {
            Logger::error("Failed to listen");
            return false;
        }

        running = true;
        Logger::info("Server started on port " + std::to_string(port));
        return true;
    }

    void run() {
        while (running) {
            struct sockaddr_in client_address;
            socklen_t client_len = sizeof(client_address);
            int client_fd = accept(server_fd, (struct sockaddr *)&client_address, &client_len);

            if (client_fd < 0) {
                continue;
            }

            // 处理请求（简化版）
            handleRequest(client_fd);
            close(client_fd);
        }
    }

    void handleRequest(int client_fd) {
        char buffer[4096] = {0};
        read(client_fd, buffer, 4096);

        std::string request(buffer);
        std::istringstream iss(request);
        std::string method, path, version;
        iss >> method >> path >> version;

        // 路由处理
        std::string response = routeRequest(method, path, request);

        // 发送响应
        send(client_fd, response.c_str(), response.length(), 0);
    }

    std::string routeRequest(const std::string& method, const std::string& path, const std::string& request) {
        // API路由
        if (path.find("/api/user/register") != std::string::npos && method == "POST") {
            return UserAPI::registerUser(request);
        }
        else if (path.find("/api/user/info") != std::string::npos) {
            if (method == "GET") {
                return UserAPI::getUserInfo(request);
            } else if (method == "PUT") {
                return UserAPI::updateUserInfo(request);
            }
        }
        else if (path.find("/api/recommendations") != std::string::npos && method == "GET") {
            return RecommendationAPI::getRecommendations(request);
        }
        else if (path.find("/api/recognition/upload") != std::string::npos && method == "POST") {
            return RecognitionAPI::uploadImage(request);
        }
        else if (path.find("/api/records") != std::string::npos) {
            if (method == "GET") {
                return RecordAPI::getRecords(request);
            } else if (method == "POST") {
                return RecordAPI::saveRecord(request);
            } else if (method == "DELETE") {
                return RecordAPI::deleteRecord(request);
            }
        }
        else if (path.find("/api/weekly-report") != std::string::npos && method == "GET") {
            return ReportAPI::getWeeklyReport(request);
        }

        // 默认404
        return "HTTP/1.1 404 Not Found\r\nContent-Type: application/json\r\n\r\n{\"error\":\"Not Found\"}";
    }

    void stop() {
        running = false;
        if (server_fd >= 0) {
            close(server_fd);
        }
    }
};

int main(int argc, char* argv[]) {
    Logger::info("Health Management Backend Server Starting...");

    // 加载配置
    Config::load("config/config.json");

    // 初始化数据库连接
    if (!Database::getInstance().connect()) {
        Logger::error("Failed to connect to database");
        return 1;
    }

    // 启动HTTP服务器
    int port = Config::getInt("server.port", 8080);
    SimpleHTTPServer server(port);

    if (!server.start()) {
        Logger::error("Failed to start server");
        return 1;
    }

    Logger::info("Server is running. Press Ctrl+C to stop.");

    // 运行服务器
    server.run();

    // 清理
    Database::getInstance().disconnect();
    Logger::info("Server stopped.");

    return 0;
}
