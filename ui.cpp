#include <iostream>
#include <vector>
// 冒泡排序函数
// 时间复杂度: O(n²)
// 空间复杂度: O(1)
void bubbleSort(std::vector<int>& arr) {
    int n = arr.size();
    
    // 外层循环控制排序轮数
    for (int i = 0; i < n - 1; i++) {
        bool swapped = false; // 优化：检测是否有交换发生
        
        // 内层循环进行相邻元素比较和交换
        // 每次外层循环后，最大的元素会"冒泡"到末尾
        for (int j = 0; j < n - i - 1; j++) {
            // 如果前一个元素大于后一个元素，则交换
            if (arr[j] > arr[j + 1]) {
                // 交换元素
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;
                swapped = true;
            }
        }
        
        // 如果这一轮没有发生交换，说明数组已经有序，可以提前结束
        if (!swapped) {
            break;
        }
    }
}

// 打印数组的辅助函数
void printArray(const std::vector<int>& arr) {
    for (int i = 0; i < arr.size(); i++) {
        std::cout << arr[i];
        if (i < arr.size() - 1) {
            std::cout << " ";
        }
    }
    std::cout << std::endl;
}

// 主函数 - 演示冒泡排序
int main() {
    // 测试用例
    std::vector<int> arr = {64, 34, 25, 12, 22, 11, 90};
    
    std::cout << "排序前的数组: ";
    printArray(arr);
    
    // 执行冒泡排序
    bubbleSort(arr);
    
    std::cout << "排序后的数组: ";
    printArray(arr);
    return 0;
}
