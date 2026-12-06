/**
 * Prompt analysis & structured table helpers for AI Quiz Generation.
 * Ensures parallel AI batches produce genuinely distinct tables/contexts per question
 * and strictly obey teacher constraints (including negative constraints like "đừng tính giá trị đại diện").
 */

const DISTINCT_TABLE_SCENARIOS: Array<{ context: string; rangeHint: string }> = [
  { context: 'Chiều cao (cm) của học sinh khối 11', rangeHint: 'khoảng ghép nhóm dạng [150; 155), [155; 160), ...' },
  { context: 'Thời gian tự học (phút/ngày) của học sinh', rangeHint: 'khoảng ghép nhóm dạng [30; 60), [60; 90), ...' },
  { context: 'Cân nặng (gam) của một lô trái cây thu hoạch', rangeHint: 'khoảng ghép nhóm dạng [200; 250), [250; 300), ...' },
  { context: 'Điểm kiểm tra giữa kỳ môn Toán của lớp', rangeHint: 'khoảng ghép nhóm dạng [2; 4), [4; 6), [6; 8), [8; 10]' },
  { context: 'Quãng đường chạy bộ (km) trong tuần của các vận động viên', rangeHint: 'khoảng ghép nhóm dạng [5; 10), [10; 15), ...' },
  { context: 'Tuổi thọ (giờ) của một loại bóng đèn LED', rangeHint: 'khoảng ghép nhóm dạng [1000; 1200), [1200; 1400), ...' },
  { context: 'Lượng mưa trung bình tháng (mm) tại một trạm khí tượng', rangeHint: 'khoảng ghép nhóm dạng [50; 100), [100; 150), ...' },
  { context: 'Thời gian chờ khám bệnh (phút) tại phòng khám', rangeHint: 'khoảng ghép nhóm dạng [0; 10), [10; 20), ...' },
  { context: 'Doanh thu theo ngày (triệu đồng) của một cửa hàng', rangeHint: 'khoảng ghép nhóm dạng [10; 15), [15; 20), ...' },
  { context: 'Tốc độ (km/h) của ô tô đi qua trạm kiểm soát', rangeHint: 'khoảng ghép nhóm dạng [40; 50), [50; 60), ...' },
  { context: 'Lượng điện năng tiêu thụ (kWh) của các hộ gia đình', rangeHint: 'khoảng ghép nhóm dạng [100; 150), [150; 200), ...' },
  { context: 'Số giờ sử dụng Internet mỗi tuần của sinh viên', rangeHint: 'khoảng ghép nhóm dạng [6; 12), [12; 18), ...' },
  { context: 'Đường kính thân cây (cm) trong một khu rừng trồng', rangeHint: 'khoảng ghép nhóm dạng [12; 16), [16; 20), ...' },
  { context: 'Năng suất lúa (tạ/ha) của các thửa ruộng thí nghiệm', rangeHint: 'khoảng ghép nhóm dạng [52; 56), [56; 60), ...' },
  { context: 'Thời gian hoàn thành bài thi (phút) của thí sinh', rangeHint: 'khoảng ghép nhóm dạng [25; 35), [35; 45), ...' },
  { context: 'Nhiệt độ buổi trưa (°C) đo được trong tháng', rangeHint: 'khoảng ghép nhóm dạng [22; 26), [26; 30), ...' },
];

export interface PromptTableConstraints {
  wantsTables: boolean;
  wantsUniqueTables: boolean;
  forbidsMidpoint: boolean;
  subTopics: string[];
  extraSystemInstruction: string;
}

