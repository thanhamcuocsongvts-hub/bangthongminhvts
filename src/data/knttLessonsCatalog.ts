export interface KnttChapterGroup {
  chapter: string;
  lessons: string[];
}

export type KnttCurriculumMap = Record<string, Record<string, KnttChapterGroup[]>>;

export const KNTT_CURRICULUM_2018: KnttCurriculumMap = {
  'Toán học': {
    'Lớp 12': [
      {
        chapter: 'Chương I. Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
        lessons: [
          'Bài 1: Tính đơn điệu và cực trị của hàm số',
          'Bài 2: Giá trị lớn nhất và giá trị nhỏ nhất của hàm số',
          'Bài 3: Đường tiệm cận của đồ thị hàm số',
          'Bài 4: Khảo sát sự biến thiên và vẽ đồ thị của hàm số',
          'Bài 5: Ứng dụng đạo hàm để giải quyết một số vấn đề liên quan đến thực tiễn',
        ],
      },
      {
        chapter: 'Chương II. Vectơ và hệ trục tọa độ trong không gian',
        lessons: [
          'Bài 6: Vectơ trong không gian',
          'Bài 7: Hệ trục tọa độ trong không gian',
          'Bài 8: Biểu thức tọa độ của các phép toán vectơ',
        ],
      },
      {
        chapter: 'Chương III. Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
        lessons: [
          'Bài 9: Khoảng biến thiên và khoảng tứ phân vị',
          'Bài 10: Phương sai và độ lệch chuẩn',
        ],
      },
      {
        chapter: 'Chương IV. Nguyên hàm và tích phân',
        lessons: [
          'Bài 11: Nguyên hàm',
          'Bài 12: Tích phân',
          'Bài 13: Ứng dụng hình học của tích phân',
        ],
      },
      {
        chapter: 'Chương V. Phương pháp tọa độ trong không gian',
        lessons: [
          'Bài 14: Phương trình mặt phẳng',
          'Bài 15: Phương trình đường thẳng trong không gian',
          'Bài 16: Công thức tính góc trong không gian',
          'Bài 17: Phương trình mặt cầu',
        ],
      },
      {
        chapter: 'Chương VI. Xác suất có điều kiện',
        lessons: [
          'Bài 18: Xác suất có điều kiện',
          'Bài 19: Công thức xác suất toàn phần và công thức Bayes',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Chương I. Hàm số lượng giác và phương trình lượng giác',
        lessons: [
          'Bài 1: Giá trị lượng giác của góc lượng giác',
          'Bài 2: Công thức lượng giác',
          'Bài 3: Hàm số lượng giác',
          'Bài 4: Phương trình lượng giác cơ bản',
        ],
      },
      {
        chapter: 'Chương II. Dãy số. Cấp số cộng và cấp số nhân',
        lessons: [
          'Bài 5: Dãy số',
          'Bài 6: Cấp số cộng',
          'Bài 7: Cấp số nhân',
        ],
      },
      {
        chapter: 'Chương III. Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm',
        lessons: [
          'Bài 8: Mẫu số liệu ghép nhóm',
          'Bài 9: Các số đặc trưng đo xu thế trung tâm',
        ],
      },
      {
        chapter: 'Chương IV. Quan hệ song song trong không gian',
        lessons: [
          'Bài 10: Đường thẳng và mặt phẳng trong không gian',
          'Bài 11: Hai đường thẳng song song',
          'Bài 12: Đường thẳng và mặt phẳng song song',
          'Bài 13: Hai mặt phẳng song song',
          'Bài 14: Phép chiếu song song',
        ],
      },
      {
        chapter: 'Chương V. Giới hạn. Hàm số liên tục',
        lessons: [
          'Bài 15: Giới hạn của dãy số',
          'Bài 16: Giới hạn của hàm số',
          'Bài 17: Hàm số liên tục',
        ],
      },
      {
        chapter: 'Chương VI. Hàm số mũ và hàm số lôgarit',
        lessons: [
          'Bài 18: Lũy thừa với số mũ thực',
          'Bài 19: Lôgarit',
          'Bài 20: Hàm số mũ và hàm số lôgarit',
          'Bài 21: Phương trình, bất phương trình mũ và lôgarit',
        ],
      },
      {
        chapter: 'Chương VII. Quan hệ vuông góc trong không gian',
        lessons: [
          'Bài 22: Hai đường thẳng vuông góc',
          'Bài 23: Đường thẳng vuông góc với mặt phẳng',
          'Bài 24: Phép chiếu vuông góc. Góc giữa đường thẳng và mặt phẳng',
          'Bài 25: Hai mặt phẳng vuông góc',
          'Bài 26: Khoảng cách',
          'Bài 27: Thể tích',
        ],
      },
      {
        chapter: 'Chương VIII. Các quy tắc tính xác suất',
        lessons: [
          'Bài 28: Biến cố hợp, biến cố giao, biến cố độc lập',
          'Bài 29: Công thức cộng xác suất',
          'Bài 30: Công thức nhân xác suất cho hai biến cố độc lập',
        ],
      },
      {
        chapter: 'Chương IX. Đạo hàm',
        lessons: [
          'Bài 31: Định nghĩa và ý nghĩa của đạo hàm',
          'Bài 32: Các quy tắc tính đạo hàm',
          'Bài 33: Đạo hàm cấp hai',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Chương I. Mệnh đề và tập hợp',
        lessons: [
          'Bài 1: Mệnh đề',
          'Bài 2: Tập hợp và các phép toán trên tập hợp',
        ],
      },
      {
        chapter: 'Chương II. Bất phương trình và hệ bất phương trình bậc nhất hai ẩn',
        lessons: [
          'Bài 3: Bất phương trình bậc nhất hai ẩn',
          'Bài 4: Hệ bất phương trình bậc nhất hai ẩn',
        ],
      },
      {
        chapter: 'Chương III. Hệ thức lượng trong tam giác',
        lessons: [
          'Bài 5: Giá trị lượng giác của một góc từ 0° đến 180°',
          'Bài 6: Hệ thức lượng trong tam giác',
        ],
      },
      {
        chapter: 'Chương IV. Vectơ',
        lessons: [
          'Bài 7: Các khái niệm mở đầu',
          'Bài 8: Tổng và hiệu của hai vectơ',
          'Bài 9: Tích của một vectơ với một số',
          'Bài 10: Vectơ trong mặt phẳng tọa độ',
          'Bài 11: Tích vô hướng của hai vectơ',
        ],
      },
      {
        chapter: 'Chương V. Các số đặc trưng của mẫu số liệu không ghép nhóm',
        lessons: [
          'Bài 12: Số gần đúng và sai số',
          'Bài 13: Các số đặc trưng đo xu thế trung tâm',
          'Bài 14: Các số đặc trưng đo độ phân tán',
        ],
      },
      {
        chapter: 'Chương VI. Hàm số, đồ thị và ứng dụng',
        lessons: [
          'Bài 15: Hàm số',
          'Bài 16: Hàm số bậc hai',
          'Bài 17: Dấu của tam thức bậc hai',
          'Bài 18: Phương trình quy về phương trình bậc hai',
        ],
      },
      {
        chapter: 'Chương VII. Phương pháp tọa độ trong mặt phẳng',
        lessons: [
          'Bài 19: Phương trình đường thẳng',
          'Bài 20: Vị trí tương đối giữa hai đường thẳng. Góc và khoảng cách',
          'Bài 21: Đường tròn trong mặt phẳng tọa độ',
          'Bài 22: Ba đường conic',
        ],
      },
      {
        chapter: 'Chương VIII. Đại số tổ hợp',
        lessons: [
          'Bài 23: Quy tắc đếm',
          'Bài 24: Hoán vị, chỉnh hợp và tổ hợp',
          'Bài 25: Nhị thức Newton',
        ],
      },
      {
        chapter: 'Chương IX. Tính xác suất theo định nghĩa cổ điển',
        lessons: [
          'Bài 26: Biến cố và định nghĩa cổ điển của xác suất',
          'Bài 27: Thực hành tính xác suất theo định nghĩa cổ điển',
        ],
      },
    ],
    'Lớp 9': [
      {
        chapter: 'Chương I. Phương trình và hệ hai phương trình bậc nhất hai ẩn',
        lessons: [
          'Bài 1: Khái niệm phương trình và hệ hai phương trình bậc nhất hai ẩn',
          'Bài 2: Giải hệ hai phương trình bậc nhất hai ẩn',
          'Bài 3: Giải bài toán bằng cách lập hệ phương trình',
        ],
      },
      {
        chapter: 'Chương II. Phương trình và bất phương trình bậc nhất một ẩn',
        lessons: [
          'Bài 4: Phương trình quy về phương trình bậc nhất một ẩn',
          'Bài 5: Bất đẳng thức và tính chất',
          'Bài 6: Bất phương trình bậc nhất một ẩn',
        ],
      },
      {
        chapter: 'Chương III. Căn bậc hai và căn bậc ba',
        lessons: [
          'Bài 7: Căn bậc hai và căn thức bậc hai',
          'Bài 8: Khai căn bậc hai với phép nhân và phép chia',
          'Bài 9: Biến đổi đơn giản và rút gọn biểu thức chứa căn thức bậc hai',
          'Bài 10: Căn bậc ba và căn thức bậc ba',
        ],
      },
      {
        chapter: 'Chương IV. Hệ thức lượng trong tam giác vuông',
        lessons: [
          'Bài 11: Tỉ số lượng giác của góc nhọn',
          'Bài 12: Một số hệ thức giữa cạnh, góc trong tam giác vuông và ứng dụng',
        ],
      },
      {
        chapter: 'Chương V. Đường tròn',
        lessons: [
          'Bài 13: Mở đầu về đường tròn',
          'Bài 14: Cung và dây của một đường tròn',
          'Bài 15: Độ dài của cung tròn. Diện tích hình quạt tròn và hình vành khuyên',
          'Bài 16: Vị trí tương đối của đường thẳng và đường tròn',
          'Bài 17: Vị trí tương đối của hai đường tròn',
        ],
      },
      {
        chapter: 'Chương VI. Hàm số y = ax² (a ≠ 0). Phương trình bậc hai một ẩn',
        lessons: [
          'Bài 18: Hàm số y = ax² (a ≠ 0)',
          'Bài 19: Phương trình bậc hai một ẩn',
          'Bài 20: Định lí Viète và ứng dụng',
          'Bài 21: Giải bài toán bằng cách lập phương trình',
        ],
      },
      {
        chapter: 'Chương VII & VIII. Tần số, Tần số tương đối & Xác suất của biến cố',
        lessons: [
          'Bài 22: Bảng tần số và biểu đồ tần số',
          'Bài 23: Bảng tần số tương đối và biểu đồ tần số tương đối',
          'Bài 24: Bảng tần số, tần số tương đối ghép nhóm và biểu đồ',
          'Bài 25: Phép thử ngẫu nhiên và không gian mẫu',
          'Bài 26: Xác suất của biến cố liên quan tới phép thử',
        ],
      },
      {
        chapter: 'Chương IX & X. Đường tròn ngoại tiếp, nội tiếp & Một số hình khối trong thực tiễn',
        lessons: [
          'Bài 27: Góc nội tiếp',
          'Bài 28: Đường tròn ngoại tiếp và đường tròn nội tiếp của một tam giác',
          'Bài 29: Tứ giác nội tiếp',
          'Bài 30: Đa giác đều',
          'Bài 31: Hình trụ và hình nón',
          'Bài 32: Hình cầu',
        ],
      },
    ],
    'Lớp 8': [
      {
        chapter: 'Chương I. Đa thức',
        lessons: [
          'Bài 1: Đơn thức',
          'Bài 2: Đa thức',
          'Bài 3: Phép cộng và phép trừ đa thức',
          'Bài 4: Phép nhân đa thức',
          'Bài 5: Phép chia đa thức cho đơn thức',
        ],
      },
      {
        chapter: 'Chương II. Hằng đẳng thức đáng nhớ và ứng dụng',
        lessons: [
          'Bài 6: Hiệu hai bình phương. Bình phương của một tổng hay một hiệu',
          'Bài 7: Lập phương của một tổng hay một hiệu',
          'Bài 8: Tổng và hiệu hai lập phương',
          'Bài 9: Phân tích đa thức thành nhân tử',
        ],
      },
      {
        chapter: 'Chương III & IV. Tứ giác & Định lí Thalès',
        lessons: [
          'Bài 10: Tứ giác',
          'Bài 11: Hình thang cân',
          'Bài 12: Hình bình hành',
          'Bài 13: Hình chữ nhật',
          'Bài 14: Hình thoi và hình vuông',
          'Bài 15: Định lí Thalès trong tam giác',
          'Bài 16: Đường trung bình của tam giác',
          'Bài 17: Tính chất đường phân giác của tam giác',
        ],
      },
      {
        chapter: 'Chương V & VI. Dữ liệu và biểu đồ & Phân thức đại số',
        lessons: [
          'Bài 18: Thu thập và phân loại dữ liệu',
          'Bài 19: Biểu diễn dữ liệu bằng bảng, biểu đồ',
          'Bài 20: Phân tích số liệu thống kê dựa vào biểu đồ',
          'Bài 21: Phân thức đại số',
          'Bài 22: Tính chất cơ bản của phân thức đại số',
          'Bài 23: Phép cộng và phép trừ phân thức đại số',
          'Bài 24: Phép nhân và phép chia phân thức đại số',
        ],
      },
      {
        chapter: 'Chương VII & VIII. Phương trình bậc nhất, Hàm số bậc nhất & Xác suất',
        lessons: [
          'Bài 25: Phương trình bậc nhất một ẩn',
          'Bài 26: Giải bài toán bằng cách lập phương trình',
          'Bài 27: Khái niệm hàm số và đồ thị của hàm số',
          'Bài 28: Hàm số bậc nhất và đồ thị của hàm số bậc nhất',
          'Bài 29: Hệ số góc của đường thẳng',
          'Bài 30, 31 & 32: Kết quả có thể, cách tính xác suất bằng tỉ số và xác suất thực nghiệm',
        ],
      },
      {
        chapter: 'Chương IX & X. Tam giác đồng dạng & Một số hình khối trong thực tiễn',
        lessons: [
          'Bài 33: Hai tam giác đồng dạng',
          'Bài 34: Ba trường hợp đồng dạng của hai tam giác',
          'Bài 35: Định lí Pythagore và ứng dụng',
          'Bài 36: Các trường hợp đồng dạng của hai tam giác vuông',
          'Bài 37: Hình đồng dạng',
          'Bài 38: Hình chóp tam giác đều',
          'Bài 39: Hình chóp tứ giác đều',
        ],
      },
    ],
    'Lớp 7': [
      {
        chapter: 'Chương I & II. Số hữu tỉ & Số thực',
        lessons: [
          'Bài 1: Tập hợp các số hữu tỉ',
          'Bài 2: Cộng, trừ, nhân, chia số hữu tỉ',
          'Bài 3: Lũy thừa với số mũ tự nhiên của một số hữu tỉ',
          'Bài 4: Thứ tự thực hiện các phép tính. Quy tắc chuyển vế',
          'Bài 5: Làm quen với số thập phân vô hạn tuần hoàn',
          'Bài 6: Số vô tỉ. Căn bậc hai số học',
          'Bài 7: Tập hợp các số thực',
        ],
      },
      {
        chapter: 'Chương III & IV. Góc, Đường thẳng song song & Tam giác bằng nhau',
        lessons: [
          'Bài 8: Góc ở vị trí đặc biệt. Tia phân giác của một góc',
          'Bài 9: Hai đường thẳng song song và dấu hiệu nhận biết',
          'Bài 10: Tiên đề Euclid. Tính chất của hai đường thẳng song song',
          'Bài 11: Định lí và chứng minh định lí',
          'Bài 12: Tổng các góc trong một tam giác',
          'Bài 13: Hai tam giác bằng nhau. Trường hợp bằng nhau thứ nhất của tam giác',
          'Bài 14: Trường hợp bằng nhau thứ hai và thứ ba của tam giác',
          'Bài 15: Các trường hợp bằng nhau của tam giác vuông',
          'Bài 16: Tam giác cân. Đường trung trực của đoạn thẳng',
        ],
      },
      {
        chapter: 'Chương V, VI & VII. Dữ liệu thống kê, Tỉ lệ thức & Biểu thức đại số',
        lessons: [
          'Bài 17, 18 & 19: Thu thập dữ liệu; Biểu đồ hình quạt tròn và biểu đồ đoạn thẳng',
          'Bài 20: Tỉ lệ thức',
          'Bài 21: Tính chất của dãy tỉ số bằng nhau',
          'Bài 22: Đại lượng tỉ lệ thuận',
          'Bài 23: Đại lượng tỉ lệ nghịch',
          'Bài 24: Biểu thức đại số',
          'Bài 25: Đa thức một biến',
          'Bài 26: Phép cộng và phép trừ đa thức một biến',
          'Bài 27: Phép nhân đa thức một biến',
          'Bài 28: Phép chia đa thức một biến',
        ],
      },
      {
        chapter: 'Chương VIII, IX & X. Xác suất, Quan hệ trong tam giác & Hình khối',
        lessons: [
          'Bài 29 & 30: Làm quen với biến cố và xác suất của biến cố',
          'Bài 31: Quan hệ giữa góc và cạnh đối diện trong một tam giác',
          'Bài 32: Quan hệ giữa đường vuông góc và đường xiên',
          'Bài 33: Quan hệ giữa ba cạnh của một tam giác',
          'Bài 34 & 35: Sự đồng quy của ba đường trung tuyến, phân giác, trung trực, đường cao',
          'Bài 36 & 37: Hình hộp chữ nhật, hình lập phương & Hình lăng trụ đứng tam giác, tứ giác',
        ],
      },
    ],
    'Lớp 6': [
      {
        chapter: 'Chương I & II. Tập hợp số tự nhiên & Tính chia hết',
        lessons: [
          'Bài 1 & 2: Tập hợp & Cách ghi số tự nhiên',
          'Bài 3, 4 & 5: Thứ tự, Phép cộng, trừ, nhân, chia trong tập hợp số tự nhiên',
          'Bài 6 & 7: Lũy thừa với số mũ tự nhiên & Thứ tự thực hiện các phép tính',
          'Bài 8 & 9: Quan hệ chia hết, tính chất và dấu hiệu chia hết',
          'Bài 10: Số nguyên tố',
          'Bài 11: Ước chung. Ước chung lớn nhất',
          'Bài 12: Bội chung. Bội chung nhỏ nhất',
        ],
      },
      {
        chapter: 'Chương III & IV. Số nguyên & Hình phẳng trong thực tiễn',
        lessons: [
          'Bài 13: Tập hợp các số nguyên',
          'Bài 14: Phép cộng và phép trừ số nguyên',
          'Bài 15: Quy tắc dấu ngoặc',
          'Bài 16: Phép nhân số nguyên',
          'Bài 17: Phép chia hết. Ước và bội của một số nguyên',
          'Bài 18: Hình tam giác đều. Hình vuông. Hình lục giác đều',
          'Bài 19: Hình chữ nhật. Hình thoi. Hình bình hành. Hình thang cân',
          'Bài 20: Chu vi và diện tích của một số tứ giác đã học',
        ],
      },
      {
        chapter: 'Chương V, VI & VII. Tính đối xứng, Phân số & Số thập phân',
        lessons: [
          'Bài 21 & 22: Hình có trục đối xứng & Hình có tâm đối xứng',
          'Bài 23 & 24: Mở rộng phân số, phân số bằng nhau & So sánh phân số. Hỗn số dương',
          'Bài 25: Phép cộng và phép trừ phân số',
          'Bài 26: Phép nhân và phép chia phân số',
          'Bài 27: Hai bài toán về phân số',
          'Bài 28, 29 & 30: Số thập phân, Tính toán và Làm tròn số thập phân',
          'Bài 31: Một số bài toán về tỉ số và tỉ số phần trăm',
        ],
      },
      {
        chapter: 'Chương VIII & IX. Hình học cơ bản & Dữ liệu xác suất thực nghiệm',
        lessons: [
          'Bài 32, 33 & 34: Điểm, đường thẳng, hai đường thẳng cắt nhau/song song & Đoạn thẳng',
          'Bài 35: Trung điểm của đoạn thẳng',
          'Bài 36 & 37: Góc & Số đo góc',
          'Bài 38, 39 & 40: Dữ liệu, Bảng thống kê và Biểu đồ tranh/cột',
          'Bài 42 & 43: Kết quả có thể, sự kiện và xác suất thực nghiệm',
        ],
      },
    ],
  },

  'Vật lý': {
    'Lớp 12': [
      {
        chapter: 'Chương I. Vật lí nhiệt',
        lessons: [
          'Bài 1: Cấu trúc của chất. Sự chuyển thể',
          'Bài 2: Nội năng. Định luật I của nhiệt động lực học',
          'Bài 3: Nhiệt độ. Thang nhiệt độ - Nhiệt kế',
          'Bài 4: Nhiệt dung riêng',
          'Bài 5: Nhiệt nóng chảy riêng',
          'Bài 6: Nhiệt hóa hơi riêng',
          'Bài 7: Bài tập về vật lí nhiệt',
        ],
      },
      {
        chapter: 'Chương II. Khí lí tưởng',
        lessons: [
          'Bài 8: Mô hình động học phân tử chất khí',
          'Bài 9: Định luật Boyle',
          'Bài 10: Định luật Charles',
          'Bài 11: Phương trình trạng thái của khí lí tưởng',
          'Bài 12: Áp suất khí theo mô hình động học phân tử. Quan hệ giữa động năng phân tử và nhiệt độ',
          'Bài 13: Bài tập về khí lí tưởng',
        ],
      },
      {
        chapter: 'Chương III. Từ trường',
        lessons: [
          'Bài 14: Từ trường',
          'Bài 15: Lực từ tác dụng lên dây dẫn mang dòng điện. Cảm ứng từ',
          'Bài 16: Từ thông. Hiện tượng cảm ứng điện từ',
          'Bài 17: Máy phát điện xoay chiều',
          'Bài 18: Ứng dụng hiện tượng cảm ứng điện từ',
          'Bài 19: Điện từ trường. Mô hình sóng điện từ',
          'Bài 20: Bài tập về từ trường',
        ],
      },
      {
        chapter: 'Chương IV. Vật lí hạt nhân',
        lessons: [
          'Bài 21: Cấu trúc hạt nhân',
          'Bài 22: Phản ứng hạt nhân và năng lượng liên kết',
          'Bài 23: Hiện tượng phóng xạ',
          'Bài 24: Công nghiệp hạt nhân',
          'Bài 25: Bài tập về vật lí hạt nhân',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Chương I. Dao động',
        lessons: [
          'Bài 1: Dao động điều hòa',
          'Bài 2: Mô tả dao động điều hòa',
          'Bài 3: Vận tốc, gia tốc trong dao động điều hòa',
          'Bài 4: Bài tập về dao động điều hòa',
          'Bài 5: Động năng. Thế năng. Sự chuyển hóa năng lượng trong dao động điều hòa',
          'Bài 6: Dao động tắt dần. Dao động cưỡng bức. Hiện tượng cộng hưởng',
          'Bài 7: Bài tập về sự chuyển hóa năng lượng trong dao động điều hòa',
        ],
      },
      {
        chapter: 'Chương II. Sóng',
        lessons: [
          'Bài 8: Mô tả sóng',
          'Bài 9: Sóng ngang. Sóng dọc. Sự truyền năng lượng của sóng cơ',
          'Bài 10: Thực hành: Đo tần số của sóng âm',
          'Bài 11: Sóng điện từ',
          'Bài 12: Giao thoa sóng',
          'Bài 13: Sóng dừng',
          'Bài 14: Thực hành: Đo tốc độ truyền âm',
          'Bài 15: Bài tập về sóng',
        ],
      },
      {
        chapter: 'Chương III. Điện trường',
        lessons: [
          'Bài 16: Lực tương tác giữa hai điện tích',
          'Bài 17: Khái niệm điện trường',
          'Bài 18: Điện trường đều',
          'Bài 19: Thế năng điện',
          'Bài 20: Điện thế',
          'Bài 21: Tụ điện',
        ],
      },
      {
        chapter: 'Chương IV. Dòng điện. Mạch điện',
        lessons: [
          'Bài 22: Cường độ dòng điện',
          'Bài 23: Điện trở. Định luật Ôm',
          'Bài 24: Nguồn điện',
          'Bài 25: Năng lượng và công suất điện',
          'Bài 26: Thực hành: Đo suất điện động và điện trở trong của pin điện hóa',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Chương I. Mở đầu',
        lessons: [
          'Bài 1: Làm quen với Vật lí',
          'Bài 2: Các quy tắc an toàn trong phòng thực hành Vật lí',
          'Bài 3: Thực hành tính sai số trong phép đo. Ghi kết quả đo',
        ],
      },
      {
        chapter: 'Chương II. Động học',
        lessons: [
          'Bài 4: Độ dịch chuyển và quãng đường đi được',
          'Bài 5: Tốc độ và vận tốc',
          'Bài 6: Thực hành: Đo tốc độ của vật chuyển động',
          'Bài 7: Đồ thị độ dịch chuyển - thời gian',
          'Bài 8: Chuyển động biến đổi. Gia tốc',
          'Bài 9: Chuyển động thẳng biến đổi đều',
          'Bài 10: Sự rơi tự do',
          'Bài 11: Thực hành: Đo gia tốc rơi tự do',
          'Bài 12: Chuyển động ném',
        ],
      },
      {
        chapter: 'Chương III. Động lực học',
        lessons: [
          'Bài 13: Tổng hợp và phân tích lực. Cân bằng lực',
          'Bài 14: Định luật 1 Newton',
          'Bài 15: Định luật 2 Newton',
          'Bài 16: Định luật 3 Newton',
          'Bài 17: Trọng lực và lực căng',
          'Bài 18: Lực ma sát',
          'Bài 19: Lực cản và lực nâng',
          'Bài 20: Một số ví dụ về cách giải các bài toán thuộc phần động lực học',
          'Bài 21: Moment lực. Cân bằng của vật rắn',
          'Bài 22: Thực hành: Tổng hợp lực',
        ],
      },
      {
        chapter: 'Chương IV. Năng lượng, Công, Công suất',
        lessons: [
          'Bài 23: Năng lượng. Công cơ học',
          'Bài 24: Công suất',
          'Bài 25: Động năng, thế năng',
          'Bài 26: Cơ năng và định luật bảo toàn cơ năng',
          'Bài 27: Hiệu suất',
        ],
      },
      {
        chapter: 'Chương V. Động lượng',
        lessons: [
          'Bài 28: Động lượng',
          'Bài 29: Định luật bảo toàn động lượng',
          'Bài 30: Thực hành: Xác định động lượng của vật trước và sau va chạm',
        ],
      },
      {
        chapter: 'Chương VI & VII. Chuyển động tròn đều & Biến dạng của vật rắn, Áp suất chất lỏng',
        lessons: [
          'Bài 31: Động học của chuyển động tròn đều',
          'Bài 32: Lực hướng tâm và gia tốc hướng tâm',
          'Bài 33: Biến dạng của vật rắn',
          'Bài 34: Khối lượng riêng. Áp suất chất lỏng',
        ],
      },
    ],
  },

  'Hóa học': {
    'Lớp 12': [
      {
        chapter: 'Chương 1. Ester – Lipid',
        lessons: [
          'Bài 1: Ester – Lipid',
          'Bài 2: Xà phòng và chất giặt rửa',
          'Bài 3: Ôn tập chương 1',
        ],
      },
      {
        chapter: 'Chương 2. Carbohydrate',
        lessons: [
          'Bài 4: Giới thiệu về carbohydrate. Glucose và fructose',
          'Bài 5: Saccharose và maltose',
          'Bài 6: Tinh bột và cellulose',
          'Bài 7: Ôn tập chương 2',
        ],
      },
      {
        chapter: 'Chương 3. Hợp chất chứa nitrogen',
        lessons: [
          'Bài 8: Amine',
          'Bài 9: Amino acid và peptide',
          'Bài 10: Protein và enzyme',
          'Bài 11: Ôn tập chương 3',
        ],
      },
      {
        chapter: 'Chương 4. Polymer',
        lessons: [
          'Bài 12: Đại cương về polymer',
          'Bài 13: Vật liệu polymer',
          'Bài 14: Ôn tập chương 4',
        ],
      },
      {
        chapter: 'Chương 5. Pin điện và điện phân',
        lessons: [
          'Bài 15: Thế điện cực và nguồn điện hóa học',
          'Bài 16: Điện phân',
          'Bài 17: Ôn tập chương 5',
        ],
      },
      {
        chapter: 'Chương 6. Đại cương về kim loại',
        lessons: [
          'Bài 18: Cấu tạo và liên kết trong tinh thể kim loại',
          'Bài 19: Tính chất vật lí và tính chất hóa học của kim loại',
          'Bài 20: Kim loại trong tự nhiên và phương pháp tách kim loại',
          'Bài 21: Hợp kim',
          'Bài 22: Sự ăn mòn kim loại',
          'Bài 23: Ôn tập chương 6',
        ],
      },
      {
        chapter: 'Chương 7. Nguyên tố nhóm IA và nhóm IIA',
        lessons: [
          'Bài 24: Nguyên tố nhóm IA',
          'Bài 25: Nguyên tố nhóm IIA',
          'Bài 26: Ôn tập chương 7',
        ],
      },
      {
        chapter: 'Chương 8. Sơ lược về dãy kim loại chuyển tiếp thứ nhất và phức chất',
        lessons: [
          'Bài 27: Đại cương về kim loại chuyển tiếp dãy thứ nhất',
          'Bài 28: Sơ lược về phức chất',
          'Bài 29: Một số tính chất và ứng dụng của phức chất',
          'Bài 30: Ôn tập chương 8',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Chương 1. Cân bằng hóa học',
        lessons: [
          'Bài 1: Khái niệm về cân bằng hóa học',
          'Bài 2: Cân bằng trong dung dịch nước',
          'Bài 3: Ôn tập chương 1',
        ],
      },
      {
        chapter: 'Chương 2. Nitrogen – Sulfur',
        lessons: [
          'Bài 4: Nitrogen',
          'Bài 5: Ammonia. Muối ammonium',
          'Bài 6: Một số hợp chất của nitrogen với oxygen',
          'Bài 7: Sulfur và sulfur dioxide',
          'Bài 8: Sulfuric acid và muối sulfate',
          'Bài 9: Ôn tập chương 2',
        ],
      },
      {
        chapter: 'Chương 3. Đại cương về hóa học hữu cơ',
        lessons: [
          'Bài 10: Hợp chất hữu cơ và hóa học hữu cơ',
          'Bài 11: Phương pháp tách biệt và tinh chế hợp chất hữu cơ',
          'Bài 12: Công thức phân tử hợp chất hữu cơ',
          'Bài 13: Cấu tạo hóa học hợp chất hữu cơ',
          'Bài 14: Ôn tập chương 3',
        ],
      },
      {
        chapter: 'Chương 4. Hydrocarbon',
        lessons: [
          'Bài 15: Alkane',
          'Bài 16: Hydrocarbon không no',
          'Bài 17: Arene (Hydrocarbon thơm)',
          'Bài 18: Ôn tập chương 4',
        ],
      },
      {
        chapter: 'Chương 5. Dẫn xuất halogen – Alcohol – Phenol',
        lessons: [
          'Bài 19: Dẫn xuất halogen',
          'Bài 20: Alcohol',
          'Bài 21: Phenol',
          'Bài 22: Ôn tập chương 5',
        ],
      },
      {
        chapter: 'Chương 6. Hợp chất carbonyl – Carboxylic acid',
        lessons: [
          'Bài 23: Hợp chất carbonyl',
          'Bài 24: Carboxylic acid',
          'Bài 25: Ôn tập chương 6',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Chương 1. Cấu tạo nguyên tử',
        lessons: [
          'Bài 1: Nhập môn Hóa học',
          'Bài 2: Thành phần của nguyên tử',
          'Bài 3: Nguyên tố hóa học',
          'Bài 4: Cấu trúc lớp vỏ electron nguyên tử',
        ],
      },
      {
        chapter: 'Chương 2. Bảng tuần hoàn các nguyên tố hóa học và định luật tuần hoàn',
        lessons: [
          'Bài 5: Cấu tạo của bảng tuần hoàn các nguyên tố hóa học',
          'Bài 6: Xu hướng biến đổi một số tính chất của nguyên tử các nguyên tố trong một chu kì và một nhóm',
          'Bài 7: Xu hướng biến đổi thành phần và một số tính chất của hợp chất trong một chu kì',
          'Bài 8: Định luật tuần hoàn. Ý nghĩa của bảng tuần hoàn các nguyên tố hóa học',
        ],
      },
      {
        chapter: 'Chương 3. Liên kết hóa học',
        lessons: [
          'Bài 9: Quy tắc octet',
          'Bài 10: Liên kết ion',
          'Bài 11: Liên kết cộng hóa trị',
          'Bài 12: Liên kết hydrogen và tương tác van der Waals',
          'Bài 13: Ôn tập chương 3',
        ],
      },
      {
        chapter: 'Chương 4. Phản ứng oxi hóa – khử',
        lessons: [
          'Bài 15: Phản ứng oxi hóa – khử',
          'Bài 16: Ôn tập chương 4',
        ],
      },
      {
        chapter: 'Chương 5. Năng lượng hóa học',
        lessons: [
          'Bài 17: Biến thiên enthalpy trong các phản ứng hóa học',
          'Bài 18: Ôn tập chương 5',
        ],
      },
      {
        chapter: 'Chương 6. Tốc độ phản ứng hóa học',
        lessons: [
          'Bài 19: Tốc độ phản ứng',
          'Bài 20: Ôn tập chương 6',
        ],
      },
      {
        chapter: 'Chương 7. Nguyên tố nhóm VIIA – Halogen',
        lessons: [
          'Bài 21: Nhóm halogen',
          'Bài 22: Hydrogen halide. Muối halide',
          'Bài 23: Ôn tập chương 7',
        ],
      },
    ],
  },

  'Sinh học': {
    'Lớp 12': [
      {
        chapter: 'Chương 1. Di truyền phân tử',
        lessons: [
          'Bài 1: DNA và cơ chế tái bản DNA',
          'Bài 2: Gene, quá trình truyền đạt thông tin di truyền và hệ gene',
          'Bài 3: Điều hòa biểu hiện gene',
          'Bài 4: Đột biến gene',
          'Bài 5: Công nghệ gene',
          'Bài 6: Thực hành: Tách chiết DNA',
        ],
      },
      {
        chapter: 'Chương 2. Di truyền nhiễm sắc thể',
        lessons: [
          'Bài 7: Cấu trúc và chức năng của nhiễm sắc thể',
          'Bài 8: Học thuyết di truyền của Mendel',
          'Bài 9: Mở rộng học thuyết Mendel',
          'Bài 10: Di truyền giới tính và di truyền liên kết với giới tính',
          'Bài 11: Liên kết gene và hoán vị gene',
          'Bài 12: Đột biến nhiễm sắc thể',
          'Bài 13: Di truyền học người và di truyền y học',
        ],
      },
      {
        chapter: 'Chương 3. Mở rộng học thuyết di truyền (Quần thể & Chọn giống)',
        lessons: [
          'Bài 14: Di truyền học quần thể',
          'Bài 15: Di truyền học người (phần ứng dụng & tư vấn)',
          'Bài 16: Thành tựu chọn, tạo giống bằng lai hữu tính',
        ],
      },
      {
        chapter: 'Chương 4 & 5. Tiến hóa (Bằng chứng, Cơ chế & Phát sinh sự sống)',
        lessons: [
          'Bài 17: Thuyết tiến hóa cổ điển và hiện đại (Bằng chứng & Chọn lọc tự nhiên)',
          'Bài 18: Tiến hóa nhỏ và các nhân tố tiến hóa',
          'Bài 19: Loài và quá trình hình thành loài',
          'Bài 20: Tiến hóa lớn và phát sinh chủng loại',
          'Bài 21: Sự phát sinh và phát triển sự sống trên Trái Đất',
        ],
      },
      {
        chapter: 'Chương 6, 7 & 8. Sinh thái học và môi trường',
        lessons: [
          'Bài 22: Môi trường và các nhân tố sinh thái',
          'Bài 23: Sinh thái học quần thể',
          'Bài 24: Sinh thái học quần xã',
          'Bài 25: Hệ sinh thái',
          'Bài 26: Sinh quyển và các khu sinh học trên Trái Đất',
          'Bài 27: Sinh thái học phục hồi và bảo tồn đa dạng sinh học',
          'Bài 28: Phát triển bền vững',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Chương 1. Trao đổi chất và chuyển hóa năng lượng ở sinh vật',
        lessons: [
          'Bài 1: Khái quát về trao đổi chất và chuyển hóa năng lượng',
          'Bài 2: Trao đổi nước và khoáng ở thực vật',
          'Bài 3: Thực hành: Trao đổi nước và khoáng ở thực vật',
          'Bài 4: Quang hợp ở thực vật',
          'Bài 5: Thực hành: Quang hợp ở thực vật',
          'Bài 6: Hô hấp ở thực vật',
          'Bài 7: Thực hành: Một số thí nghiệm về hô hấp ở thực vật',
          'Bài 8: Dinh dưỡng và tiêu hóa ở động vật',
          'Bài 9: Hô hấp ở động vật',
          'Bài 10: Tuần hoàn ở động vật',
          'Bài 11: Thực hành: Một số thí nghiệm về tuần hoàn',
          'Bài 12: Miễn dịch ở người và động vật',
          'Bài 13: Bài tiết và cân bằng nội môi',
        ],
      },
      {
        chapter: 'Chương 2. Cảm ứng ở sinh vật',
        lessons: [
          'Bài 14: Khái quát về cảm ứng ở sinh vật',
          'Bài 15: Cảm ứng ở thực vật',
          'Bài 16: Thực hành: Cảm ứng ở thực vật',
          'Bài 17: Cảm ứng ở động vật',
          'Bài 18: Tập tính ở động vật',
        ],
      },
      {
        chapter: 'Chương 3. Sinh trưởng và phát triển ở sinh vật',
        lessons: [
          'Bài 19: Khái quát về sinh trưởng và phát triển ở sinh vật',
          'Bài 20: Sinh trưởng và phát triển ở thực vật',
          'Bài 21: Sinh trưởng và phát triển ở động vật',
          'Bài 22: Thực hành: Quan sát sự sinh trưởng và phát triển ở sinh vật',
        ],
      },
      {
        chapter: 'Chương 4 & 5. Sinh sản & Cơ thể là một thể thống nhất',
        lessons: [
          'Bài 23: Khái quát về sinh sản ở sinh vật',
          'Bài 24: Sinh sản ở thực vật',
          'Bài 25: Sinh sản ở động vật',
          'Bài 26: Thực hành: Nhân giống vô tính ở thực vật',
          'Bài 27: Cơ thể sinh vật là một hệ thống mở và tự điều chỉnh',
          'Bài 28: Thực hành: Mối quan hệ giữa các quá trình sinh lí trong cơ thể',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Phần 1. Giới thiệu chung về thế giới sống',
        lessons: [
          'Bài 1: Giới thiệu khái quát chương trình môn Sinh học',
          'Bài 2: Phương pháp nghiên cứu và học tập môn Sinh học',
          'Bài 3: Các cấp độ tổ chức của thế giới sống',
        ],
      },
      {
        chapter: 'Chương 1 & 2. Thành phần hóa học của tế bào & Cấu trúc tế bào',
        lessons: [
          'Bài 4: Các nguyên tố hóa học và nước',
          'Bài 5: Các phân tử sinh học',
          'Bài 6: Thực hành: Nhận biết một số phân tử sinh học',
          'Bài 7: Tế bào nhân sơ',
          'Bài 8: Tế bào nhân thực',
          'Bài 9: Thực hành: Quan sát tế bào',
        ],
      },
      {
        chapter: 'Chương 3. Trao đổi chất và chuyển hóa năng lượng ở tế bào',
        lessons: [
          'Bài 10: Trao đổi chất qua màng tế bào',
          'Bài 11: Thực hành: Thí nghiệm co và phản co nguyên sinh',
          'Bài 12: Truyền tin tế bào',
          'Bài 13: Chuyển hóa năng lượng và enzyme',
          'Bài 14: Phân giải và tổng hợp các chất trong tế bào',
        ],
      },
      {
        chapter: 'Chương 4. Chu kì tế bào, phân bào và công nghệ tế bào',
        lessons: [
          'Bài 15: Chu kì tế bào và nguyên phân',
          'Bài 16: Giảm phân',
          'Bài 17: Thực hành: Làm tiêu bản và quan sát quá trình nguyên phân, giảm phân',
          'Bài 18: Công nghệ tế bào',
        ],
      },
      {
        chapter: 'Chương 5 & 6. Sinh học vi sinh vật và virus',
        lessons: [
          'Bài 19: Khái quát về vi sinh vật',
          'Bài 20: Sinh trưởng và sinh sản ở vi sinh vật',
          'Bài 21: Trao đổi chất, sinh trưởng và ứng dụng vi sinh vật',
          'Bài 22: Virus và các ứng dụng',
          'Bài 23: Thực hành: Tìm hiểu một số sản phẩm lên men từ vi sinh vật',
        ],
      },
    ],
  },

  'Khoa học tự nhiên': {
    'Lớp 9': [
      {
        chapter: 'Chương I. Mở đầu & Năng lượng cơ học',
        lessons: [
          'Bài 1: Nhận biết một số dụng cụ, hóa chất. Thuyết trình một vấn đề khoa học',
          'Bài 2: Động năng. Thế năng',
          'Bài 3: Cơ năng',
          'Bài 4: Công và công suất',
        ],
      },
      {
        chapter: 'Chương II. Ánh sáng',
        lessons: [
          'Bài 5: Khúc xạ ánh sáng',
          'Bài 6: Phản xạ toàn phần',
          'Bài 7: Lăng kính',
          'Bài 8: Thấu kính',
          'Bài 9: Thực hành đo tiêu cự của thấu kính hội tụ',
          'Bài 10: Kính lúp. Bài tập thấu kính',
        ],
      },
      {
        chapter: 'Chương III & IV. Điện & Điện từ',
        lessons: [
          'Bài 11: Điện trở. Định luật Ohm',
          'Bài 12: Đoạn mạch nối tiếp, song song',
          'Bài 13: Năng lượng của dòng điện và công suất điện',
          'Bài 14: Cảm ứng điện từ. Nguyên tắc tạo ra dòng điện xoay chiều',
          'Bài 15: Tác dụng của dòng điện xoay chiều',
        ],
      },
      {
        chapter: 'Chương V. Năng lượng với cuộc sống',
        lessons: [
          'Bài 16: Vòng năng lượng trên Trái Đất. Năng lượng hóa thạch',
          'Bài 17: Một số dạng năng lượng tái tạo',
        ],
      },
      {
        chapter: 'Chương VI. Kim loại. Sự khác nhau cơ bản giữa phi kim và kim loại',
        lessons: [
          'Bài 18: Tính chất chung của kim loại',
          'Bài 19: Dãy hoạt động hóa học',
          'Bài 20: Tách kim loại và việc sử dụng hợp kim',
          'Bài 21: Sự khác nhau cơ bản giữa phi kim và kim loại',
        ],
      },
      {
        chapter: 'Chương VII & VIII. Hợp chất hữu cơ. Hydrocarbon & Dẫn xuất',
        lessons: [
          'Bài 22: Giới thiệu về hợp chất hữu cơ',
          'Bài 23: Alkane',
          'Bài 24: Alkene',
          'Bài 25: Nguồn nhiên liệu',
          'Bài 26: Ethylic alcohol',
          'Bài 27: Acetic acid',
        ],
      },
      {
        chapter: 'Chương IX & X. Lipid - Carbohydrate - Protein - Polymer & Vỏ Trái Đất',
        lessons: [
          'Bài 28: Lipid',
          'Bài 29: Carbohydrate. Glucose và saccharose',
          'Bài 30: Tinh bột và cellulose',
          'Bài 31: Protein',
          'Bài 32: Polymer',
          'Bài 33: Sơ lược về hóa học vỏ Trái Đất và khai thác tài nguyên từ vỏ Trái Đất',
          'Bài 34: Khai thác đá vôi. Công nghiệp silicate',
          'Bài 35: Khai thác nhiên liệu hóa thạch. Nguồn carbon. Chu trình carbon và sự ấm lên toàn cầu',
        ],
      },
      {
        chapter: 'Chương XI & XII. Di truyền & Tiến hóa',
        lessons: [
          'Bài 36: Khái quát về di truyền học',
          'Bài 37: Nucleic acid và ứng dụng',
          'Bài 38: Đột biến gene',
          'Bài 39: Quá trình tái bản, phiên mã và dịch mã',
          'Bài 40: Từ gene đến tính trạng',
          'Bài 41: Cấu trúc nhiễm sắc thể và đột biến nhiễm sắc thể',
          'Bài 42: Thực hành: Quan sát tiêu bản nhiễm sắc thể',
          'Bài 43: Di truyền học với con người',
          'Bài 44: Khái niệm tiến hóa và các hình thức chọn lọc',
          'Bài 45: Cơ chế tiến hóa',
          'Bài 46: Sự phát sinh và phát triển của sự sống trên Trái Đất',
        ],
      },
    ],
    'Lớp 8': [
      {
        chapter: 'Chương I. Phản ứng hóa học',
        lessons: [
          'Bài 1: Sử dụng một số hóa chất, thiết bị cơ bản trong phòng thí nghiệm',
          'Bài 2: Phản ứng hóa học',
          'Bài 3: Mol và tỉ khối chất khí',
          'Bài 4: Dung dịch và nồng độ',
          'Bài 5: Định luật bảo toàn khối lượng và phương trình hóa học',
          'Bài 6: Tính theo phương trình hóa học',
          'Bài 7: Tốc độ phản ứng và chất xúc tác',
        ],
      },
      {
        chapter: 'Chương II. Một số hợp chất thông dụng',
        lessons: [
          'Bài 8: Acid',
          'Bài 9: Base. Thang pH',
          'Bài 10: Oxide',
          'Bài 11: Muối',
          'Bài 12: Phân bón hóa học',
        ],
      },
      {
        chapter: 'Chương III & IV. Khối lượng riêng, Áp suất & Tác dụng làm quay của lực',
        lessons: [
          'Bài 13: Khối lượng riêng',
          'Bài 14: Thực hành xác định khối lượng riêng',
          'Bài 15: Áp suất trên một bề mặt',
          'Bài 16: Áp suất chất lỏng. Áp suất khí quyển',
          'Bài 17: Lực đẩy Archimedes',
          'Bài 18: Tác dụng làm quay của lực. Moment lực',
          'Bài 19: Đòn bẩy và ứng dụng',
        ],
      },
      {
        chapter: 'Chương V & VI. Điện & Nhiệt',
        lessons: [
          'Bài 20: Hiện tượng nhiễm điện do cọ xát',
          'Bài 21: Dòng điện, nguồn điện',
          'Bài 22: Mạch điện đơn giản',
          'Bài 23: Tác dụng của dòng điện',
          'Bài 24: Cường độ dòng điện và hiệu điện thế',
          'Bài 25: Thực hành đo cường độ dòng điện và hiệu điện thế',
          'Bài 26: Năng lượng nhiệt và nội năng',
          'Bài 27: Thực hành đo năng lượng nhiệt bằng joulemeter',
          'Bài 28: Sự truyền nhiệt',
          'Bài 29: Sự nở vì nhiệt',
        ],
      },
      {
        chapter: 'Chương VII. Sinh học cơ thể người',
        lessons: [
          'Bài 30: Khái quát về cơ thể người',
          'Bài 31: Hệ vận động ở người',
          'Bài 32: Dinh dưỡng và tiêu hóa ở người',
          'Bài 33: Máu và hệ tuần hoàn của cơ thể người',
          'Bài 34: Hệ hô hấp ở người',
          'Bài 35: Hệ bài tiết ở người',
          'Bài 36: Điều hòa môi trường trong của cơ thể người',
          'Bài 37: Hệ thần kinh và các giác quan ở người',
          'Bài 38: Hệ nội tiết ở người',
          'Bài 39: Da và điều hòa thân nhiệt ở người',
          'Bài 40: Sinh sản ở người',
        ],
      },
      {
        chapter: 'Chương VIII. Sinh vật và môi trường',
        lessons: [
          'Bài 41: Môi trường và các nhân tố sinh thái',
          'Bài 42: Quần thể sinh vật',
          'Bài 43: Quần xã sinh vật',
          'Bài 44: Hệ sinh thái',
          'Bài 45: Sinh quyển',
          'Bài 46: Cân bằng tự nhiên',
          'Bài 47: Bảo vệ môi trường',
        ],
      },
    ],
    'Lớp 7': [
      {
        chapter: 'Chương I, II & III. Mở đầu, Nguyên tử & Phân tử, Liên kết hóa học',
        lessons: [
          'Bài 1: Phương pháp và kĩ năng học tập môn Khoa học tự nhiên',
          'Bài 2: Nguyên tử',
          'Bài 3: Nguyên tố hóa học',
          'Bài 4: Sơ lược về bảng tuần hoàn các nguyên tố hóa học',
          'Bài 5: Phân tử - Đơn chất - Hợp chất',
          'Bài 6: Giới thiệu về liên kết hóa học',
          'Bài 7: Hóa trị và công thức hóa học',
        ],
      },
      {
        chapter: 'Chương IV, V & VI. Tốc độ, Âm thanh & Ánh sáng',
        lessons: [
          'Bài 8: Tốc độ chuyển động',
          'Bài 9: Đo tốc độ',
          'Bài 10: Đồ thị quãng đường - thời gian',
          'Bài 11: Thảo luận về ảnh hưởng của tốc độ trong an toàn giao thông',
          'Bài 12: Sóng âm',
          'Bài 13: Độ to và độ cao của âm',
          'Bài 14: Phản xạ âm, chống ô nhiễm tiếng ồn',
          'Bài 15: Năng lượng ánh sáng. Tia sáng, vùng tối',
          'Bài 16: Sự phản xạ ánh sáng',
          'Bài 17: Ảnh của vật qua gương phẳng',
        ],
      },
      {
        chapter: 'Chương VII. Từ',
        lessons: [
          'Bài 18: Nam châm',
          'Bài 19: Từ trường',
          'Bài 20: Chế tạo nam châm điện đơn giản',
        ],
      },
      {
        chapter: 'Chương VIII, IX & X. Trao đổi chất, Cảm ứng, Sinh trưởng & Sinh sản ở sinh vật',
        lessons: [
          'Bài 21: Khái quát về trao đổi chất và chuyển hóa năng lượng',
          'Bài 22: Quang hợp ở thực vật',
          'Bài 23: Một số yếu tố ảnh hưởng đến quang hợp',
          'Bài 24: Thực hành: Chứng minh quang hợp ở cây xanh',
          'Bài 25: Hô hấp tế bào',
          'Bài 26: Một số yếu tố ảnh hưởng đến hô hấp tế bào',
          'Bài 27: Thực hành: Hô hấp ở thực vật',
          'Bài 28: Trao đổi khí ở sinh vật',
          'Bài 29: Vai trò của nước và chất dinh dưỡng đối với sinh vật',
          'Bài 30: Trao đổi nước và chất dinh dưỡng ở thực vật',
          'Bài 31: Trao đổi nước và chất dinh dưỡng ở động vật',
          'Bài 33 & 34: Cảm ứng và tập tính ở sinh vật',
          'Bài 36 & 37: Khái quát và ứng dụng sinh trưởng, phát triển ở sinh vật',
          'Bài 39 & 40: Sinh sản vô tính và sinh sản hữu tính ở sinh vật',
        ],
      },
    ],
    'Lớp 6': [
      {
        chapter: 'Chương I. Mở đầu về Khoa học tự nhiên',
        lessons: [
          'Bài 1: Giới thiệu về Khoa học tự nhiên',
          'Bài 2: An toàn trong phòng thực hành',
          'Bài 3: Sử dụng kính lúp',
          'Bài 4: Sử dụng kính hiển vi quang học',
          'Bài 5: Đo chiều dài',
          'Bài 6: Đo khối lượng',
          'Bài 7: Đo thời gian',
          'Bài 8: Đo nhiệt độ',
        ],
      },
      {
        chapter: 'Chương II, III & IV. Chất quanh ta, Vật liệu & Hỗn hợp',
        lessons: [
          'Bài 9: Sự đa dạng của chất',
          'Bài 10: Các thể của chất và sự chuyển thể',
          'Bài 11: Oxygen. Không khí',
          'Bài 12: Một số vật liệu',
          'Bài 13: Một số nguyên liệu',
          'Bài 14: Một số nhiên liệu; Lương thực - Thực phẩm',
          'Bài 15: Chất tinh khiết - Hỗn hợp',
          'Bài 16: Một số phương pháp tách chất ra khỏi hỗn hợp',
        ],
      },
      {
        chapter: 'Chương V, VI & VII. Tế bào, Cơ thể & Đa dạng thế giới sống',
        lessons: [
          'Bài 17: Tế bào',
          'Bài 18: Thực hành quan sát tế bào sinh vật',
          'Bài 19: Cơ thể đơn bào và cơ thể đa bào',
          'Bài 20: Các cấp độ tổ chức trong cơ thể đa bào',
          'Bài 22: Phân loại thế giới sống',
          'Bài 24: Virus',
          'Bài 25: Vi khuẩn',
          'Bài 27 & 28: Nguyên sinh vật & Nấm',
          'Bài 29: Thực vật',
          'Bài 31: Động vật',
          'Bài 33: Đa dạng sinh học',
        ],
      },
      {
        chapter: 'Chương VIII, IX & X. Lực trong đời sống, Năng lượng & Trái Đất - Bầu trời',
        lessons: [
          'Bài 35: Lực và biểu diễn lực',
          'Bài 36: Tác dụng của lực',
          'Bài 37: Lực hấp dẫn và trọng lượng',
          'Bài 38: Lực tiếp xúc và lực không tiếp xúc',
          'Bài 39: Biến dạng của lò xo. Phép đo lực',
          'Bài 40: Lực ma sát',
          'Bài 41: Năng lượng',
          'Bài 42: Bảo toàn năng lượng và sử dụng năng lượng',
          'Bài 43: Chuyển động nhìn thấy của Mặt Trời',
          'Bài 44: Chuyển động nhìn thấy của Mặt Trăng',
          'Bài 45 & 46: Hệ Mặt Trời & Ngân Hà',
        ],
      },
    ],
  },

  'Tin học': {
    'Lớp 12': [
      {
        chapter: 'Chủ đề 1 & 2. Trí tuệ nhân tạo (AI) & Mạng máy tính',
        lessons: [
          'Bài 1: Làm quen với Trí tuệ nhân tạo',
          'Bài 2: Trí tuệ nhân tạo trong khoa học và đời sống',
          'Bài 3: Một số thiết bị mạng thông dụng',
          'Bài 4: Giao thức mạng',
          'Bài 5: Thực hành chia sẻ tài nguyên trên mạng',
        ],
      },
      {
        chapter: 'Chủ đề 3 & 4. Đạo đức số & Thiết kế Web với HTML',
        lessons: [
          'Bài 6: Giao tiếp và ứng xử trong không gian mạng',
          'Bài 7: HTML và cấu trúc trang web',
          'Bài 8: Định dạng văn bản',
          'Bài 9: Tạo danh sách, bảng',
          'Bài 10: Tạo liên kết',
          'Bài 11: Chèn tệp tin đa phương tiện và khung nội tuyến vào trang web',
          'Bài 12: Tạo biểu mẫu',
        ],
      },
      {
        chapter: 'Chủ đề 4 (tiếp) & 5. CSS, Xuất bản Web & Hướng nghiệp Tin học',
        lessons: [
          'Bài 13: Khái niệm, vai trò của CSS',
          'Bài 14: Định dạng văn bản bằng CSS',
          'Bài 15: Tạo màu cho chữ và nền',
          'Bài 16: Định dạng khung',
          'Bài 17: Các mức ưu tiên của bộ chọn',
          'Bài 18: Thực hành tổng hợp thiết kế trang web',
          'Bài 19: Dịch vụ sửa chữa và bảo trì máy tính',
          'Bài 20: Nhóm nghề quản trị thuộc ngành Công nghệ thông tin',
          'Bài 21: Hội thảo hướng nghiệp',
        ],
      },
      {
        chapter: 'Chủ đề 6 (Định hướng Tin học ứng dụng / Khoa học máy tính)',
        lessons: [
          'Bài 22: Tìm hiểu thiết bị mạng và kết nối mạng trên máy tính',
          'Bài 23: Chuẩn bị xây dựng trang web',
          'Bài 24: Xây dựng phần đầu trang web',
          'Bài 25: Xây dựng phần thân và chân trang web',
          'Bài 26: Liên kết và thanh điều hướng',
          'Bài 27: Thực hành hoàn thiện trang web và xuất bản',
          'Bài 28: Máy tính và Khoa học dữ liệu (Mô phỏng & Học máy cơ bản)',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Chủ đề 1 & 2. Hệ điều hành & Tổ chức lưu trữ, tìm kiếm, chia sẻ thông tin',
        lessons: [
          'Bài 1: Hệ điều hành',
          'Bài 2: Thực hành sử dụng hệ điều hành',
          'Bài 3: Phần mềm nguồn mở và phần mềm chạy trên Internet',
          'Bài 4: Bên trong máy tính',
          'Bài 5: Kết nối máy tính với các thiết bị số',
          'Bài 6: Lưu trữ và chia sẻ tệp tin trên Internet',
          'Bài 7: Thực hành tìm kiếm thông tin trên Internet',
          'Bài 8: Thực hành nâng cao sử dụng thư điện tử và mạng xã hội',
        ],
      },
      {
        chapter: 'Chủ đề 3 & 4. Đạo đức pháp luật số & Giới thiệu Cơ sở dữ liệu',
        lessons: [
          'Bài 9: Giao tiếp an toàn trên Internet',
          'Bài 10: Lưu trữ dữ liệu và khai thác thông tin phục vụ quản lí',
          'Bài 11: Cơ sở dữ liệu',
          'Bài 12: Hệ quản trị cơ sở dữ liệu và hệ cơ sở dữ liệu',
          'Bài 13: Cơ sở dữ liệu quan hệ',
          'Bài 14: SQL – Ngôn ngữ truy vấn có cấu trúc',
          'Bài 15: Bảo mật và an toàn hệ cơ sở dữ liệu',
        ],
      },
      {
        chapter: 'Chủ đề 5 & 6. Thực hành Hệ QTCSDL / Cấu trúc dữ liệu & Thuật toán',
        lessons: [
          'Bài 16: Công việc quản trị cơ sở dữ liệu',
          'Bài 17: Quản trị cơ sở dữ liệu trên máy tính',
          'Bài 18: Thực hành xác định cấu trúc bảng và các trường khóa',
          'Bài 19: Thực hành tạo lập cơ sở dữ liệu và các bảng',
          'Bài 20: Thực hành tạo lập các bảng có khóa ngoài',
          'Bài 21: Thực hành cập nhật và truy xuất dữ liệu các bảng',
          'Bài 22: Thực hành cập nhật bảng dữ liệu có tham chiếu',
          'Bài 23: Thực hành truy xuất dữ liệu qua liên kết các bảng',
          'Bài 24 & 25: Danh sách liên kết, Ngăn xếp, Hàng đợi & Thuật toán tìm kiếm, sắp xếp',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Chủ đề 1 & 2. Máy tính và xã hội tri thức & Mạng máy tính',
        lessons: [
          'Bài 1: Thông tin và xử lí thông tin',
          'Bài 2: Vai trò của thiết bị thông minh và tin học đối với xã hội',
          'Bài 3: Một số kiểu dữ liệu và dữ liệu văn bản',
          'Bài 4: Hệ nhị phân và dữ liệu số nguyên',
          'Bài 5: Dữ liệu lôgic',
          'Bài 6: Dữ liệu âm thanh và hình ảnh',
          'Bài 7: Thực hành sử dụng thiết bị số thông dụng',
          'Bài 8: Mạng máy tính trong cuộc sống hiện đại',
          'Bài 9: An toàn trên không gian mạng',
          'Bài 10: Thực hành khai thác tài nguyên trên Internet',
        ],
      },
      {
        chapter: 'Chủ đề 3 & 4. Đạo đức số & Thiết kế đồ họa (Inkscape / GIMP)',
        lessons: [
          'Bài 11: Ứng xử trên môi trường số. Nghĩa vụ tôn trọng bản quyền',
          'Bài 12: Phần mềm thiết kế đồ họa',
          'Bài 13: Bổ sung các đối tượng đồ họa',
          'Bài 14: Làm việc với đối tượng đường và văn bản',
          'Bài 15: Hoàn thiện hình ảnh đồ họa',
        ],
      },
      {
        chapter: 'Chủ đề 5. Giải quyết vấn đề với sự trợ giúp của máy tính (Python)',
        lessons: [
          'Bài 16: Ngôn ngữ lập trình bậc cao và Python',
          'Bài 17: Biến và lệnh gán',
          'Bài 18: Các lệnh vào ra đơn giản',
          'Bài 19: Câu lệnh rẽ nhánh if',
          'Bài 20: Câu lệnh lặp for',
          'Bài 21: Câu lệnh lặp while',
          'Bài 22: Kiểu dữ liệu danh sách (list)',
          'Bài 23: Một số lệnh làm việc với dữ liệu danh sách',
          'Bài 24: Xâu kí tự',
          'Bài 25: Một số lệnh làm việc với xâu kí tự',
          'Bài 26: Hàm trong Python',
          'Bài 27: Tham số của hàm',
          'Bài 28: Phạm vi của biến',
          'Bài 29: Nhận biết lỗi chương trình',
          'Bài 30: Kiểm thử và gỡ lỗi chương trình',
          'Bài 31: Thực hành viết chương trình đơn giản',
          'Bài 32: Ôn tập lập trình Python',
        ],
      },
      {
        chapter: 'Chủ đề 6. Hướng nghiệp với Tin học',
        lessons: [
          'Bài 33: Nghề thiết kế đồ họa máy tính',
          'Bài 34: Nghề phát triển phần mềm',
        ],
      },
    ],
    'Lớp 9': [
      {
        chapter: 'Tin học 9 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Thế giới kĩ thuật số',
          'Bài 2: Thông tin trong giải quyết vấn đề',
          'Bài 3: Thực hành: Đánh giá chất lượng thông tin',
          'Bài 4: Một số vấn đề pháp lí về sử dụng dịch vụ Internet',
          'Bài 5: Tìm hiểu phần mềm mô phỏng',
          'Bài 6: Thực hành: Khai thác phần mềm mô phỏng',
          'Bài 7: Trình bày thông tin trong trao đổi và hợp tác',
          'Bài 8: Thực hành: Sử dụng công cụ trực quan trình bày thông tin',
          'Bài 9 & 10: Sử dụng công cụ xác thực dữ liệu & Hàm điều kiện IF, COUNTIF, SUMIF',
          'Bài 11 & 12: Hàm logic & Hoàn thiện bảng tính quản lí tài chính',
          'Bài 14 & 15: Giải quyết vấn đề & Bài toán tin học (Thuật toán & Sơ đồ khối)',
          'Bài 16 & 17: Lập trình trực quan giải quyết bài toán & Nghề nghiệp Tin học',
        ],
      },
    ],
    'Lớp 8': [
      {
        chapter: 'Tin học 8 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Lịch sử phát triển máy tính',
          'Bài 2: Thông tin trong môi trường số',
          'Bài 3: Thực hành: Khai thác thông tin số',
          'Bài 4: Đạo đức và văn hóa trong sử dụng công nghệ kĩ thuật số',
          'Bài 5, 6 & 7: Sử dụng bảng tính giải quyết bài toán thực tế (Địa chỉ tương đối/tuyệt đối, Sắp xếp, Lọc dữ liệu, Biểu đồ)',
          'Bài 8, 9 & 10: Làm việc với danh sách, hình ảnh & Trình chiếu đa phương tiện',
          'Bài 12, 13 & 14: Thuật toán, Cấu trúc điều khiển rẽ nhánh và lặp trong lập trình trực quan',
          'Bài 15: Gỡ lỗi chương trình và hướng nghiệp Tin học',
        ],
      },
    ],
    'Lớp 7': [
      {
        chapter: 'Tin học 7 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Thiết bị vào - ra',
          'Bài 2: Phần mềm máy tính',
          'Bài 3: Quản lí dữ liệu trong máy tính',
          'Bài 4: Mạng xã hội và một số kênh trao đổi thông tin trên Internet',
          'Bài 5: Ứng xử trên mạng',
          'Bài 6, 7 & 8: Làm quen với phần mềm bảng tính, Tính toán tự động trên bảng tính, Công cụ hỗ trợ tính toán',
          'Bài 9 & 10: Trình bày bảng tính & Hoàn thiện bảng tính',
          'Bài 11, 12 & 13: Tạo bài trình chiếu, Định dạng đối tượng và Thực hành tổng hợp',
          'Bài 14, 15 & 16: Thuật toán tìm kiếm tuần tự, tìm kiếm nhị phân & Thuật toán sắp xếp',
        ],
      },
    ],
    'Lớp 6': [
      {
        chapter: 'Tin học 6 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Thông tin và dữ liệu',
          'Bài 2: Xử lí thông tin',
          'Bài 3: Thông tin trong máy tính',
          'Bài 4: Mạng máy tính',
          'Bài 5: Internet',
          'Bài 6: Mạng thông tin toàn cầu (World Wide Web)',
          'Bài 7: Tìm kiếm thông tin trên Internet',
          'Bài 8: Thư điện tử',
          'Bài 9: An toàn thông tin trên Internet',
          'Bài 10 & 11: Sơ đồ tư duy & Định dạng văn bản',
          'Bài 12 & 13: Trình bày thông tin ở dạng bảng & Tìm kiếm, thay thế trong văn bản',
          'Bài 15, 16 & 17: Thuật toán, Các cấu trúc điều khiển & Chương trình máy tính',
        ],
      },
    ],
  },

  'Lịch sử & Địa lý': {
    'Lớp 12': [
      {
        chapter: 'Lịch sử 12 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Liên hợp quốc',
          'Bài 2: Trật tự thế giới trong Chiến tranh lạnh',
          'Bài 3: Trật tự thế giới sau Chiến tranh lạnh',
          'Bài 4: Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á (ASEAN)',
          'Bài 5: Cộng đồng ASEAN: Từ ý tưởng đến hiện thực',
          'Bài 6: Cách mạng tháng Tám năm 1945',
          'Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)',
          'Bài 8: Cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975)',
          'Bài 9: Đấu tranh bảo vệ Tổ quốc từ sau tháng 4-1975 đến nay',
          'Bài 10 & 11: Khái quát về công cuộc Đổi mới từ năm 1986 đến nay & Thành tựu Đổi mới',
          'Bài 12 & 13: Hoạt động đối ngoại của Việt Nam & Hồ Chí Minh trong lịch sử Việt Nam',
        ],
      },
      {
        chapter: 'Địa lí 12 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Vị trí địa lí và phạm vi lãnh thổ',
          'Bài 2: Thiên nhiên nhiệt đới ẩm gió mùa',
          'Bài 3: Sự phân hóa đa dạng của thiên nhiên',
          'Bài 6 & 7: Dân số Việt Nam & Lao động và việc làm',
          'Bài 8: Đô thị hóa',
          'Bài 10 & 11: Chuyển dịch cơ cấu kinh tế & Vấn đề phát triển nông nghiệp, lâm nghiệp, thủy sản',
          'Bài 14 & 15: Vấn đề phát triển công nghiệp & Giao thông vận tải, bưu chính viễn thông',
          'Bài 17 & 18: Thương mại và du lịch & Khai thác thế mạnh ở Trung du và miền núi Bắc Bộ',
          'Bài 19 & 20: Phát triển kinh tế - xã hội ở Đồng bằng sông Hồng & Bắc Trung Bộ',
          'Bài 21, 22 & 23: Duyên hải Nam Trung Bộ, Tây Nguyên & Đông Nam Bộ',
          'Bài 24 & 25: Phát triển kinh tế - xã hội ở Đồng bằng sông Cửu Long & Phát triển tổng hợp kinh tế biển, đảo',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Lịch sử 11 (Kết nối tri thức)',
        lessons: [
          'Bài 1 & 2: Một số vấn đề chung về cách mạng tư sản & Sự xác lập và phát triển của chủ nghĩa tư bản',
          'Bài 3 & 4: Sự hình thành Liên bang Cộng hòa xã hội chủ nghĩa Xô viết & Sự phát triển của chủ nghĩa xã hội sau 1945',
          'Bài 5 & 6: Quá trình xâm lược và cai trị của chủ nghĩa thực dân ở Đông Nam Á & Hành trình đi đến độc lập dân tộc',
          'Bài 7 & 8: Khái quát về chiến tranh bảo vệ Tổ quốc trong lịch sử Việt Nam & Một số cuộc khởi nghĩa và chiến tranh giải phóng',
          'Bài 9 & 10: Cuộc cải cách của Hồ Quý Ly, Lê Thánh Tông, Minh Mạng',
          'Bài 12 & 13: Vị trí, tầm quan trọng của Biển Đông & Việt Nam và Biển Đông',
        ],
      },
      {
        chapter: 'Địa lí 11 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Sự khác biệt về trình độ phát triển kinh tế - xã hội của các nhóm nước',
          'Bài 2: Toàn cầu hóa và khu vực hóa kinh tế',
          'Bài 3 & 4: Một số tổ chức khu vực và quốc tế & An ninh toàn cầu',
          'Bài 6..10: Khu vực Mỹ Latinh & Liên minh châu Âu (EU)',
          'Bài 11..15: Khu vực Đông Nam Á & Khu vực Tây Nam Á',
          'Bài 16..27: Hợp tác kinh tế, địa lí tự nhiên, dân cư và kinh tế Hoa Kỳ, Liên bang Nga, Nhật Bản, Trung Quốc',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Lịch sử 10 (Kết nối tri thức)',
        lessons: [
          'Bài 1 & 2: Hiện thực lịch sử và lịch sử được con người nhận thức & Tri thức lịch sử và cuộc sống',
          'Bài 3: Sử học với công tác bảo tồn và phát huy giá trị di sản văn hóa, thiên nhiên',
          'Bài 5 & 6: Khái niệm văn minh & Một số nền văn minh phương Đông (Ai Cập, Trung Hoa, Ấn Độ)',
          'Bài 7 & 8: Một số nền văn minh phương Tây (Hy Lạp - La Mã & Văn minh thời Phục hưng)',
          'Bài 9 & 10: Các cuộc cách mạng công nghiệp thời kì cận đại và hiện đại',
          'Bài 12, 13 & 14: Văn minh Văn Lang - Âu Lạc, Văn minh Chăm-pa, Văn minh Phù Nam',
          'Bài 15 & 16: Văn minh Đại Việt & Cộng đồng các dân tộc Việt Nam',
        ],
      },
      {
        chapter: 'Địa lí 10 (Kết nối tri thức)',
        lessons: [
          'Bài 1 & 2: Môn Địa lí với định hướng nghề nghiệp & Sử dụng bản đồ',
          'Bài 4, 5 & 6: Trái Đất, Hệ quả địa lí của các chuyển động của Trái Đất & Thạch quyển',
          'Bài 7, 8 & 9: Nội lực, Ngoại lực & Khí quyển, nhiệt độ, khí áp, gió, mưa',
          'Bài 12, 13 & 14: Thủy quyển, Nước trên lục địa & Nước biển và đại dương',
          'Bài 15, 16 & 17: Đất, Sinh quyển & Vỏ địa lí, quy luật thống nhất hoàn chỉnh',
          'Bài 19..24: Địa lí dân cư, Phân bố dân cư và Đô thị hóa',
          'Bài 25..34: Các nguồn lực phát triển kinh tế, Nông nghiệp, Công nghiệp, Dịch vụ & Môi trường, Phát triển bền vững',
        ],
      },
    ],
    'Lớp 9': [
      {
        chapter: 'Phần Lịch sử 9 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Nước Nga và Liên Xô từ năm 1918 đến năm 1945',
          'Bài 2: Châu Âu và nước Mỹ từ năm 1918 đến năm 1945',
          'Bài 3: Châu Á từ năm 1918 đến năm 1945',
          'Bài 4 & 5: Chiến tranh thế giới thứ hai (1939 - 1945) & Phong trào dân tộc dân chủ ở Việt Nam (1918 - 1930)',
          'Bài 6 & 7: Hoạt động của Nguyễn Ái Quốc và sự thành lập Đảng Cộng sản Việt Nam; Phong trào cách mạng 1930 - 1939',
          'Bài 8: Cách mạng tháng Tám năm 1945',
          'Bài 9 & 10: Chiến tranh lạnh (1947 - 1989) & Liên Xô, Đông Âu từ 1945 đến 1991',
          'Bài 11, 12 & 13: Nước Mỹ, Tây Âu, Nhật Bản và các nước châu Á (1945 - 1991)',
          'Bài 14, 15 & 16: Việt Nam trong năm đầu sau Cách mạng tháng Tám & Kháng chiến toàn quốc chống thực dân Pháp (1946 - 1954)',
          'Bài 17 & 18: Việt Nam kháng chiến chống Mỹ, cứu nước (1954 - 1975)',
          'Bài 19, 20 & 21: Trật tự thế giới mới từ 1991 & Việt Nam từ 1975 đến nay (Công cuộc Đổi mới)',
        ],
      },
      {
        chapter: 'Phần Địa lí 9 (Kết nối tri thức)',
        lessons: [
          'Bài 1 & 2: Dân tộc và dân số & Phân bố dân cư và các loại hình quần cư',
          'Bài 3: Thực hành phân tích vấn đề việc làm ở địa phương',
          'Bài 4, 5 & 6: Nông nghiệp, Lâm nghiệp, Thủy sản & Thực hành viết báo cáo về một mô hình sản xuất nông nghiệp',
          'Bài 7 & 8: Công nghiệp & Thực hành xác định các trung tâm công nghiệp chính',
          'Bài 9 & 10: Giao thông vận tải, bưu chính viễn thông & Thương mại, du lịch',
          'Bài 11..18: Các vùng kinh tế Việt Nam (Trung du & MN Bắc Bộ, ĐB sông Hồng, Bắc Trung Bộ, Duyên hải Nam Trung Bộ, Tây Nguyên, Đông Nam Bộ, ĐB sông Cửu Long)',
          'Bài 19: Phát triển tổng hợp kinh tế và bảo vệ tài nguyên, môi trường biển đảo',
        ],
      },
    ],
    'Lớp 8': [
      {
        chapter: 'Phần Lịch sử 8 (Kết nối tri thức)',
        lessons: [
          'Bài 1 & 2: Cách mạng tư sản Anh, Chiến tranh giành độc lập ở Bắc Mỹ, Cách mạng tư sản Pháp & Cách mạng công nghiệp',
          'Bài 3 & 4: Đông Nam Á nửa sau thế kỉ XVI đến giữa thế kỉ XIX & Xung đột Nam - Bắc triều, Trịnh - Nguyễn',
          'Bài 5 & 6: Quá trình khai phá vùng đất phía Nam & Kinh tế, văn hóa, tôn giáo Đại Việt thế kỉ XVI - XVIII',
          'Bài 7: Khởi nghĩa nông dân ở Đàng Ngoài thế kỉ XVIII & Phong trào Tây Sơn',
          'Bài 9..13: Châu Âu, Mỹ, Trung Quốc, Ấn Độ, Nhật Bản, Đông Nam Á từ giữa thế kỉ XIX đến đầu thế kỉ XX & Chiến tranh thế giới thứ nhất',
          'Bài 15..19: Việt Nam từ năm 1858 đến đầu thế kỉ XX (Kháng chiến chống Pháp xâm lược và phong trào yêu nước)',
        ],
      },
      {
        chapter: 'Phần Địa lí 8 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Vị trí địa lí và phạm vi lãnh thổ Việt Nam',
          'Bài 2 & 3: Địa hình Việt Nam & Khoáng sản Việt Nam',
          'Bài 4 & 5: Khí hậu Việt Nam & Thực hành phân tích biểu đồ khí hậu',
          'Bài 6 & 7: Thủy văn Việt Nam & Vai trò của tài nguyên khí hậu, nước đối với phát triển kinh tế - xã hội',
          'Bài 8, 9 & 10: Thổ nhưỡng Việt Nam, Sinh vật Việt Nam & Bảo vệ đa dạng sinh học',
          'Bài 11 & 12: Phạm vi Biển Đông, các vùng biển của Việt Nam & Môi trường, tài nguyên biển đảo',
        ],
      },
    ],
    'Lớp 7': [
      {
        chapter: 'Phần Lịch sử 7 (Kết nối tri thức)',
        lessons: [
          'Bài 1..4: Quá trình hình thành và phát triển của chế độ phong kiến Tây Âu, Các cuộc phát kiến địa lí, Văn hóa Phục hưng',
          'Bài 5..9: Trung Quốc, Ấn Độ & Đông Nam Á từ thế kỉ VII đến giữa thế kỉ XIX (Vương triều Đường, Tống, Minh, Thanh; Angkor, Lan Xang...)',
          'Bài 10..15: Đất nước thời Ngô - Đinh - Tiền Lê, Lý, Trần, Hồ & Ba lần kháng chiến chống quân xâm lược Mông - Nguyên',
          'Bài 16..19: Khởi nghĩa Lam Sơn, Đại Việt thời Lê sơ & Vương quốc Chăm-pa, vùng đất Nam Bộ',
        ],
      },
      {
        chapter: 'Phần Địa lí 7 (Kết nối tri thức)',
        lessons: [
          'Bài 1..4: Châu Âu (Vị trí địa lí, thiên nhiên, dân cư, phương thức con người khai thác tự nhiên & Liên minh châu Âu)',
          'Bài 5..8: Châu Á (Vị trí địa lí, thiên nhiên, dân cư, các khu vực châu Á & bản đồ chính trị)',
          'Bài 9..12: Châu Phi (Vị trí, thiên nhiên, dân cư, phương thức khai thác tự nhiên bền vững)',
          'Bài 13..18: Châu Mỹ (Bắc Mỹ, Trung và Nam Mỹ: thiên nhiên, dân cư, vấn đề khai thác rừng Amazon)',
          'Bài 19..22: Châu Đại Dương & Châu Nam Cực',
        ],
      },
    ],
    'Lớp 6': [
      {
        chapter: 'Phần Lịch sử 6 (Kết nối tri thức)',
        lessons: [
          'Bài 1..3: Lịch sử và cuộc sống; Dựa vào đâu để biết và dựng lại lịch sử; Thời gian trong lịch sử',
          'Bài 4 & 5: Nguồn gốc loài người & Xã hội nguyên thủy',
          'Bài 6..10: Ai Cập và Lưỡng Hà cổ đại, Ấn Độ cổ đại, Trung Quốc cổ đại, Hy Lạp và La Mã cổ đại',
          'Bài 11..13: Các quốc gia sơ kì ở Đông Nam Á & Giao lưu thương mại văn hóa',
          'Bài 14..18: Nhà nước Văn Lang, Âu Lạc; Chính sách cai trị của phong kiến phương Bắc & Các cuộc đấu tranh giành độc lập (Hai Bà Trưng, Lý Bí, Ngô Quyền)',
        ],
      },
      {
        chapter: 'Phần Địa lí 6 (Kết nối tri thức)',
        lessons: [
          'Bài 1..4: Hệ thống kinh vĩ tuyến, Tọa độ địa lí, Kí hiệu và tỉ lệ bản đồ, Lược đồ trí nhớ',
          'Bài 5..8: Vị trí Trái Đất trong hệ Mặt Trời, Chuyển động tự quay quanh trục và quanh Mặt Trời của Trái Đất',
          'Bài 9..14: Cấu tạo của Trái Đất, Núi lửa, Động đất, Các dạng địa hình chính & Khoáng sản',
          'Bài 15..18: Lớp vỏ khí, Nhiệt độ không khí, Mây và mưa, Thời tiết và khí hậu',
          'Bài 19..24: Thủy quyển, Sông và hồ, Biển và đại dương, Lớp đất và sinh vật trên Trái Đất',
        ],
      },
    ],
  },

  'Giáo dục kinh tế & pháp luật': {
    'Lớp 12': [
      {
        chapter: 'Phần Giáo dục kinh tế 12 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Tăng trưởng và phát triển kinh tế',
          'Bài 2: Hội nhập kinh tế quốc tế',
          'Bài 3: Bảo hiểm và an sinh xã hội',
          'Bài 4: Lập kế hoạch kinh doanh',
          'Bài 5: Trách nhiệm xã hội của doanh nghiệp',
          'Bài 6: Quản lí thu, chi trong gia đình',
        ],
      },
      {
        chapter: 'Phần Giáo dục pháp luật 12 (Kết nối tri thức)',
        lessons: [
          'Bài 7: Quyền và nghĩa vụ của công dân trong tham gia quản lí nhà nước và xã hội',
          'Bài 8: Quyền và nghĩa vụ của công dân về bầu cử và ứng cử',
          'Bài 9: Quyền và nghĩa vụ của công dân về khiếu nại, tố cáo',
          'Bài 10: Quyền và nghĩa vụ của công dân về bảo vệ Tổ quốc',
          'Bài 11: Quyền bất khả xâm phạm về thân thể, được pháp luật bảo hộ về tính mạng, sức khỏe, danh dự, nhân phẩm',
          'Bài 12: Quyền bất khả xâm phạm về chỗ ở, bảo đảm an toàn và bí mật thư tín, điện thoại, điện tín',
          'Bài 13: Quyền và nghĩa vụ của công dân trong học tập, chăm sóc sức khỏe và bảo vệ môi trường',
          'Bài 14: Quyền và nghĩa vụ công dân về kinh doanh và nộp thuế',
          'Bài 15: Quyền và nghĩa vụ công dân trong hôn nhân và gia đình',
          'Bài 16: Một số nguyên tắc cơ bản của pháp luật quốc tế',
          'Bài 17: Công pháp quốc tế về dân cư, lãnh thổ và biên giới quốc gia',
          'Bài 18: Luật Biển Việt Nam và Công ước Liên hợp quốc về Luật Biển (UNCLOS)',
        ],
      },
    ],
    'Lớp 11': [
      {
        chapter: 'Phần Giáo dục kinh tế 11 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Cạnh tranh trong nền kinh tế thị trường',
          'Bài 2: Cung – cầu trong nền kinh tế thị trường',
          'Bài 3: Lạm phát',
          'Bài 4: Thất nghiệp',
          'Bài 5: Thị trường lao động và việc làm',
          'Bài 6: Ý tưởng, cơ hội kinh doanh và các năng lực cần thiết của người kinh doanh',
          'Bài 7: Đạo đức kinh doanh',
          'Bài 8: Văn hóa tiêu dùng',
        ],
      },
      {
        chapter: 'Phần Giáo dục pháp luật 11 (Kết nối tri thức)',
        lessons: [
          'Bài 9: Quyền bình đẳng của công dân trước pháp luật',
          'Bài 10: Bình đẳng giới trong các lĩnh vực',
          'Bài 11: Quyền bình đẳng giữa các dân tộc, tôn giáo',
          'Bài 12: Quyền và nghĩa vụ của công dân trong tham gia quản lí nhà nước và xã hội',
          'Bài 13: Quyền và nghĩa vụ của công dân trong bầu cử và ứng cử',
          'Bài 14: Quyền và nghĩa vụ của công dân trong bảo vệ Tổ quốc',
          'Bài 15: Quyền tự do cơ bản của công dân (Tự do ngôn luận, báo chí, tiếp cận thông tin, tín ngưỡng)',
          'Bài 16: Quyền sở hữu tài sản và nghĩa vụ tôn trọng tài sản của người khác',
          'Bài 17: Quyền và nghĩa vụ công dân về bảo vệ di sản văn hóa',
        ],
      },
    ],
    'Lớp 10': [
      {
        chapter: 'Phần Giáo dục kinh tế 10 (Kết nối tri thức)',
        lessons: [
          'Bài 1: Các hoạt động kinh tế cơ bản trong đời sống xã hội',
          'Bài 2: Các chủ thể của nền kinh tế',
          'Bài 3: Thị trường',
          'Bài 4: Cơ chế thị trường',
          'Bài 5: Ngân sách nhà nước',
          'Bài 6: Thuế',
          'Bài 7: Sản xuất kinh doanh và các mô hình sản xuất kinh doanh',
          'Bài 8: Tín dụng và vai trò của tín dụng trong đời sống',
          'Bài 9: Dịch vụ tín dụng',
          'Bài 10: Lập kế hoạch tài chính cá nhân',
        ],
      },
      {
        chapter: 'Phần Giáo dục pháp luật 10 (Kết nối tri thức)',
        lessons: [
          'Bài 11: Khái niệm, đặc điểm và vai trò của pháp luật',
          'Bài 12: Hệ thống pháp luật và văn bản pháp luật Việt Nam',
          'Bài 13: Thực hiện pháp luật',
          'Bài 14: Giới thiệu về Hiến pháp nước Cộng hòa xã hội chủ nghĩa Việt Nam',
          'Bài 15: Nội dung cơ bản của Hiến pháp về chế độ chính trị',
          'Bài 16: Nội dung cơ bản của Hiến pháp về quyền con người, quyền và nghĩa vụ cơ bản của công dân',
          'Bài 17: Nội dung cơ bản của Hiến pháp về kinh tế, văn hóa, xã hội, giáo dục, khoa học, công nghệ, môi trường',
          'Bài 18: Nội dung cơ bản của Hiến pháp về bộ máy nhà nước Cộng hòa xã hội chủ nghĩa Việt Nam',
          'Bài 19: Đặc điểm, cấu trúc và nguyên tắc hoạt động của hệ thống chính trị Việt Nam',
          'Bài 20 & 21: Đặc điểm, nguyên tắc tổ chức của bộ máy nhà nước và Quốc hội, Chủ tịch nước, Chính phủ, TAND, VKSND',
        ],
      },
    ],
  },
};

export function getKnttLessonsForSubjectGrade(subject: string, grade: string): KnttChapterGroup[] {
  return KNTT_CURRICULUM_2018[subject]?.[grade] || [];
}
