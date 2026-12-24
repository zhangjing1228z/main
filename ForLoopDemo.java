/**
 * Java for 循环示例
 */
public class ForLoopDemo {
    public static void main(String[] args) {

        // 1. 基本 for 循环：打印 1 到 5
        System.out.println("===== 基本 for 循环 =====");
        for (int i = 1; i <= 5; i++) {
            System.out.println("i = " + i);
        }

        // 2. 求和：计算 1 到 100 的累加和
        System.out.println("===== 累加求和 =====");
        int sum = 0;
        for (int i = 1; i <= 100; i++) {
            sum += i;
        }
        System.out.println("1 + 2 + ... + 100 = " + sum);

        // 3. 倒序 for 循环：从 10 递减到 1
        System.out.println("===== 倒序循环 =====");
        for (int i = 10; i >= 1; i--) {
            System.out.print(i + " ");
        }
        System.out.println();

        // 4. 增强 for 循环（for-each）：遍历数组
        System.out.println("===== for-each 遍历数组 =====");
        String[] fruits = {"apple", "banana", "orange"};
        for (String fruit : fruits) {
            System.out.println(fruit);
        }

        // 5. 嵌套 for 循环：打印九九乘法表
        System.out.println("===== 九九乘法表 =====");
        for (int i = 1; i <= 9; i++) {
            for (int j = 1; j <= i; j++) {
                System.out.print(j + "x" + i + "=" + (i * j) + "\t");
            }
            System.out.println();
        }

        // 6. 步长为 2 的循环：打印 0~10 之间的偶数
        System.out.println("===== 打印偶数 =====");
        for (int i = 0; i <= 10; i += 2) {
            System.out.print(i + " ");
        }
        System.out.println();

        // 7. 冒泡排序：用嵌套 for 循环对数组升序排序
        System.out.println("===== 冒泡排序 =====");
        int[] arr = {64, 34, 25, 12, 22, 11, 90};
        System.out.println("排序前: " + java.util.Arrays.toString(arr));
        bubbleSort(arr);
        System.out.println("排序后: " + java.util.Arrays.toString(arr));
    }

    /**
     * 冒泡排序（升序）
     * 外层 for：控制轮数，共需 arr.length - 1 轮
     * 内层 for：每轮相邻元素两两比较，把当前最大值"冒泡"到末尾
     * swapped 优化：若某一轮没有发生交换，说明已经有序，提前结束
     */
    public static void bubbleSort(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n - 1; i++) {
            boolean swapped = false;
            // 每轮结束后，末尾 i 个元素已就位，无需再比较
            for (int j = 0; j < n - 1 - i; j++) {
                if (arr[j] > arr[j + 1]) {
                    // 交换相邻元素
                    int temp = arr[j];
                    arr[j] = arr[j + 1];
                    arr[j + 1] = temp;
                    swapped = true;
                }
            }
            // 本轮无交换，数组已有序，提前退出
            if (!swapped) {
                break;
            }
        }
    }
}