export function analyzePromptTableConstraints(userPrompt: string, numQuestions: number): PromptTableConstraints {
  const prompt = (userPrompt || '').trim();
  const lower = prompt.toLowerCase();

  const wantsTables =
    /bảng|mẫu số liệu|tần số|tần suất|ghép nhóm|thống kê|tứ phân vị|khoảng biến thiên|phương sai|độ lệch chuẩn|biến thiên|xét dấu/i.test(
      lower
    );
  const wantsUniqueTables =
    /(?:mỗi câu|từng câu|các câu)[^.!?\n]*(?:bảng|số liệu)|nhiều bảng|bảng khác nhau|số liệu khác nhau/i.test(lower) ||
    (wantsTables && numQuestions > 1);
  const forbidsMidpoint =
    /(?:đừng|không|bỏ|tránh|chớ|ko|khỏi)[^.!?\n]*giá trị đại diện/i.test(lower);

  // Extract distinct sub-topics from comma/semicolon-separated segments on lines that don't purely express formatting rules
  const subTopics: string[] = [];
  const rawSegments = prompt
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);

  for (const seg of rawSegments) {
    if (/^(?:mỗi câu|tất cả|đừng|không|lưu ý|yêu cầu)/i.test(seg)) continue;
    // Strip trailing scope phrases like "của mẫu số liệu ghép nhóm" for cleaner per-slot labels if >1 subtopic exists
    subTopics.push(seg);
  }

  const rules: string[] = [];
  if (prompt) {
    rules.push(
      `TUÂN THỦ TUYỆT ĐỐI YÊU CẦU GIÁO VIÊN: Đọc kỹ mọi mệnh lệnh khẳng định VÀ phủ định trong yêu cầu "${prompt}". Không được bỏ qua bất kỳ ràng buộc nào.`
    );
  }

  if (wantsTables || wantsUniqueTables) {
    rules.push(
      `QUY TẮC BẮT BUỘC VỀ BẢNG SỐ LIỆU ("data_table"):
- Khi câu hỏi sử dụng bảng số liệu/thống kê/ghép nhóm, BẮT BUỘC xuất đầy đủ "diagramType": "data_table" và "diagramData": { "title": "Tiêu đề bảng", "headers": ["Cột 1", "Cột 2", ...], "tableRows": [["...", "..."], ...] }.
- KHÔNG viết lặp bảng Markdown trong "question", chỉ cần dẫn câu (ví dụ "...được cho trong bảng số liệu sau:") và đặt toàn bộ bảng vào "diagramData". Mọi số liệu trong "diagramData" PHẢI KHỚP 100% với phép tính ở "explanation" và "correctAnswer".
- ĐA DẠNG BẢNG GIỮA CÁC CÂU: Mỗi câu hỏi PHẢI dùng một ngữ cảnh thực tế, tiêu đề cột, các khoảng lớp [a; b) và bộ tần số hoàn toàn KHÁC NHAU (tuyệt đối KHÔNG lặp lại cùng một bảng số liệu hay cùng tổng n cho nhiều câu).`
    );
  }

  if (forbidsMidpoint) {
    rules.push(
      `RÀNG BUỘC CẤM ĐẶC BIỆT TỪ GIÁO VIÊN ("ĐỪNG TÍNH GIÁ TRỊ ĐẠI DIỆN"):
- TUYỆT ĐỐI KHÔNG thêm cột "Giá trị đại diện" (hoặc $c_i$) vào bảng số liệu "diagramData.headers" và "diagramData.tableRows"! Bảng chỉ chứa các cột khoảng/nhóm và tần số (hoặc tần suất) theo yêu cầu.
- TUYỆT ĐỐI KHÔNG ra câu hỏi yêu cầu tính hoặc tìm giá trị đại diện.`
    );
  }

  return {
    wantsTables,
    wantsUniqueTables,
    forbidsMidpoint,
    subTopics,
    extraSystemInstruction: rules.join('\n\n'),
  };
}

export function buildSlotTopicWithDiversity(
  basePrompt: string,
  slotIndexZeroBased: number,
  constraints: PromptTableConstraints
): string {
  const parts: string[] = [];
  if (constraints.subTopics.length > 1) {
    const pickedSubTopic = constraints.subTopics[slotIndexZeroBased % constraints.subTopics.length];
    parts.push(`Trọng tâm kiến thức: ${pickedSubTopic}`);
  } else if (basePrompt) {
    parts.push(basePrompt);
  }

  if (constraints.wantsUniqueTables) {
    const scenario = DISTINCT_TABLE_SCENARIOS[slotIndexZeroBased % DISTINCT_TABLE_SCENARIOS.length];
    parts.push(
      `Ngữ cảnh & bảng số liệu RIÊNG cho câu #${slotIndexZeroBased + 1}: ${scenario.context} (${scenario.rangeHint}, tự chọn bộ tần số hợp lý khác hẳn các câu khác)`
    );
  } else if (basePrompt) {
    parts.push(`câu ${slotIndexZeroBased + 1}`);
  }

  return parts.join(' | ');
}

export function normalizeAndFilterDataTable(
  diagramType: string | undefined,
  diagramData: any,
  userPrompt: string = ''
): { diagramType?: string; diagramData?: any } {
  if (!diagramType || !diagramData || typeof diagramData !== 'object') {
    return { diagramType, diagramData };
  }

  if (diagramType !== 'data_table') {
    return { diagramType, diagramData };
  }

  const rawHeaders: string[] = Array.isArray(diagramData.headers)
    ? diagramData.headers.map((h: any) => String(h ?? '').trim())
    : [];
  const rawRows: any[] =
    Array.isArray(diagramData.tableRows) && diagramData.tableRows.length > 0
      ? diagramData.tableRows
      : Array.isArray(diagramData.rows)
        ? diagramData.rows
        : [];

  let headers = [...rawHeaders];
  let tableRows: string[][] = rawRows.map((row) =>
    Array.isArray(row) ? row.map((cell) => String(cell ?? '').trim()) : []
  );

  // Enforce explicit negative constraint: strip "Giá trị đại diện" column if teacher forbade it
  const forbidsMidpoint =
    /(?:đừng|không|bỏ|tránh|chớ|ko|khỏi)[^.!?\n]*giá trị đại diện/i.test(userPrompt || '');
  if (forbidsMidpoint && headers.length > 2) {
    const keepIndices = headers
      .map((h, idx) => ({ h, idx }))
      .filter(({ h }) => !/giá\s*trị\s*đại\s*diện|trung\s*điểm\s*\(?c_i\)?|^c_i$/i.test(h))
      .map(({ idx }) => idx);

    if (keepIndices.length >= 2 && keepIndices.length < headers.length) {
      headers = keepIndices.map((idx) => headers[idx]);
      tableRows = tableRows.map((row) => keepIndices.map((idx) => row[idx] ?? ''));
    }
  }

  return {
    diagramType,
    diagramData: {
      ...diagramData,
      headers,
      tableRows,
    },
  };
}
