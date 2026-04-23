cmake_minimum_required(VERSION 3.10)
project(HealthManagementBackend)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# 查找依赖库
find_package(PkgConfig REQUIRED)

# MySQL Connector
find_path(MYSQL_INCLUDE_DIR mysql/mysql.h
    PATHS
    /usr/include/mysql
    /usr/local/include/mysql
    /opt/homebrew/include/mysql
)

find_library(MYSQL_LIBRARY
    NAMES mysqlclient libmysqlclient
    PATHS
    /usr/lib
    /usr/local/lib
    /opt/homebrew/lib
)

# 包含目录
include_directories(${MYSQL_INCLUDE_DIR})
include_directories(${CMAKE_SOURCE_DIR}/include)

# 源文件
set(SOURCES
    src/main.cpp
    src/api/user_api.cpp
    src/api/recommendation_api.cpp
    src/api/recognition_api.cpp
    src/api/record_api.cpp
    src/api/report_api.cpp
    src/services/user_service.cpp
    src/services/recommendation_service.cpp
    src/services/recognition_service.cpp
    src/services/report_service.cpp
    src/models/user.cpp
    src/models/diet_record.cpp
    src/models/weekly_report.cpp
    src/dao/database.cpp
    src/dao/user_dao.cpp
    src/dao/record_dao.cpp
    src/utils/json_util.cpp
    src/utils/http_client.cpp
    src/utils/logger.cpp
    src/config/config.cpp
)

# 创建可执行文件
add_executable(${PROJECT_NAME} ${SOURCES})

# 链接库
target_link_libraries(${PROJECT_NAME}
    ${MYSQL_LIBRARY}
    pthread
    curl
    ssl
    crypto
)

# 编译选项
if(CMAKE_COMPILER_IS_GNUCXX OR CMAKE_CXX_COMPILER_ID MATCHES "Clang")
    target_compile_options(${PROJECT_NAME} PRIVATE -Wall -Wextra -O2)
endif()
