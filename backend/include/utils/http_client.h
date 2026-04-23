// include/utils/http_client.h
#ifndef HTTP_CLIENT_H
#define HTTP_CLIENT_H

#include <string>
#include <map>

class HttpClient {
public:
    // POST请求
    static std::string post(const std::string& url, const std::string& data, 
                           const std::map<std::string, std::string>& headers = {});

    // GET请求
    static std::string get(const std::string& url, 
                          const std::map<std::string, std::string>& headers = {});

    // 上传文件
    static std::string uploadFile(const std::string& url, const std::string& filePath,
                                  const std::map<std::string, std::string>& headers = {});
};

#endif // HTTP_CLIENT_H
